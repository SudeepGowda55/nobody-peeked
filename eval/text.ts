const words = (t: string) => t.toLowerCase().replace(/[’‘]/g, "'").match(/[a-z0-9']+/g) ?? []
const runs = (t: string) => { const w = words(t); return w.slice(2).map((_, i) => w.slice(i, i + 3).join(' ')) }
/** The first three words in a row that a text shares with one of the headlines, if any. */
export const quotes = (text: string, headlines: string[]) => { const s = new Set(headlines.flatMap(runs)); return runs(text).find(r => s.has(r)) }
