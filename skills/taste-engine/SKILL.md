---
name: taste-engine
description: >-
  Art-direction engine for coding agents: 7 genuinely different design worlds (each with a runnable specimen page,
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

1. **Deal.** `node scripts/deal.mjs --brief "<request>" --record`. Words like 炫技 / 强力 / 拉满 / wow / showpiece imply power mode automatically (loud styles only). If the user named a style or a feel, use the closest `id`; if they want to choose, run the `preview_command` (a gallery of REAL specimen pages) and let them pick.
2. **Read the specimen.** Open `style_spec.specimen` (≈150 lines). It is the bar for craft: composition, type scale, motion personality, mobile block, reduced-motion block. Read `style_spec.never` too.
3. **Build a NEW page in that world.** New domain, new copy, new layout decisions. Borrow the *rules* of the specimen (its signatures), never its content or its exact DOM.
4. **Prove it in a real browser.** `node scripts/qa.mjs <page.html> --viewports 390x844,1440x900` → 0 errors. Then `node scripts/style-check.mjs <page.html> --style <id>` → conformant. Then `node scripts/slop-check.mjs <page>` → no FLOOR errors. Look at the screenshots yourself.

Ask the user a question only when the choice is expensive to redo AND the brief gives no hint. One question, with the gallery.

## The five laws

1. **Style Distance Law.** Two consecutive projects, or two options shown to a user, must differ on ≥4 of 6 axes (polarity, composition, type, motion, material, palette). The dealer enforces it; do not undo it by "improving" a style toward the safe middle.
2. **One world per page.** Every element — nav, buttons, charts, focus rings, empty states — is made of the style's material. A brutal page has no soft shadows; a washi page has no cards; a terminal page has one font.
3. **One set piece.** Each page earns its "wow" from one thing built with real craft (see the style's `set_piece`; `references/14-showpiece-playbook.md`). Everything else supports it.
4. **Responsive is re-architecture, not shrinking.** ≤860px the layout is redesigned into a vertical flow. Never `flex:1 1 0; min-height:0` inside a `height:auto` parent; never `preserveAspectRatio="none"` charts. Read `references/13-responsive-and-overlap.md`.
5. **Compositor-only motion + reduced-motion parity.** Animate `transform`, `opacity`, `clip-path`, `filter` on small areas. Individual `translate`/`scale` properties for reveals. Every infinite animation has a `prefers-reduced-motion` equivalent. Real DPR clamps and pause-offscreen for canvas/WebGL.

## When to research

Only when the brief names a real brand/product/person you must be factually right about, or asks for "current" trends. Otherwise skip: the specimens are the reference.

## Commands

| Need | Command |
|---|---|
| Pick a style | `node scripts/deal.mjs --brief "..." [--power|--standard] [--record]` |
| Gallery of real specimens | `node scripts/preview-styles.mjs --styles a,b,c --out style-preview.html` |
| Conformance | `node scripts/style-check.mjs <page> --style <id>` (`--self` checks the library) |
| Real-browser QA | `node scripts/qa.mjs <page> --viewports 390x844,1440x900` |
| Lint | `node scripts/slop-check.mjs <file-or-dir>` |
| Plain-talk → spec | `node scripts/intent.mjs "<what the user said>"` |
| Palette / variants / extract | `scripts/palette.mjs`, `variate.mjs`, `extract-design.mjs` |

## The styles (see `data/styles.json`; each has `specimen`, `signatures`, `never`, `mobile`)

broadsheet-gazette · neo-brutal-pop · mainframe-terminal · riso-overprint · washi-sumi (calm) · darkroom-filmstrip (showpiece) · warm-editorial-calm (calm)

To add a style: write the specimen first (a real page that makes someone say "wow"), then add its record with ≥3 signatures that are visible in the CSS/DOM, run `style-check.mjs --self`. If it is within 3 axes of an existing one, it is a recolour — don't add it.

## References

01 aesthetic principles · 02 big-tech layouts · 03 fluid transitions · 04 iOS 27 Liquid Glass · 05 workflow · 06 3D & data · 07 cinematic motion & materials · 08 cross-platform motion · 09 honest dashboards/SVG · 10 micro-interactions · 11 anti-convergence · 12 styles & motion lab · **13 responsive & overlap** · **14 showpiece playbook**

`assets/showpiece-reference.html` is the full showpiece (horizontal inertial film, WebGL glass orb, palette dialog) — read it when asked for maximum craft.
