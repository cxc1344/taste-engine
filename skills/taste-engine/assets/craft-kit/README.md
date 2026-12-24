# Craft kit — assemble, don't invent

Copy into a project with `node scripts/forge.mjs --kit <project-dir>`. Everything is offline, dependency-free and reduced-motion aware.

| File | What it gives you | Use it for |
|---|---|---|
| `tokens.css` | Type scale (`--t-2 … --t6`, ratio 1.5 / 1.333 / 1.2 via `data-scale`), `--display` (≥6× body), line-heights (Latin and Chinese), measures, 8-pt spacing `--s1…--s10`, the easing set (`--ease-out-quart`, `--ease-out-expo`, `--ease-in-out-quint`, `--spring-soft`, `--spring-firm`, `--viscous`, `--ratchet`, `--stop-motion`), durations, four palette slots | Never type an ad-hoc px or colour. Fill the palette slots and add nothing else |
| `materials.css` | `.ck-grain` (film grain), `.ck-fibre` (rag/kraft paper), `.ck-lamp` (one-lamp light falloff, move `--lx/--ly`), `.ck-rest` (contact shadow), `.ck-glass` (with reduced-transparency fallback), `.ck-impress` (letterpress), `.ck-rule` (hairline) | Surfaces that look made |
| `craft-kit.js` (classic script: `<script src="craft-kit/craft-kit.js">`, then `const {…} = CraftKit`) | `fitCanvas` (DPR clamp), `whenVisible` (pause offscreen), `rng` (seeded), `noise2`/`fbm`, `hatch` (procedural engraving, width follows tone), `spring` (interruptible), `injectFilters` (`#ck-ink-bleed`, `#ck-rough`, `#ck-emboss`), `tornEdge` (clip-path), `gearPath` (meshing gears) | The set piece's physics and texture |

Rules: one material overlay per surface, grain ≤ 6% opacity, one lamp per page, at most one infinite loop (and it stops under reduced motion). The kit raises execution quality; it does not choose a layout. The layout comes from the kept forge direction.

### Interaction helpers
- `glide(initial, paint, {duration, ease})` returns `to(value)`, `jump(value)`, `value` and `destroy()`. Preserve the current scalar when retargeting. A live reduced-motion change lands on the target.
- `scrub(surface, range, {sensitivity})` pairs a horizontal drag surface with a native range. Returns a cleanup function. Escape, pointer cancellation, unexpected loss of capture and blur roll back.
- `reorder(elements, commit, duration)` animates retained, untransformed wrappers after a synchronous reorder. Returns a cancellation function. DOM order updates even under reduced motion.

Examples and input tests are in references/24-motion-feedback.md.
