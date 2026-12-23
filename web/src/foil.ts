// The foil. One WebGL shader draws the silver and the banknote pattern behind the page, a second small one feeds every piece of foil that can be scratched off.
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const FRAG = `#version 300 es
precision highp float;
uniform vec2 R,P; uniform float T,S,K,B; uniform vec3 C; uniform sampler2D M; out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float f3(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
float line(float v,float w){float d=fwidth(v);return 1.-smoothstep(w,w+1.2,abs(fract(v)-.5)/max(d,1e-4)*1.);}
vec3 foil(vec2 u,vec2 px){
  // A mirror that is a little bent: each band jumps to white at a hard edge, then falls away to grey.
  float c=n(u*vec2(.8,1.9)+3.), k=n(u*vec2(2.3,7.)+11.);
  float a=u.x*1.05+u.y*.62+c*.62+k*.07+(P.x-.5)*.75+(P.y-.5)*.35+S*.25+sin(T*.17)*.16;
  float t=fract(a*1.25), q=fract(a*2.9+.37);
  float e=pow(1.-t,1.55)*smoothstep(0.,.012,t)+(1.-smoothstep(0.,.012,t))*.02;
  e+=.34*pow(1.-q,3.)*smoothstep(0.,.02,q)+.10*smoothstep(.80,1.,t);
  vec3 m=mix(vec3(.49,.535,.575),vec3(.80,.83,.862),smoothstep(0.,.55,e)); m=mix(m,vec3(1.),smoothstep(.55,1.05,e));
  float br=n(vec2(px.x*.012+px.y*.004,px.y*.9))-.5, sp=h(floor(px*.9))-.5;
  m+=br*.085+sp*.05;
  return clamp(m,vec3(.47,.515,.555),vec3(1.));
}
vec3 note(vec2 u,vec2 px){
  float s=px.x/90.,t=px.y/90.; vec3 k=C;
  float l=0.;
  l=max(l,line((t+.55*sin(s*1.1)+.28*sin(s*2.3+t*.6))*4.2,.35));
  l=max(l,line((t-.55*sin(s*1.1+.4)+.28*sin(s*1.7-t*.5))*4.2,.3)*.8);
  vec2 c=(u-vec2(R.x/R.y*.80,.44))*1.; float r=length(c),an=atan(c.y,c.x);
  float ro=smoothstep(.40,.39,r)*smoothstep(.05,.06,r);
  float q=max(line((r+.022*sin(an*18.))*26.,.5),line((r-.022*sin(an*18.))*26.,.5));
  vec3 lt=mix(k,vec3(1.),.46),dk=mix(k,vec3(.03,.10,.08),.42);
  vec3 a=mix(k,lt,l*.75); vec3 b=mix(mix(k,vec3(1),.10),dk,q*.75);
  return mix(a,b,ro);
}
void main(){
  vec2 px=gl_FragCoord.xy; px.y=R.y-px.y; vec2 u=px/R.y; vec2 cs=px/K;
  vec3 m=foil(u,cs);
  if(B>.5){
    vec2 d=vec2(n(cs*.11)-.5,n(cs*.09+9.)-.5)*.006, uv=px/R+d;
    float a=texture(M,uv).r+(n(vec2(cs.x*.05+cs.y*.02,cs.y*.55))-.5)*.62*step(.02,texture(M,uv).r);
    float s=smoothstep(.44,.52,a), lip=texture(M,uv+vec2(-.0016,-.0028)).r-texture(M,uv+vec2(.0016,.0028)).r;
    vec3 j=note(u,cs+vec2(0.,S*R.y/K*.12)); j*=1.-.22*smoothstep(.75,.44,a);
    m=mix(m*(1.-.35*smoothstep(.2,.44,a)),j,s);
  }
  o=vec4(m,1.);
}`

class Shader {
  canvas = document.createElement('canvas'); ok = false; u: Record<string, WebGLUniformLocation | null> = {}
  gl: WebGL2RenderingContext | null
  constructor() {
    const gl = this.gl = this.canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) return
    const p = gl.createProgram()!
    for (const [t, s] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0,1);}'], [gl.FRAGMENT_SHADER, FRAG]] as const) { const x = gl.createShader(t)!; gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x) }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return
    gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0)
    for (const k of ['R', 'P', 'T', 'S', 'K', 'B', 'C']) this.u[k] = gl.getUniformLocation(p, k)
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    this.canvas.addEventListener('webglcontextlost', () => { this.ok = false; document.documentElement.classList.remove('gl') })
    this.ok = true
  }
  size(w: number, h: number) { this.canvas.width = w; this.canvas.height = h; this.gl?.viewport(0, 0, w, h) }
  mask(c: HTMLCanvasElement) { const gl = this.gl!; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c) }
  draw(back: boolean, scale: number, color: number[]) {
    const gl = this.gl; if (!gl || !this.ok) return
    gl.uniform2f(this.u.R, this.canvas.width, this.canvas.height); gl.uniform2f(this.u.P, light.x, light.y); gl.uniform1f(this.u.T, calm ? 0 : performance.now() / 1000); gl.uniform1f(this.u.S, scrollY / innerHeight)
    gl.uniform1f(this.u.K, scale); gl.uniform1f(this.u.B, back ? 1 : 0); gl.uniform3f(this.u.C, color[0], color[1], color[2]); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

type Pt = [number, number]
export const light = { x: .5, y: .4 }, aim = { x: .5, y: .4 }
export const COLORS: Record<string, number[]> = { jade: [0, .788, .541], called: [0, .788, .541], hinted: [1, .541, 0], seen: [.941, .078, .235] }
const back = new Shader(), sheet = new Shader(), pieces = new Set<Foil>(), mask = document.createElement('canvas'), mc = mask.getContext('2d')!
let tint = COLORS.jade, dirty = true, frame = 0

// A scratch is a bundle of strands, the way a coin edge drags. The outer ones run short or break off.
const STRANDS = Array.from({ length: 30 }, (_, i) => { const r = (n: number) => { const x = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return x - Math.floor(x) }; return [r(1), r(2), r(3)] })
function drag(c: CanvasRenderingContext2D, a: Pt, b: Pt, w: number) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .01) return
  const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l, N = Math.max(7, Math.min(30, w / 5 | 0)); c.lineCap = 'butt'
  for (let i = 0; i < N; i++) {
    const [r, q, z] = STRANDS[i], o = ((i + .5) / N - .5) * w * 1.16 + (r - .5) * w / N, edge = Math.abs(o) / (w * .5)
    if (edge > .82 && z > .55) continue
    const more = w * (.05 + q * .34) * (1.15 - edge * .6), less = w * .12
    c.lineWidth = w / N * (edge > .8 ? .5 + z * .5 : 1.75); c.beginPath(); c.moveTo(a[0] - uy * o - ux * less, a[1] + ux * o - uy * less); c.lineTo(b[0] - uy * o + ux * more, b[1] + ux * o + uy * more); c.stroke()
  }
}
/** Rough zigzag strokes that clear a box. */
function zigzag(w: number, h: number, brush: number): Pt[] {
  const rows = Math.max(1, Math.ceil(h / (brush * .72))), out: Pt[] = []
  for (let i = 0; i <= rows; i++) { const y = h * i / rows, j = () => (Math.random() - .5) * brush * .4; out.push([-brush * .3, y + j() + brush * .25], [w + brush * .3, y + j() - brush * .25]) }
  return out
}
function along(path: Pt[], p: number, step: (a: Pt, b: Pt) => void, from = 0) {
  const len = path.slice(1).map((q, i) => Math.hypot(q[0] - path[i][0], q[1] - path[i][1])), all = len.reduce((a, b) => a + b, 0); let done = 0, last: Pt = path[0]
  for (let i = 0; i < len.length; i++) {
    const s = Math.max(0, Math.min(1, (from * all - done) / len[i])), e = Math.max(0, Math.min(1, (p * all - done) / len[i])), at = (t: number): Pt => [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t]
    if (e > s) { step(at(s), last = at(e)) } done += len[i]
  }
  return last
}

/** A sheet of foil over an element. Scratch it by hand, or let it be scratched. */
export class Foil {
  canvas = document.createElement('canvas'); c = this.canvas.getContext('2d')!; m = document.createElement('canvas'); mc = this.m.getContext('2d')!
  w = 0; h = 0; d = 1; at = 0; path: Pt[] = []; gone = false; box = { left: 0, top: 0 }
  constructor(public host: HTMLElement, public brush = 0, public printed = '') {
    this.canvas.className = 'foil'; this.canvas.setAttribute('aria-hidden', 'true'); host.append(this.canvas); this.fit(); pieces.add(this); this.paint(); wake()
  }
  fit() {
    const r = this.canvas.getBoundingClientRect(); this.box = r; this.d = Math.min(devicePixelRatio, r.width > 700 ? 1 : 1.5)
    this.w = r.width; this.h = r.height; if (!this.brush) this.brush = Math.max(18, Math.min(130, r.height * .42))
    for (const x of [this.canvas, this.m]) { x.width = Math.max(1, r.width * this.d); x.height = Math.max(1, r.height * this.d) }
    this.mc.scale(this.d, this.d); this.path = zigzag(this.w, this.h, this.brush); this.at = 0
  }
  scratch(a: Pt, b: Pt, w = this.brush) { drag(this.mc, a, b, w) }
  cover() { this.mc.clearRect(0, 0, this.w, this.h); this.at = 0 }
  /** Scratched as far as p, 0 to 1. Going back covers it again. */
  to(p: number, dust = false) {
    if (Math.abs(p - this.at) < .002) return
    if (p < this.at) this.cover()
    const end = along(this.path, p, (a, b) => drag(this.mc, a, b, this.brush), this.at); this.at = p
    if (dust) crumbs(this.box.left + Math.min(this.w, Math.max(0, end[0])), this.box.top + end[1], 2)
    if (p >= 1) this.mc.fillRect(0, 0, this.w, this.h)
  }
  auto(ms: number, wait = 0): Promise<void> {
    if (calm) return new Promise(done => { this.canvas.classList.add('fade'); setTimeout(() => { this.destroy(); done() }, 350) })
    return new Promise(done => { const t0 = performance.now() + wait, tick = () => { if (this.gone) return done(); const p = Math.max(0, Math.min(1, (performance.now() - t0) / ms)); this.to(p, true); p < 1 ? requestAnimationFrame(tick) : (this.destroy(), done()) }; tick() })
  }
  cleared() { const s = 24, t = document.createElement('canvas'); t.width = t.height = s; const c = t.getContext('2d')!; c.drawImage(this.m, 0, 0, s, s); const d = c.getImageData(0, 0, s, s).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 128) n++; return n / (s * s) }
  paint() {
    if (!this.w) return
    const c = this.c, W = this.canvas.width, H = this.canvas.height, r = this.box = this.canvas.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight + 50) return
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H)
    if (sheet.ok) { const x = sheet.canvas.width / innerWidth, y = sheet.canvas.height / innerHeight, sx = Math.max(0, Math.min(sheet.canvas.width - 2, r.left * x)), sy = Math.max(0, Math.min(sheet.canvas.height - 2, r.top * y)); c.drawImage(sheet.canvas, sx, sy, Math.max(1, Math.min(sheet.canvas.width - sx, r.width * x)), Math.max(1, Math.min(sheet.canvas.height - sy, r.height * y)), 0, 0, W, H) }
    else { const g = c.createLinearGradient(0, 0, W, H); [['0', '#8c96a0'], ['.3', '#fff'], ['.34', '#aab4bd'], ['.7', '#d9dfe4'], ['1', '#8c96a0']].forEach(([a, b]) => g.addColorStop(+a, b)); c.fillStyle = g; c.fillRect(0, 0, W, H) }
    if (this.printed) {
      c.save(); c.scale(this.d, this.d); c.font = `${Math.min(17, this.h * .13)}px "Special Gothic Expanded One"`; c.fillStyle = 'rgba(7,26,20,.30)'; c.rotate(-.12)
      const step = c.measureText(this.printed).width + 26, lh = Math.min(17, this.h * .13) * 1.75; for (let j = -1, y = 0; y < this.h + this.w * .15; j++, y = j * lh) for (let x = -((j & 1) * step / 2) - 30; x < this.w + 40; x += step) c.fillText(this.printed, x, y)
      c.restore()
    }
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .5; c.drawImage(this.m, -1.6 * this.d, -1.6 * this.d); c.globalAlpha = 1
    c.globalCompositeOperation = 'destination-out'; c.drawImage(this.m, 0, 0)
  }
  destroy() { if (this.gone) return; this.gone = true; pieces.delete(this); this.canvas.remove() }
}

// Crumbs of foil that fall off a scratch.
const dustbin = document.createElement('canvas'), dc = dustbin.getContext('2d')!
type Crumb = { x: number; y: number; vx: number; vy: number; a: number; va: number; s: number; l: number; c: string }
let dust: Crumb[] = []
export function crumbs(x: number, y: number, n: number, push = 1) {
  if (calm || dust.length > 260) return
  for (let i = 0; i < n; i++) dust.push({ x, y, vx: (Math.random() - .5) * 5 * push, vy: -Math.random() * 3.4 * push, a: Math.random() * 6, va: (Math.random() - .5) * .4, s: 2 + Math.random() * 6, l: 1, c: ['#f7fafc', '#aeb8c1', '#8b959f', '#dde3e8'][i % 4] })
  wake()
}
function sweep() {
  dc.clearRect(0, 0, dustbin.width, dustbin.height)
  for (const p of dust) { p.vy += .34; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += p.va; p.l -= .014; dc.save(); dc.translate(p.x, p.y); dc.rotate(p.a); dc.globalAlpha = Math.min(1, p.l * 3); dc.fillStyle = p.c; dc.fillRect(-p.s / 2, -p.s * .18, p.s, p.s * .36 * Math.abs(Math.cos(p.a * 1.7)) + .6); dc.restore() }
  dust = dust.filter(p => p.l > 0 && p.y < innerHeight + 20)
}

// The strokes already scratched out of the page behind, for each kind of page, as parts of the window.
const STROKES: Record<string, [number, number, number, number, number][]> = {
  ticket: [[-.05, .30, 1.05, .22, .15], [1.05, .37, -.05, .43, .17], [-.05, .53, 1.05, .47, .16], [1.05, .60, .1, .66, .12], [.62, .02, 1.05, .0, .10]],
  how: [[-.05, .86, 1.05, .74, .2], [1.05, .9, -.05, 1.0, .2], [.7, .02, 1.05, .1, .13]],
  certificate: [[-.05, .28, 1.05, .21, .18], [1.05, .32, -.05, .40, .2], [-.05, .52, 1.05, .45, .2], [1.05, .60, -.05, .66, .15], [-.05, .80, .8, .76, .09]],
  audit: [[-.05, .20, 1.05, .10, .17], [1.05, .27, -.05, .34, .16], [.3, .95, 1.05, .85, .14]],
  results: [[-.05, .18, 1.05, .12, .2], [1.05, .27, .1, .33, .12], [-.05, .95, .7, .85, .14]],
  lost: [[-.05, .4, 1.05, .3, .2], [1.05, .52, -.05, .6, .2]],
}
let strokes: Pt[] = [], w0 = 1, h0 = 1
function backMask(p: number) {
  const list = STROKES[document.body.classList[0]] ?? STROKES.lost; mc.fillStyle = '#000'; mc.globalCompositeOperation = 'source-over'; mc.fillRect(0, 0, w0, h0); mc.strokeStyle = '#fff'
  if (document.body.dataset.field !== 'not-covered') list.forEach(([x, y, X, Y, w], i) => { const q = Math.max(0, Math.min(1, p * list.length * .7 - i * .55)); if (q) drag(mc, [x * w0, y * h0], [(x + (X - x) * q) * w0, (y + (Y - y) * q) * h0], w * h0) })
  dirty = true
}
export const paintField = (k?: string) => { tint = COLORS[k ?? 'jade'] ?? COLORS.jade }

function size() {
  const s = Math.min(devicePixelRatio, innerWidth < 700 ? 1.25 : 1.2)
  back.size(innerWidth * s | 0, innerHeight * s | 0); sheet.size(innerWidth * .8 | 0, innerHeight * .8 | 0)
  w0 = mask.width = innerWidth / 3 | 0; h0 = mask.height = innerHeight / 3 | 0; dustbin.width = innerWidth; dustbin.height = innerHeight
}
let last = 0, running = false
function loop(now: number) {
  requestAnimationFrame(loop)
  if (document.hidden) return
  if (dust.length) sweep(); else if (running) { dc.clearRect(0, 0, dustbin.width, dustbin.height); running = false }
  if (dust.length) running = true
  frame++; light.x += (aim.x - light.x) * .06; light.y += (aim.y - light.y) * .06
  if (now - last < 30) return; last = now
  if (back.ok) { if (dirty) { back.mask(mask); dirty = false } back.draw(true, back.canvas.width / innerWidth, tint) }
  if (pieces.size) { sheet.draw(false, .8, tint); for (const p of pieces) p.paint() }
}
function wake() { if (calm) requestAnimationFrame(() => { if (dirty && back.ok) { back.mask(mask); dirty = false } back.draw(true, back.canvas.width / innerWidth, tint); sheet.draw(false, .8, tint); for (const p of pieces) p.paint() }) }

export function start() {
  back.canvas.className = 'back'; dustbin.className = 'dust'; for (const c of [back.canvas, dustbin]) { c.setAttribute('aria-hidden', 'true'); document.body.prepend(c) }
  paintField(document.body.dataset.field); size(); backMask(calm ? 9 : 0)
  if (back.ok) document.documentElement.classList.add('gl')
  let W = innerWidth, H = innerHeight
  addEventListener('resize', () => { if (innerWidth === W && Math.abs(innerHeight - H) < 120) return; W = innerWidth; H = innerHeight; size(); backMask(9); for (const p of pieces) { const at = p.at; p.fit(); p.to(at) } wake() })
  if (calm) { addEventListener('scroll', wake, { passive: true }); return wake() }
  const t0 = performance.now(), open = () => { const p = (performance.now() - t0) / 1000; backMask(p); if (p < 2) requestAnimationFrame(open) }; open()
  requestAnimationFrame(loop)
  addEventListener('pointermove', e => { aim.x = e.clientX / innerWidth; aim.y = e.clientY / innerHeight }, { passive: true })
  addEventListener('deviceorientation', e => { if (e.gamma != null) { aim.x = .5 + Math.max(-1, Math.min(1, e.gamma / 35)) * .5; aim.y = .5 + Math.max(-1, Math.min(1, ((e.beta ?? 45) - 45) / 35)) * .4 } })
  // The bare foil behind the page scratches too.
  let from: Pt | null = null
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !(e.target as Element).closest('a,button,p,h1,h2,h3,li,table,pre,summary,.paper,.window,blockquote')) from = [e.clientX, e.clientY] })
  addEventListener('pointermove', e => { if (!from) return; mc.strokeStyle = '#fff'; drag(mc, [from[0] / 3, from[1] / 3], [e.clientX / 3, e.clientY / 3], 11); from = [e.clientX, e.clientY]; dirty = true; crumbs(e.clientX, e.clientY, 1) })
  addEventListener('pointerup', () => { from = null })
}
