import fs from 'node:fs'
import type { Plugin } from 'vite'
import { index, RUNS, runs } from './build/data.ts'
import { pages, reports } from './build/pages.ts'

// Every page is written as finished HTML, so it can be read without JavaScript and by link previews.
const site = (process.env.SITE_URL || 'https://nobody-peeked.vercel.app').replace(/\/$/, '')
const plugin: Plugin = {
  name: 'pages', enforce: 'post',
  generateBundle(_, bundle) {
    const files = Object.values(bundle), js = files.find(f => f.type === 'chunk' && f.isEntry)!.fileName, css = files.find(f => f.fileName.endsWith('.css'))!.fileName
    const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source })
    const all = pages({ site, js: '/' + js, css: '/' + css })
    for (const p of all) emit(p.path === '/404' ? '404.html' : p.path.slice(1) + (p.path === '/' ? '' : '/') + 'index.html', p.html)
    for (const f of ['index.json', ...index.tests.flatMap(t => [t.tip, t.result]), ...runs.map(r => r.file)]) emit('runs/' + f, JSON.stringify(JSON.parse(fs.readFileSync(new URL(f, RUNS), 'utf8'))))
    for (const [f, text] of reports(site)) emit(f, text)
    emit('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`)
    emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${all.filter(p => p.path !== '/404').map(p => `<url><loc>${site}${p.path}</loc></url>`).join('')}</urlset>\n`)
  },
}
export default { plugins: [plugin], build: { rollupOptions: { input: 'src/main.ts' }, cssCodeSplit: false, assetsInlineLimit: 0 } }
