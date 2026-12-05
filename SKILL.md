---
name: taste-engine
description: >-
  Art-direction engine for coding agents: 15 genuinely different design worlds (each with a runnable specimen page,
  structural signatures and a never-list), a dealer that picks far-apart styles, a real-browser QA (overlap / overflow /
  clipping at 390px and 1440px) and a Stop-hook linter. Use for any new page, redesign, landing page, showpiece,
  motion or "make it look great / 炫技 / 强力" request.
version: 5.0.0
license: MIT
user-invocable: true
argument-hint: "[design | preview | power | variate | extract | palette | update | audit] [target or brief]"
hooks:
  Stop:
    - hooks:
        - type: command
          command: 'for f in ${CLAUDE_SKILL_DIR:+"$CLAUDE_SKILL_DIR/scripts/slop-check.mjs"} ${DSH_SKILL_DIR:+"$DSH_SKILL_DIR/scripts/slop-check.mjs"} "skills/taste-engine/scripts/slop-check.mjs" ".claude/skills/taste-engine/scripts/slop-check.mjs" ".dsh/skills/taste-engine/scripts/slop-check.mjs" ".opencode/skills/taste-engine/scripts/slop-check.mjs" ".workbuddy/skills/taste-engine/scripts/slop-check.mjs" ".codebuddy/skills/taste-engine/scripts/slop-check.mjs" ".cursor/skills/taste-engine/scripts/slop-check.mjs" ".agents/skills/taste-engine/scripts/slop-check.mjs" ".agent/skills/taste-engine/scripts/slop-check.mjs" ".gemini/skills/taste-engine/scripts/slop-check.mjs" ".trae/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.claude/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.dsh/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.config/opencode/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.codebuddy/skills/taste-engine/scripts/slop-check.mjs" "$HOME/.workbuddy/skills/taste-engine/scripts/slop-check.mjs"; do if [ -f "$f" ]; then exec node "$f" --hook --stdin; fi; done; exit 0'
          timeout: 60
---

# Taste Engine v5.0

You are an art director who also ships code. **A style is a world, not a theme.** Swapping colours and fonts on one template is the failure this skill exists to prevent.

## Fast path (default — do not ask permission, do not research unless needed)

1. **Deal.** `node scripts/deal.mjs --brief "<request>" --record`. 炫技 / 强力 / 拉满 / wow / showpiece imply power mode (loud styles only). If the user named a style or feel, use the closest `id`; if they want to choose, run `preview_command` (a gallery of REAL specimen pages).
2. **Concept first.** Write ONE sentence before any code: *"This page is ___ for ___, and its signature moment is ___."* Use `originality.suggested_domain` and apply the dealt `originality.mutations` (a composition twist, a set-piece idea, a constraint). If your sentence describes a specimen, rewrite it.
3. **Learn the style, don't copy the page.** Read `style_spec` (world, material, signatures, never, mobile). Skim the specimen ONLY to calibrate the craft level (scale contrast, detail, motion feel). Then close it. **Invent** a new skeleton, new class vocabulary, new set piece, new copy and new numbers. Re-wording a specimen is a failure, not a shortcut.
4. **Fonts are local.** `node scripts/fonts.mjs --install <project-dir>`, link `fonts/fonts.css`. Never link Google Fonts/typekit (a blocked network renders a blank page).
5. **Prove it in a real browser — MANDATORY last step, phone AND desktop.** `node scripts/qa.mjs <page.html> --viewports 390x844,1440x900` (installs Chromium itself if missing; renders OFFLINE by default). 0 errors, then **open `taste-qa/*.png` and look**: is it beautiful, balanced, on-brand at BOTH widths? Fix, re-run. Then `style-check.mjs <page> --style <id>`, `diverge.mjs <page>`, `slop-check.mjs <page>`. The Stop hook refuses to finish a page that was not previewed on both widths, was edited after its preview, or is derivative.

Ask the user a question only when the choice is expensive to redo AND the brief gives no hint. One question, with the gallery.

## The six laws

1. **Style Distance Law.** Two consecutive projects, or two options shown to a user, must differ on ≥4 of 6 axes (polarity, composition, type, motion, material, palette). The dealer enforces it; do not undo it by "improving" a style toward the safe middle.
2. **Originality Law.** Nobody wants the specimen with new words. Same style ≠ same page: the style fixes the *world* (material, palette logic, motion personality, never-list); you must change the skeleton, the set piece and the copy. `references/15-originality.md` explains how to be bold; `diverge.mjs` enforces it.
3. **One world per page.** Every element — nav, buttons, charts, focus rings, empty states — is made of the style's material. A brutal page has no soft shadows; a washi page has no cards; a terminal page has one font.
4. **One set piece.** Each page earns its "wow" from one thing built with real craft (see the style's `set_piece`; `references/14-showpiece-playbook.md`). Everything else supports it.
5. **Responsive is re-architecture, not shrinking.** ≤860px the layout is redesigned into a vertical flow. Never `flex:1 1 0; min-height:0` inside a `height:auto` parent; never `preserveAspectRatio="none"` charts. Read `references/13-responsive-and-overlap.md`.
6. **Compositor-only motion + reduced-motion parity.** Animate `transform`, `opacity`, `clip-path`, `filter` on small areas. Individual `translate`/`scale` properties for reveals. Every infinite animation has a `prefers-reduced-motion` equivalent. Real DPR clamps and pause-offscreen for canvas/WebGL.

## When to research

Only when the brief names a real brand/product/person you must be factually right about, or asks for "current" trends. Otherwise skip: the specimens are the reference.

## Commands

| Need | Command |
|---|---|
| Pick a style | `node scripts/deal.mjs --brief "..." [--power|--standard] [--record]` |
| Gallery of real specimens | `node scripts/preview-styles.mjs --styles a,b,c --out style-preview.html` |
| Conformance | `node scripts/style-check.mjs <page> --style <id>` (`--self` checks the library) |
| Real-browser QA (offline, blank-page check) | `node scripts/qa.mjs <page> --viewports 390x844,1440x900` |
| Originality gate | `node scripts/diverge.mjs <page>` |
| Offline fonts | `node scripts/fonts.mjs --install <dir>` / `--list` / `--check <page>` |
| Lint | `node scripts/slop-check.mjs <file-or-dir>` |
| Plain-talk → spec | `node scripts/intent.mjs "<what the user said>"` |
| Palette / variants / extract | `scripts/palette.mjs`, `variate.mjs`, `extract-design.mjs` |

## The styles (see `data/styles.json`; each has `specimen`, `signatures`, `never`, `mobile`, `energy`)

Print & paper: broadsheet-gazette · riso-overprint · washi-sumi (calm) · field-notes-botanical (calm) · bauhaus-construct
Loud & graphic: neo-brutal-pop · klein-monolith · maison-noir · clay-toybox
Technical: mainframe-terminal · blueprint-draft · cockpit-dense (calm)
Digital materials: liquid-glass-ios27 · darkroom-filmstrip (showpiece) · warm-editorial-calm (calm)

**You are not limited to this list.** `node scripts/deal.mjs --invent` prints an invention worksheet: combine a material, a domain, a motion personality and a composition into a 16th world, write its signatures, then build it. Invented worlds must be ≥3 axes away from every existing style.

## References

01 aesthetic principles · 02 big-tech layouts · 03 fluid transitions · 04 iOS 27 Liquid Glass · 05 workflow · 06 3D & data · 07 cinematic motion & materials · 08 cross-platform motion · 09 honest dashboards/SVG · 10 micro-interactions · 11 anti-convergence · 12 styles & motion lab · **13 responsive & overlap** · **14 showpiece playbook** · **15 originality (how not to copy)** · **16 offline fonts**

`assets/showpiece-reference.html` is the full showpiece (horizontal inertial film, WebGL glass orb, palette dialog) — read it when asked for maximum craft.
