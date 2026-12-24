# 15 · Originality — how to be bold instead of copying

Agents given a template tend to change the words and stop. That is the failure this file exists to prevent. The specimens are **evidence of the quality bar**, not starting points.

## The process (do it in this order)
1. **Concept sentence.** "This page is a ___ for ___; its signature moment is ___." No specimen allowed in the sentence. The dealer's `suggested_domain` is a safe prompt.
2. **Pick one mutation** from `originality.mutations` and let it change the skeleton (composition twist), the hero object (set piece) and a rule you must obey (constraint).
3. **Extract rules, not markup.** From the style: world, material, palette logic, type system, motion personality, never-list. Write them as 5 bullet rules in your own words.
4. **Sketch the skeleton in a comment** (ASCII boxes) that is visibly different from the specimen's.
5. **Build the set piece first** — it must be hand-made for this page (generative SVG/canvas, scroll-driven transformation, a tactile control, a typographic machine…).
6. **Preview at 390 and 1440**, ask "would a stranger think this was made by a human designer for this subject?" If it looks like a theme, push one thing further: scale, crop, density, or motion.
7. `node scripts/diverge.mjs page.html` — must pass.

## Derivative vs original (same style: neo-brutal-pop)
| Derivative | Original |
|---|---|
| Specimen's 12-col hero, new title text | A ticket-stub layout where the page scrolls like a receipt; stickers are the nav |
| Cards with the same hard shadow, new prices | A price ladder drawn as stacked blocks whose height IS the price |
| Marquee with new words | A marquee that doubles as the progress bar |
| Same class names `.h-title .card .stick` | Own vocabulary: `.stub .perf .stamp` |

## Boldness ladder (go at least two rungs beyond "pleasant")
1. Pleasant — correct and tidy (this is the floor, not the goal)
2. Distinctive — one unmistakable decision (a giant cropped object, an unusual axis)
3. Authored — the layout, copy and motion could only belong to this subject
4. Signature — someone would screenshot it

## Never
Copy a specimen's DOM, selectors, copy, numbers or domain · hero→3 cards→testimonial→CTA · purple/blue gradient blob · emoji as icons · centred-everything because it is safe.

## Inventing a new style
Use the Taste Forge, not free improvisation: `node scripts/forge.mjs --new "<request>"` → fill the genome (from the medium or task), keep the numeric defaults, inherit craft from the two nearest worlds (never their layout), compare three reading orders, mobile actions and tradeoffs, then justify one buildable direction by reader benefit → `--check` → `--record` → `--kit <dir>`. Then build, run `qa.mjs` and pass the Taste Gate (`critique.mjs` + written review). See `references/22-taste-forge.md`. To ship a forged world as a catalog style, build its specimen, add a record to `data/styles.json` and run `style-check.mjs --self`.
