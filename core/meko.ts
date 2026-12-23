// Client for one self-hosted Meko: MCP tools and the REST routes under /api/v1.
export type Row = {
  id: number; at: string; ms: number; tool: string; agent_id: string; conversation_id: string; datapack_id: string
  ok: boolean; error_code: string; memory_n: number; kb_n: number; conversation_n: number
  steps: { step: string; ms: number; n: number; ids?: string[] }[] | null; has_contents: boolean
}
export type Kept = Row & { args?: any; reply?: string; cut?: any }

export class Meko {
  url: string
  token: string
  constructor(url: string, token: string) { this.url = url; this.token = token }

  async http(method: string, path: string, body?: unknown): Promise<{ status: number; body: any }> {
    const r = await fetch(this.url + path, {
      method, signal: AbortSignal.timeout(60_000),
      headers: { Authorization: 'Bearer ' + this.token, 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const t = await r.text()
    try { return { status: r.status, body: JSON.parse(t) } } catch { return { status: r.status, body: t } }
  }

  /** One MCP tool call. Returns the tool's own reply: JSON when it is JSON, else text. */
  async call(tool: string, args: Record<string, unknown>): Promise<any> {
    const r = await this.http('POST', '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } })
    const text = r.body?.result?.content?.[0]?.text
    if (typeof text !== 'string') throw new Error(`${tool}: ${r.status} ${JSON.stringify(r.body).slice(0, 300)}`)
    try { return JSON.parse(text) } catch { return text }
  }

  /** Every logged call by one agent, in any conversation or datapack, newest first. */
  async rows(agent: string): Promise<Row[]> {
    const all: Row[] = []
    for (let before = ''; ;) {
      const r = await this.http('GET', `/api/v1/calls?agent=${encodeURIComponent(agent)}&limit=200${before}`)
      if (r.status !== 200) throw new Error(`calls: ${r.status}`)
      all.push(...r.body.data.calls)
      if (!r.body.data.more) return all
      before = `&before=${all.at(-1)!.id}`
    }
  }

  /** One call with the words it was asked and answered with, while Meko still keeps them (7 days). */
  async kept(id: number): Promise<Kept> {
    const r = await this.http('GET', `/api/v1/calls/${id}`)
    if (r.status !== 200) throw new Error(`call ${id}: ${r.status}`)
    return r.body.data
  }
}
