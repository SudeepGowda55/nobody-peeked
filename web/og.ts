// Draws the link preview image of every page from the built site. usage: npm run build && npm run preview, then: PLAYWRIGHT=<folder of playwright> CHROME=<browser> node og.ts
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { pages } from './build/pages.ts'
import { MEANS } from './src/words.ts'
import type { Stamp } from './src/types.ts'

const { chromium } = createRequire(process.env.PLAYWRIGHT + '/')('playwright'), out = new URL('public/og/', import.meta.url).pathname
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] }), page = await browser.newPage({ viewport: { width: 1200, height: 627 }, reducedMotion: 'reduce' })
const TITLES: Record<string, [string, string]> = { home: ['Call it before you peek', 'Two headlines. One winner under the foil. One record of what you were shown.'], how: ['One step back', 'Same tip, word for word. Two people. Two stamps.'], audit: ['Every certificate', '80 of them, each with the Meko calls behind it.'], results: ['What we measured', 'And what it does not show, right beside it.'] }
const done = new Set<string>()
for (const p of pages({ site: '', js: '', css: '' })) {
  if (done.has(p.image)) continue; done.add(p.image)
  await page.goto('http://localhost:4460' + (p.path === '/404' ? '/' : p.path)); await page.waitForSelector('html.ready')
  const word = p.stamp?.toUpperCase().replace('-', ' ') as Stamp | undefined
  await page.evaluate(({ word, title, line }: any) => {
    document.querySelectorAll('header,footer,#main > *,.dust').forEach(e => e.remove())
    const m = document.querySelector('#main') as HTMLElement
    m.innerHTML = `<div class="og"><p class="b">Nobody Peeked</p><h1></h1><p class="l"><span></span></p></div>`
    m.querySelector('h1')!.textContent = word ?? title; m.querySelector('.l span')!.textContent = line
    const s = document.createElement('style')
    s.textContent = `.og{width:1200px;height:627px;padding:54px 62px;display:grid;grid-template-rows:auto 1fr auto;align-items:center}.og .b{font:400 34px/1 var(--display)}.og h1{font:400 ${word ? (word.length > 7 ? 128 : 214) : title.length > 18 ? 128 : 140}px/.93 var(--display);letter-spacing:-.035em;white-space:${word ? 'nowrap' : 'normal'};${word === 'SEEN' ? 'color:#fff' : ''}}.og .l span{background:var(--ink);color:#fff;padding:12px 20px;font-size:29px;font-weight:600;line-height:1.75;-webkit-box-decoration-break:clone}`
    document.head.append(s)
  }, { word, title: TITLES[p.image]?.[0], line: word ? MEANS[word].means : TITLES[p.image]?.[1] })
  await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))))
  await page.screenshot({ path: `${out}${p.image}.jpg`, type: 'jpeg', quality: 78 })
}
console.log(done.size, 'images'); await browser.close()
