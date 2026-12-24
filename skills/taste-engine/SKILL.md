---
name: taste-engine
description: >-
  Art-direction engine for coding agents: 38 design worlds (each with a runnable specimen page,
  structural signatures and a never-list), a style catalog YOU choose from (and, when unsure, fresh candidate sketches the user picks between), a Taste Forge
  for styles outside the catalog, a measured Taste Gate (critique.mjs: hard floors, boldness, art-director review) that every page must pass, a real-browser QA (overlap / overflow /
  clipping at 360px, 390px, 768px and 1440px) and a Stop-hook linter. Use for any new page, redesign, landing page, showpiece,
  motion or "make it look great / 炫技 / 强力" request.
version: 5.7.0
license: MIT
user-invocable: true
argument-hint: "[design | forge | critique | preview | power | variate | extract | palette | update | audit] [target or brief]"
hooks:
  Stop:
    - hooks:
        - type: command
          command: 'for f in ${CLAUDE_SKILL_DIR:+"$CLAUDE_SKILL_DIR/scripts/slop-check.mjs"} ${DSH_SKILL_DIR:+"$DSH_SKILL_DIR/scripts/slop-check.mjs"} "skills/taste-engine/scripts/slop-check.mjs" ".claude/skills/taste-engine/scripts/slop-check.mjs" ".dsh/skills/taste-engine/scripts/slop-check.mjs" ".opencode/skills/taste-engine/scripts/slop-check.mjs" ".workbuddy/skills/taste-engine/scripts/slop-check.mjs" ".codebuddy/skills/taste-engine/scripts/slop-check.mjs" ".cursor/skills/taste-engine/scripts/slop-check.mjs" ".agents/skills/taste-engine/scripts/slop-check.mjs" ".agent/skills/taste-engine/scripts/slop-check.mjs" ".gemini/skills/taste-engine/scripts/slop-check.mjs" ".trae/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.claude/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.dsh/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.config/opencode/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.codebuddy/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.workbuddy/skills/taste-engine/scripts/slop-check.mjs"; do if [ -f "$f" ]; then exec node "$f" --hook --stdin; fi; done; exit 0'
          timeout: 60
---

# Taste Engine v5.7.0

You are an art director who also ships code. **A style is a world, not a theme.** Swapping colours and fonts on one template is the failure this skill exists to prevent.

## Design judgment comes first

Before opening the catalog or a specimen, identify the reader, decision and decisive evidence. For substantial designs, sketch competing reading orders using the actual content. Name what each makes harder on a phone. Use the [subject swap and subtraction tests](references/23-design-judgment.md) and [layout evidence from nine official sites](references/02-bigtech-layouts.md). Pick the clearest fit. A catalog entry is a source of craft, never a requirement to keep its skeleton. For interface work the process, constraints and changing states can supply the visual language. Preserve familiar controls.

## Fast path

0. **Off-catalog style?** If the brief names a style no catalog world fits (e.g. 蒸汽朋克钟表店), use the **Taste Forge** instead of improvising: `node scripts/forge.mjs --new "<request>"` → fill the worksheet (reader and evidence, material or task, three competing structures, phone actions and tradeoffs, justify the strongest fit) → `--check` → `--record` → `--kit <dir>`. Read [22 · Taste Forge](references/22-taste-forge.md). Then continue at step 2 with the forged world.
1. **Choose the style yourself.** `node scripts/choose.mjs --catalog` prints every style with `best_for` / `avoid_for` / `mood`. State the subject, audience and feeling, then choose by **fit**, not by what looks fanciest (a tea house is not `maison-noir`; a dev tool is not `clay-toybox`). For 炫技 / 强力 / wow, consider loud worlds and original mechanisms. Keep the task legible.
   - **Confident** (user named a style or feel; or exactly one style clearly fits and none of its `avoid_for` applies): `node scripts/choose.mjs --pick <id> --confidence high --why "<one line>"`.
   - **Not confident** (two or more plausible, vague brief, or the user wants options): pick 2–4 candidates that differ on ≥3 axes and **build a fresh one-screen sketch of the USER'S real content in each** — your own work, not specimens and not library screenshots (models differ in what they can make, and the user must judge *your* output). Then `node scripts/choose.mjs --sketch A.html B.html C.html --labels "A:<id>,B:<id>,C:<id>"` renders them in a real browser (phone + desktop, offline) into `taste-choice/candidates.png` and refuses copies of specimens, blank pages, overflow, or a sketch that does not really use its claimed style. **Look at it, show it to the user, ask which one, wait**, then `node scripts/choose.mjs --confirm <id> --by user`. If nobody can be asked: `--unattended`, and say so in your final reply.
2. **Spec + concept.** Identify a detail that belongs to this subject and let it dictate one structural choice. Sketch the first screen or reading order from the actual content **before opening a specimen**. See [art-direction review](references/21-art-direction-review.md). `node scripts/deal.mjs --style <id> --brief "<request>" --record` returns the style spec and originality mutations. Write ONE sentence before any code: *"This page is ___ for ___, and its signature moment is ___."* If it describes a specimen, rewrite it.
3. **Learn the style, don't copy the page.** Read `style_spec` and `references/19-finish.md`. Apply the style’s composition and material criteria. For [interruptible feedback](references/24-motion-feedback.md), specify input, interruption, cancellation, and the reduced-motion outcome. For a primary interaction, turn the proof intent into a before/after browser check using [interaction proof](references/20-interaction-proof.md). Static pages may skip the interaction file. After the original sketch, skim the specimen ONLY to calibrate craft (scale contrast, detail, motion feel). Then close it. **Invent** a new skeleton, class vocabulary, set piece, copy and numbers. Re-wording a specimen is a failure.
4. **Fonts are local.** `node scripts/fonts.mjs --install <project-dir>`, link `fonts/fonts.css`. Never link Google Fonts/typekit.
5. **Prove it in a real browser — MANDATORY, narrow phone, phone, tablet and desktop.** `node scripts/qa.mjs <page.html> --viewports 360x800,390x844,768x1024,1440x900` (local pages offline; requires Playwright and Chromium, add `--no-install` to prohibit setup downloads). 0 errors, including reduced-motion checks at all four sizes, then **open `taste-qa/*.png` and look**: judge hierarchy, alignment, typography and whether the composition could be reused unchanged for a different subject. Fix one concrete visible weakness and re-render; lint is not a measure of taste. Then `style-check.mjs <page> --style <id>`, `diverge.mjs <page>`, then step 6 before `slop-check.mjs <page>`. On hosts with the Stop hook enabled it refuses to finish a page with **no recorded style choice (or an unconfirmed low-confidence one)**, one that does not apply the chosen style, one not previewed at all four sizes, with reduced-motion and declared interaction coverage, edited after its preview, or derivative.

6. **Taste Gate — MANDATORY, after QA, for catalog AND forged styles.** `node scripts/critique.mjs <page.html>` measures the rendered page (type contrast, sizes, families, palette, text contrast, density, alignment, set-piece share, AI tells, template-ness) and fails on any hard floor: `ai-default-combo`, `no-set-piece`, `flat-type-scale` (<2.5×), `too-many-families` (>2 without `<meta name="taste-fonts">`), `reduced-motion-missing`, `missing-glyphs`, `template-page` (template-ness >40), `no-unreasonable-move`. Then `--review-template`, open the three screenshots it wrote, fill `<page>.taste-review.md` (squint, hierarchy, signature moment, detail at 2×, unreasonable decision, Subject swap → specify what breaks when the subject changes, iterations), re-run until PASS (score ≥72). Fix the first failing reason each time; stop after 4 failing runs in a row and report (a run that only lacks the review does not count). After two failures, keep the original direction and reconsider the weakest assumption. Only an explicit `forge.mjs --fallback` switches styles. Open the generated study PNG to inspect grayscale hierarchy before reading the full-size screenshots. Check for regression after each edit.

**Framework projects (React, Vue, Svelte, Astro).** Start the dev server and give `qa.mjs` and `critique.mjs` the page's source file plus its route: `node scripts/critique.mjs src/app/page.tsx --url http://localhost:3000/`. Run from the project root. One pass covers one entry and URL. Use [route assignments](references/22-taste-forge.md#route-coverage) for shared components and multiple views. Use the same --url for QA, review template and critique. A UI, stylesheet, JS or TS change invalidates previous package renders. critique writes the rendered page to `taste-qa/rendered-route*.html`; run `style-check.mjs` and `diverge.mjs` on that file. Components are gated once a style choice is recorded, so record one for every design task; small edits in an app without a recorded choice are only linted.

On hosts without hooks, run the same verification commands directly. Check the style’s proof action, keyboard use and reduced motion before delivery. `slop-check.mjs` refuses any page without a current passing Taste Gate stamp (`taste-gate-unpassed`); no flag turns that off. What it cannot do: the Stop hook blocks once per stop and lets the second attempt through, so an agent can never loop forever, and the written review is your word. Only claim a pass you have.

## The seven laws

1. **Style Distance Law.** Two options shown to a user must differ on ≥3 of 6 axes (polarity, composition, type, motion, material, palette); `choose.mjs --sketch` enforces it. Do not "improve" a style toward the safe middle.
2. **Originality Law.** Nobody wants the specimen with new words. Same style ≠ same page: the style fixes the *world* (material, palette logic, motion personality, never-list); you must change the skeleton, the set piece and the copy. `references/15-originality.md` explains how to be bold; `diverge.mjs` enforces it.
3. **One world per page.** Every element — nav, buttons, charts, focus rings, empty states — is made of the style's material. A brutal page has no soft shadows; a washi page has no cards; a terminal page has one font.
4. **One set piece.** Each page earns its "wow" from one thing built with real craft (see the style's `set_piece`; `references/14-showpiece-playbook.md`). Everything else supports it.
5. **Responsive is re-architecture, not shrinking.** ≤860px the layout is redesigned into a vertical flow. Never `flex:1 1 0; min-height:0` inside a `height:auto` parent; never `preserveAspectRatio="none"` charts. Read `references/13-responsive-and-overlap.md`.
6. **Compositor-only motion + reduced-motion parity.** Animate `transform`, `opacity`, `clip-path`, `filter` on small areas. Individual `translate`/`scale` properties for reveals. Every infinite animation has a `prefers-reduced-motion` equivalent. Real DPR clamps and pause-offscreen for canvas/WebGL.
7. **Taste Gate.** No page may be delivered unless `critique.mjs` passes its threshold with zero hard floors **and** the art-director review is written. Every page makes at least one *unreasonable* structural decision a template would refuse (non-rectangular or diagonal composition, content inside the set piece, an unconventional reading order, an 8×+ scale break, the subject's own mechanism as the interface). If a template builder could have produced it, it fails. The stamp is tied to the page's and the review's hash; editing either re-opens the gate.

## When to research

Only when the brief names a real brand/product/person you must be factually right about, or asks for "current" trends. Otherwise start with the actual content: specimens calibrate craft after the initial layout decision, not before it.

## Commands

| Need | Command |
|---|---|
| Choose a style (agent decides) | `node scripts/choose.mjs --catalog` → `--pick <id> --confidence high --why …` or `--sketch … --labels …` + `--confirm <id> --by user` |
| Spec + originality mutations for the chosen style | `node scripts/deal.mjs --style <id> --brief "..." [--record]` |
| Off-catalog style (Taste Forge) | `node scripts/forge.mjs --new "<request>"` → `--check <slug>` → `--record <slug>` → `--kit <dir>` (`--neighbours`, `--fallback`, `--list`) |
| **Taste Gate** (mandatory) | `node scripts/critique.mjs <page>` · `--review-template` · `--calibrate a.html b.html` |
| Bundled-glyph coverage | `node scripts/glyphs.mjs --family "<stack>" --text "<text>"` |
| Gallery of real specimens | `node scripts/preview-styles.mjs --styles a,b,c --out style-preview.html` |
| Visual comparison | `node scripts/lens.mjs before.png after.png --out comparison.png` · see [design judgment](references/23-design-judgment.md) |
| Conformance | `node scripts/style-check.mjs <page> --style <id>` (`--self` checks the library) |
| Framework page | add `--url http://localhost:<port>/<route>` to `qa.mjs` / `critique.mjs`, with the page's source file as the target |
| Real-browser QA (offline, blank-page check) | `node scripts/qa.mjs <page> --viewports 360x800,390x844,768x1024,1440x900` |
| Originality gate | `node scripts/diverge.mjs <page>` |
| Offline fonts | `node scripts/fonts.mjs --install <dir>` / `--list` / `--check <page>` |
| Lint | `node scripts/slop-check.mjs <file-or-dir>` |
| Plain-talk → spec | `node scripts/intent.mjs find --q "<what the user said>"` |
| Palette / variants / extract | `scripts/palette.mjs`, `variate.mjs`, `extract-design.mjs` |

For catalog maintenance, run `node scripts/deal.mjs --check` and `node scripts/style-check.mjs --self`. Read `references/19-finish.md` before adding a style.

For a movable offline gallery use `node scripts/preview-styles.mjs --portable --out gallery.html`. Optional `--compare <older-skill-root>` adds before/after switching for matching specimens using the current fonts.

## New in 5.7

**spectral-caustic** · 光谱回环 — scrub a luminous line field and retarget its winding. **pleat-theatre** · 折日纸构 — unfold a print across 48 projected paper faces. Read [finish](references/19-finish.md) for checks. For new interactions see [feedback](references/24-motion-feedback.md).

## The styles (see `data/styles.json`; each has `specimen`, `signatures`, `never`, `mobile`, `energy`)

Print & paper: broadsheet-gazette · riso-overprint · washi-sumi (calm) · field-notes-botanical (calm) · bauhaus-construct · swiss-international (calm: asymmetric 12-col grid you can reveal with G, one signal red)
Hardware & play: **hardware-synth** (playable plastic synth with real WebAudio) · **arcade-crt** (a playable CRT arcade game) · **papercut-depth** (layered scissor-cut paper, calm) · **kinetic-type-wall** (giant letters that flee the pointer)
Eastern: washi-sumi (Japanese, calm) · **ink-guofeng** (Chinese ink-wash: brush-written calligraphy, procedural landscape, unrolling handscroll, cinnabar seal) · dunhuang-mural (Mogao cave wall: peeled plaster, mineral pigments in arched niches, verlet apsara ribbons)
Loud & graphic: neo-brutal-pop · klein-monolith · maison-noir · clay-toybox · art-deco-gilded (1929 Bund jazz lounge: emerald lacquer, gilt sunburst fan, strict symmetry)
Street & night: hk-neon-night (Mong Kok after rain: hanging neon-tube signs that power up once, wet-street reflection, rain; Traditional Chinese via bundled Noto Sans TC)
Technical: mainframe-terminal · blueprint-draft · cockpit-dense (calm)
Digital materials: liquid-glass-ios27 · darkroom-filmstrip (showpiece) · warm-editorial-calm (calm)

Light & sculpture: **abyssal-bloom** (深海冷光 · luminous filaments and a brightness slider) · **chrome-knot** (液态铬 · rotate a mirror-finished sculpture and switch metals)
Terrain & objects: **contour-trail** (等高线地形 · synchronized route and elevation profile) · **celadon-kiln** (宋瓷开片 · compare glazes under the same light)

Material studies: **loom-selvedge** (经纬织场 · interlaced yarn and a linked weave draft)

New in 5.6: **piying-shadow** (皮影灯戏 · jointed dyed-leather puppets you can work with the pointer behind a lamp-lit screen; distance from the screen changes sharpness and colour) · **stained-lead-light** (花窗铅条 · Voronoi glass in lead came; a time-of-day slider moves coloured pools across the floor) · **memphis-squiggle** (孟菲斯撞色 · geometric furniture on a tilted terrazzo platform that wobbles and recomposes) · **scrapbook-collage** (手帐拼贴 · a taped notebook spread with paper-lift drag and flippable polaroids) · **copperplate-engraving** (铜版雕刻 · a guilloche certificate whose vignette is pure procedural hatching, re-cut in burin order)

Forged through the Taste Forge (5.6): **liquid-silver-victorian** (汞银案卷 · a gaslit evidence board: tie waxed thread between clues and WebGL metaball quicksilver runs along true links, pools at the pins and breaks the wax-sealed verdict) · **frontier-industrial** (边境工业 · chamfered off-white machined panels and hazard yellow: rebuild a modular outpost line on a survey grid; throughput is computed by ratio, the bottleneck is striped and items re-space by belt speed ÷ throughput)

**You are not limited to this list.** Off-catalog styles go through the Taste Forge (`forge.mjs`; `deal.mjs --invent` prints the same worksheet). Invented worlds must be ≥3 axes away from every existing style, inherit craft (not layout) from their two nearest worlds, assemble from `assets/craft-kit/`, and pass the same Taste Gate.

## References

01 aesthetic principles · 02 big-tech layouts · 03 fluid transitions · 04 iOS 27 Liquid Glass · 05 workflow · 06 3D & data · 07 cinematic motion & materials · 08 cross-platform motion · 09 honest dashboards/SVG · 10 micro-interactions · 11 anti-convergence · 12 styles & motion lab · **13 responsive & overlap** · **14 showpiece playbook** · **15 originality (how not to copy)** · **16 offline fonts** · **17 choosing a style (confidence + candidate sketches)** · **18 tactile physics, card orbits, SDF glass & procedural foley** · **19 finish criteria, typography, interaction and materials** · **20 browser interaction proof** · **21 art-direction review** · **22 Taste Forge & Taste Gate** · **23 design judgment** · **24 motion feedback**

`assets/showpiece-reference.html` is the full showpiece (horizontal inertial film, WebGL glass orb, palette dialog) — read it when asked for maximum craft.
