# 22 · Taste Forge — off-catalog styles, and the Taste Gate every page must pass

Start with [the reader, decision and evidence](23-design-judgment.md). Derive the composition from that relationship. Use a real process, a physical material or the states of a task.

## When
The brief names or implies a style that is not one of the 38 worlds (蒸汽朋克钟表店, art nouveau perfume, vaporwave radio…). If a catalog world fits, use it. If you are unsure, `node scripts/forge.mjs --neighbours "<request>"` shows the nearest worlds.

## The five steps (do not skip, do not reorder)

1. **Worksheet.** `node scripts/forge.mjs --new "<request>" [--slug id]` writes `taste-forge/<slug>/worksheet.json` with the two nearest catalog worlds, their extracted craft, and numeric defaults. Fill every `FILL:` field.
2. **Genome — how the real medium is MADE.** `medium`, ≥3 `process_steps`, ≥2 `tools`, ≥3 `material_physics`, ≥2 `era_constraints`, the six axes, ≥3 `material_rules`, a `motion_personality` (easing from the kit set + when things move and when they never move), ≥4 `never`. Each material rule must say **because <process fact>**. "Warm, rich, luxurious" is refused. "Wheels are drawn from their tooth counts because the train is designed by ratio" is a rule.
3. **Numbers — keep them.** `step_2_numbers` sets the type ratio (1.5 for loud, 1.333 for calm), the display size (≥6× body for loud), line-heights for Latin and Chinese, measures (62ch, 34em), the 8-pt spacing scale, palette slots (1 paper, 1 ink, 1 accent ≤8% of area, ≤1 support), ≤2 type families plus a CJK companion, radius 0 unless the material is soft, a set piece covering ≥30% of the first desktop screen, motion durations, breakpoints 860/420, 44px tap targets. Change one only by writing the reason in `overrides`.
4. **Inherit craft, not layout.** `step_3_inherit.craft` lists what the neighbours do well: easing curves, durations, techniques (DPR clamp, cached renders, pointer capture, reduced-motion parity, offscreen pause…), set-piece mechanics, material primitives, the responsive plan and the proof pattern. Reuse those. `forbidden_layout` lists their composition, hero anatomy and grid grammar. Your composition axis may not equal either.
5. **Three directions, one decision.** New taste-forge/2 worksheets require the audience, decision, evidence, subject swap and subtraction. For each of A/B/C, write a distinct structure, subject detail, first-screen evidence, mobile action, tradeoff, daring and craft risk. Use one structural decision from the worksheet. Keep one buildable direction (risk ≤3), explain why its tradeoff suits the reader, and reject the other two. Daring can break a tie. A quieter alternative can win. Existing v1 worksheets retain their original validation. Geometry and signatures help catch duplication; read the output yourself.

Then `node scripts/forge.mjs --record <slug>` registers the world so it can be reused (`$TASTE_WORLDS` or `~/.taste-engine-worlds.json`) and records it as the style choice. `deal.mjs --style <slug>` accepts it only while the worksheet still validates. `deal.mjs --invent --record` is refused.

## Build with the craft kit
`node scripts/forge.mjs --kit <project-dir>` copies `assets/craft-kit/`: `tokens.css` (scales, spacing, easing set, palette slots), `materials.css` (grain, paper fibre, one-lamp falloff, contact shadow, honest glass, letterpress, hairline) and `craft-kit.js` (a classic script that works from `file://`: `fitCanvas`, `whenVisible`, `rng`, `noise2`/`fbm`, `hatch`, `spring`, `injectFilters`, `tornEdge`, `gearPath`). Assemble the set piece from these, then mark it `data-set-piece`. Build the set piece first.

## The Taste Gate (Law 7). Every page, catalog or forged
`node scripts/critique.mjs page.html` renders the page in Chromium at 390×844 and 1440×900 and **measures** it.

**Hard floors fail regardless of score:**
| Floor | Fails when |
|---|---|
| `ai-default-combo` | ≥3 of: default font (Inter/Roboto/Arial/system-ui…) · purple→blue/cyan/pink gradient · row of rounded cards · equal 3–4-column feature grid · centred hero · emoji icons · stock copy ("unlock", "seamless", "learn more", 赋能, 一站式…) |
| `no-set-piece` | the largest visual (decorative `aria-hidden` art counts; canvas/SVG/image/painted plane or `data-set-piece`, overlapping layers merged) covers <12% of the first desktop screen and <20% anywhere |
| `flat-type-scale` | largest text ÷ body text < 2.5× at either size |
| `too-many-families` | >2 type families (a CJK companion does not count) without `<meta name="taste-fonts" content="<why>">`; >4 never |
| `reduced-motion-missing` | CSS loops or requestAnimationFrame still running under reduced motion, or motion and no `prefers-reduced-motion` anywhere in the page or its local CSS/JS |
| `missing-glyphs` | CJK characters that none of the page's bundled families can draw (tofu offline) |
| `template-page` | template-ness > 40/100 |
| `no-unreasonable-move` | none of the five unreasonable decisions is detected |

**Score (0–100), threshold 72** (all catalog specimens pass it, `npm run test:gate` checks that; `--threshold`/`TASTE_CRITIQUE_MIN` can only raise it): type contrast 15 · size count 8 · families 8 · palette size 10 · text contrast 10 · density/whitespace 10 · alignment to shared edges 10 · set-piece share 15 · AI tells 8 · boldness 6. Desktop counts 60%, phone 40%.

**Template-ness** adds: top nav bar 12 · centred hero 14 · CTA pair 10 · card/feature grid 14 · logo strip 8 · testimonial 8 · footer columns 8 · equal full-width sections 8 · everything rectangular 10 · plain vertical scroll with no interaction 8 · stock copy ≤8 (÷108).

**Unreasonable decisions it can see:** clip-path/rotation/arched or SVG shapes on large areas, or a procedural canvas/SVG set piece (non-rectangular) · ≥3 text runs or a control inside the set piece · vertical writing, horizontal scrollers or a fixed stage · one text 8× body or a set piece 10× the next visual · pointer/keyboard handlers on the set piece (mechanism as interface).

## The art-director review (required for a pass)
`node scripts/critique.mjs page.html --review-template` writes `page.html.taste-review.md`. Fill each section after opening the screenshots the run wrote (`taste-qa/critique-<page>-390x844.png`, `-1440x900.png`, `-detail@2x.png`): **Squint test** (25% zoom: first, second, third) · **Hierarchy** · **Signature moment** · **Detail at 2x** · **Unreasonable decision** · **Subject swap** · **Iterations**. Each needs ≥40 characters of actual observation (repeated characters, or the same text in two sections, are refused), no TODO, and the review must cite a screenshot file. Name an unrelated subject and a concrete relationship that would break. The new review heading replaces the old yes/no question. Update existing review files when rerunning.

## The loop
1. Run critique. 2. Fix the **first** failing reason only. 3. Look at the screenshots again. 4. Re-run. Stop at **4 failing runs in a row** on one page (exit 4) and report the screenshots and reasons to the user.
The first run normally fails only because the review cannot be written before its screenshots exist; such a run does not count, and a pass resets the count.
After two failed measurements the engine recommends a review without overwriting the style. Compare two renderings with `node scripts/lens.mjs before.png after.png`. Use `forge.mjs --fallback <slug>` only for an intentional switch, then explain it.

## What enforces it
On pass, critique stamps `taste-qa/critique.json` with the SHA-256 of the page **and** of the review. `slop-check.mjs` (CLI and Stop hook) raises `taste-gate-unpassed` for any full HTML page whose stamp is missing, failing, stale (page or review edited afterwards) or below the floor threshold. No flag or environment variable skips it. For React, Vue, Svelte and Astro, `--url` records a specific entry and route with a package freshness check; the gate applies once a style choice is recorded. The Stop hook blocks once per stop and lets the second attempt through, and the review text is only checked for form, so the gate catches omissions, not dishonesty. Only the skill's own specimens under `assets/` are exempt.

## Worked example
`data/forge-example.json` is the filled worksheet for 蒸汽朋克钟表店 → `brass-escapement` (neighbours hardware-synth + art-deco-gilded; kept C "the movement is the shop", killed A window display and B catalogue dial). A typical first draft (nav bar, centred hero, two pill CTAs, three emoji feature cards, testimonial, footer columns, Inter, purple gradient) scores 62 and hits five floors. The forged page scores 96 with no floors.

## Route coverage

Run from one working directory (the package root). Use the same source path and absolute URL in `qa.mjs`, `critique.mjs --review-template` and `critique.mjs`. Each entry, path, query and fragment gets distinct screenshots, history and review. QA and critique must agree on the full URL. A port change replaces the same route record after both commands rerun. Do not put secrets in test URLs.

By default each changed component needs its own entry. To test several views of one entry or components shared across pages, put an array like this in `taste-choice/routes.json`. Paths are relative to the working directory. Run both commands for each declared entry/URL pair.

```json
[
  {"entry":"src/Home.tsx","url":"http://localhost:5173/","components":["src/Nav.tsx"]},
  {"entry":"src/Search.tsx","url":"http://localhost:5173/search","components":["src/Nav.tsx"]}
]
```

A change to Nav requires both rows. Without assignments, all recorded variants of that entry must agree; unlisted routes cannot be discovered automatically. The map describes what you actually rendered, not a dependency scanner. A file change invalidates the package digest, including JS, TS, MJS, CJS, MTS, CTS, supported component and CSS files (test, spec, stories, hidden and build trees excluded). This can require extra runs on unrelated edits. Assets, remote data and files outside the package need a manual rerun. Regenerate old project-wide records after upgrading.
