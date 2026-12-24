/* Taste Engine craft kit · craft-kit.js — reusable, tested primitives, no dependencies.
 * A CLASSIC script (works from file:// where ES-module imports are blocked):
 *   <script src="craft-kit/craft-kit.js"></script>
 *   <script> const { reduced, fitCanvas, rng, noise2, fbm, hatch, spring, whenVisible, injectFilters, tornEdge, gearPath } = CraftKit; </script>
 * Assemble the set piece from these instead of inventing physics/noise/hatching from scratch. */
(function (global) {

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/** prefers-reduced-motion as a live boolean + change hook. */
const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false, addEventListener() {} };
const reduced = () => mq.matches;
const onReducedChange = (fn) => mq.addEventListener('change', () => fn(mq.matches));

/** Size a canvas to its CSS box with a clamped DPR (default 2). Returns {ctx, w, h, dpr} in CSS pixels. */
function fitCanvas(canvas, maxDpr = 2) {
  const r = canvas.getBoundingClientRect(), dpr = Math.min(maxDpr, devicePixelRatio || 1);
  canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
  const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: r.width, h: r.height, dpr };
}
/** Run fn while the element is on screen and the tab visible; returns stop(). */
function whenVisible(el, start, stop) {
  let on = false; const set = (v) => { if (v === on) return; on = v; v ? start() : stop(); };
  const io = new IntersectionObserver(([e]) => set(e.isIntersecting && !document.hidden)); io.observe(el);
  const vis = () => set(!document.hidden && on); document.addEventListener('visibilitychange', vis);
  return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis); set(false); };
}

/** Seeded PRNG (mulberry32): the same seed → the same "hand-made" irregularity on every render. */
function rng(seed = 1) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/** Value noise in [0,1] and fractal sum. */
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function noise2(x, y) { const xi = Math.floor(x), yi = Math.floor(y), xf = smooth(x - xi), yf = smooth(y - yi); return lerp(lerp(h2(xi, yi), h2(xi + 1, yi), xf), lerp(h2(xi, yi + 1), h2(xi + 1, yi + 1), xf), yf); }
function fbm(x, y, oct = 4) { let v = 0, a = .5, f = 1; for (let i = 0; i < oct; i++) { v += a * noise2(x * f, y * f); f *= 2.03; a *= .5; } return v / (1 - .5 ** oct); }

/** Procedural engraving hatch: draws parallel burin lines whose WIDTH follows tone(x,y) ∈ [0 light … 1 dark].
 *  Lines swell and taper like a cut, never vary in spacing. opts: {angle, spacing, maxWidth, ink, step, clip(x,y)→bool, cross:0..1} */
function hatch(ctx, w, h, tone, o = {}) {
  const ang = o.angle ?? -0.6, sp = o.spacing ?? 4, mw = o.maxWidth ?? sp * .78, step = o.step ?? 1.5;
  const ca = Math.cos(ang), sa = Math.sin(ang), diag = Math.hypot(w, h);
  ctx.fillStyle = o.ink || '#1b1712';
  for (let d = -diag; d < diag; d += sp) {
    let prev = null;
    for (let t = -diag; t < diag; t += step) {
      const x = w / 2 + ca * t - sa * d, y = h / 2 + sa * t + ca * d;
      if (x < -2 || y < -2 || x > w + 2 || y > h + 2 || (o.clip && !o.clip(x, y))) { prev = null; continue; }
      const k = clamp(tone(x, y), 0, 1); const lw = mw * Math.pow(k, 1.15);
      if (lw < .12) { prev = null; continue; }
      if (prev) { const nx = -sa * lw / 2, ny = ca * lw / 2, px = -sa * prev.lw / 2, py = ca * prev.lw / 2;
        ctx.beginPath(); ctx.moveTo(prev.x + px, prev.y + py); ctx.lineTo(x + nx, y + ny); ctx.lineTo(x - nx, y - ny); ctx.lineTo(prev.x - px, prev.y - py); ctx.fill(); }
      prev = { x, y, lw };
    }
  }
  if (o.cross > 0) hatch(ctx, w, h, (x, y) => clamp((tone(x, y) - (1 - o.cross)) / o.cross, 0, 1), { ...o, angle: ang + 1.2, cross: 0 });
}

/** Critically-damped-ish spring toward a target; interruptible (call .to() any time). onStep(value, velocity). */
function spring(value, onStep, { stiffness = 180, damping = 22, mass = 1 } = {}) {
  let x = value, v = 0, target = value, raf = 0, last = 0;
  const tick = (t) => { if (reduced()) { x = target; v = raf = 0; onStep(x, 0); return; } const dt = Math.min(.032, (t - last) / 1000 || .016); last = t; const f = -stiffness * (x - target) - damping * v; v += f / mass * dt; x += v * dt; onStep(x, v);
    if (Math.abs(v) < .01 && Math.abs(x - target) < .001) { x = target; v = 0; onStep(x, 0); raf = 0; return; } raf = requestAnimationFrame(tick); };
  return { to(t) { target = t; if (reduced()) { cancelAnimationFrame(raf); raf = 0; x = t; v = 0; onStep(x, 0); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }, get value() { return x; }, kick(dv) { v += dv; this.to(target); } };
}

/** Inject SVG filters once: #ck-ink-bleed (wet ink spreading into fibre), #ck-rough (torn/deckled edge), #ck-emboss. */
function injectFilters() {
  if (document.getElementById('ck-filters')) return;
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.id = 'ck-filters'; s.setAttribute('aria-hidden', 'true'); s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.style.position = 'absolute';
  s.innerHTML = `<filter id="ck-ink-bleed" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="2.2"/><feGaussianBlur stdDeviation=".35"/><feComponentTransfer><feFuncA type="table" tableValues="0 .9 1"/></feComponentTransfer></filter>
  <filter id="ck-rough"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="4" seed="7"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>
  <filter id="ck-emboss"><feGaussianBlur in="SourceAlpha" stdDeviation="1.2" result="b"/><feSpecularLighting in="b" surfaceScale="2" specularConstant=".7" specularExponent="18" lighting-color="#fff" result="s"><feDistantLight azimuth="225" elevation="40"/></feSpecularLighting><feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s2"/></feMerge></filter>`;
  document.body.prepend(s);
}

/** A torn-paper edge as a clip-path polygon string (percent units). side: 'bottom'|'top'|'both'. */
function tornEdge(seed = 1, side = 'bottom', teeth = 46, depth = 2.4) {
  const r = rng(seed), pts = [];
  const edge = (y0, dir) => { const a = []; for (let i = 0; i <= teeth; i++) a.push(`${(i / teeth * 100).toFixed(2)}% ${(y0 + dir * r() * depth).toFixed(2)}%`); return a; };
  if (side === 'top' || side === 'both') pts.push(...edge(0, 1)); else pts.push('0% 0%', '100% 0%');
  if (side === 'bottom' || side === 'both') pts.push(...edge(100, -1).reverse()); else pts.push('100% 100%', '0% 100%');
  return `polygon(${pts.join(',')})`;
}

/** Gear outline path (SVG d) with trapezoid teeth: teeth, outer radius, root depth. Ratio between two meshing gears = teeth₂/teeth₁. */
function gearPath(teeth, r, depth = r * .12, hole = r * .2) {
  const rr = r - depth, p = []; const step = Math.PI * 2 / teeth;
  for (let i = 0; i < teeth; i++) { const a = i * step; const pts = [[rr, a], [r, a + step * .18], [r, a + step * .42], [rr, a + step * .6]];
    for (const [R, A] of pts) p.push(`${(R * Math.cos(A)).toFixed(2)},${(R * Math.sin(A)).toFixed(2)}`); }
  return `M${p.join('L')}Z M${hole},0 A${hole},${hole} 0 1,0 ${-hole},0 A${hole},${hole} 0 1,0 ${hole},0Z`;
}

/** Abort a pending motion without losing the current value. Use for any scalar
 * (light, angle, overlay opacity). Values are logical state, not pixels. */
function glide(value, paint, {duration=260, ease=t=>1-(1-t)**3}={}) {
  let id=0, target=value, dead=false;
  const stop=()=>{cancelAnimationFrame(id);id=0};
  const jump=next=>{
    if(dead)return;
    stop();target=value=next;paint(next);
  };
  function to(next) {
    if(dead)return;
    if(reduced() || duration<=0 || next===value)return jump(next);
    stop();target=next;
    const from=value, start=performance.now();
    function frame(t) {
      const p=clamp((t-start)/duration,0,1);
      if(p===1 || reduced())return jump(next);
      id=requestAnimationFrame(frame);value=lerp(from,next,ease(p));paint(value);
    }
    id=requestAnimationFrame(frame);
  }
  const changed=()=>{if(reduced() && id)jump(target)};
  mq.addEventListener('change',changed);
  return {to,jump,get value(){return value},destroy(){dead=true;stop();mq.removeEventListener?.('change',changed)}};
}

/** Direct manipulation for a horizontal surface with a native range equivalent.
 * No synthetic change on cancellation. Returns a disposer for component unmount. */
function scrub(surface, range, {sensitivity=1}={}) {
  let drag=null;
  const life=new AbortController(), signal=life.signal;
  const old=surface.style.touchAction;
  surface.style.touchAction='pan-y pinch-zoom';
  const set=v=>{
    const prev=range.value;
    range.value=String(v); // Native min/max/step sanitization.
    if(prev!==range.value)range.dispatchEvent(new Event('input',{bubbles:true}));
  };
  function finish(commit){
    if(!drag)return;
    const {id,initial}=drag;drag=null;
    if(surface.hasPointerCapture(id))surface.releasePointerCapture(id);
    if(!commit)set(initial);
    else if(range.valueAsNumber!==initial)range.dispatchEvent(new Event('change',{bubbles:true}));
  }
  surface.addEventListener('pointerdown',e=>{
    if(drag || !e.isPrimary || e.button!==0 || range.disabled)return;
    surface.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,initial:range.valueAsNumber,
      scale:((Number(range.max||100)-Number(range.min||0))*sensitivity)/Math.max(1,surface.clientWidth)};
  },{signal});
  surface.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId)set(drag.initial+(e.clientX-drag.x)*drag.scale);
  },{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(type,e=>{
    if(drag?.id===e.pointerId)finish(type==='pointerup');
  },{signal});
  window.addEventListener('keydown',e=>{if(e.key==='Escape')finish(false)},{signal});
  window.addEventListener('blur',()=>finish(false),{signal});
  return ()=>{life.abort();finish(false);surface.style.touchAction=old};
}

/** Preserve perceived position while the DOM commits a reorder immediately.
 * Only transform wrappers that have no transform of their own. */
function reorder(nodes, commit, duration=240) {
  const items=Array.from(nodes);
  const before=items.map(el=>el.getBoundingClientRect());
  items.forEach(el=>moving.get(el)?.cancel());
  commit();
  if(reduced())return ()=>{};
  const after=items.map(el=>el.getBoundingClientRect());
  const running=[];
  items.forEach((el,i)=>{
    const dx=before[i].left-after[i].left, dy=before[i].top-after[i].top;
    if(!el.isConnected || !(dx||dy) || !el.animate)return;
    const a=el.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],
      {duration,easing:'cubic-bezier(.18,.8,.26,1)'});
    moving.set(el,a);running.push(a);
  });
  function cancel(){running.forEach(a=>a.cancel())}
  mq.addEventListener('change',cancel);
  Promise.allSettled(running.map(a=>a.finished)).then(()=>mq.removeEventListener?.('change',cancel));
  return cancel;
}
const moving=new WeakMap();

global.CraftKit = { glide, scrub, reorder, clamp, lerp, smooth, reduced, onReducedChange, fitCanvas, whenVisible, rng, noise2, fbm, hatch, spring, injectFilters, tornEdge, gearPath };
})(typeof window !== 'undefined' ? window : globalThis);
