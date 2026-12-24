# Finish a design in its own visual language

Read the chosen style's `style_spec.finish` from `deal.mjs --style <id>`. Use the composition note before layout, the material note during implementation and the proof action on the rendered result. Each is specific to the style. Preserve the brief, existing product conventions and the real content.

## Composition

- Put the subject, the most important fact and the first action in an intentional reading order. Remove a label when the underlying control already says it. Use one focal event, leaving adjacent content quiet.
- Mark two strong alignment edges. At 25% scale, find the headline and the focal object without reading copy. Inspect at 100% for clipped descenders, weak secondary text, stray lines and awkward Chinese punctuation.
- Try the longest actual title and the smallest available width. Keep names, unit pairs and compact dates together. For Chinese, start from a natural phrase break, `line-break:strict` and a comfortable line height. Use `text-wrap:balance` for short headings and `pretty` for prose where supported. Avoid forcing the same break at every width.
- A mobile layout has its own order. Keep the action near the control it affects. Preserve touch scrolling around drag targets. Check the first screen, each transition between sections and the last item.

## Material and controls

- Choose one light direction and an actual surface. Compare the highlight, contact shadow and texture at rest and after interaction. Limit raw pixel work to the changing object. Cache expensive static geometry.
- Use `ink` and `muted` on `bg`, and `surfaceInk` when supplied on `surface`. The catalog check requires 4.5:1 for all three pairs. The accent is a decorative or state token. Check actual foregrounds again on images, glass, gradients and disabled or selected states.
- Check one primary action by keyboard and touch. Test repeated input, release outside the target, focus visibility, recovery and a reduced-motion state. Use native controls and visible labels. Aim for 44 CSS pixels on touch controls. Provide a quiet fallback for transparency and motion.
- Test real empty, loading, failure and populated states where applicable. Show synthetic data as illustrative. Never manufacture actions, testimonials, prices or metrics for a real product.

## New material studies

- **abyssal-bloom** / 深海冷光. Use successive translucent curves on a dark field. Let fine filaments die away before the text. Test brightness endpoints and freeze the drift with reduced motion. Good for exhibits and natural phenomena.
- **chrome-knot** / 液态铬. Give a reflective form volume with depth and normals. Rotate the geometry under fixed lights. Test the rear view and alternate materials, then verify a keyboard path to the same poses.
- **contour-trail** / 等高线地形. Derive the relief, intervals and profile from one elevation function or dataset. Drive both markers from accumulated distance. Check the first, middle and last positions, including their units. Label simulations.
- **celadon-kiln** / 宋瓷开片. Interpolate a continuous profile and project fine fracture patterns along the surface. Cache the geometry while changing glaze. Preserve silhouette, origin, shadow and light across all samples.

- **piying-shadow** / 皮影灯戏. Build figures from separate translucent leather pieces riveted at the joints; punch patterns let lamp light through. Distance from the screen is the material control: near is sharp and coloured, far is soft, grey and magnified. Freeze the lamp flicker with reduced motion.
- **stained-lead-light** / 花窗铅条. Cut glass with Voronoi cells clipped to convex lancets, then lead every edge with a dark came and a dull highlight; add saddle bars. The coloured pool is the same glass image blurred and projected by the sun angle, never a separate gradient.
- **memphis-squiggle** / 孟菲斯撞色. Objects stand on a tilted platform and never touch each other, the title or the card; placement is seeded and checked. Wobble is a spring on rotation and squash only, and settles to rest.
- **scrapbook-collage** / 手帐拼贴. Every paper item has its own edge (torn, perforated, tape teeth) and a shadow that deepens only when lifted. Use px padding inside items, not percentages, so items do not inflate with the page.
- **liquid-silver-victorian** / 汞银案卷. Quicksilver is a metaball field with a mirror normal that reflects one gas lamp (hard white highlight, Fresnel rim, dark horizon band); beads merge on contact and run only along threads that join related clues. Cache the baize, fog and lamp falloff per size; render the field only while a bead travels or a pool settles. Reduced motion fills the pools at once.
- **frontier-industrial** / 边境工业. Every panel is a CNC chamfer (clip-path) in matte off-white with a 1px seam and bevel highlight; hazard yellow-black marks only the current bottleneck. Compute every rate from module ratings and belt grade; item spacing = belt speed ÷ throughput. Provide a pause control; reduced motion keeps items still while numbers update.
- **copperplate-engraving** / 铜版雕刻. All tone comes from line width at constant spacing; collect strokes per angle family and replay them in burin order for the reveal. Guilloche is one hairline, phase-shifted, regenerated at the real size.

## Release checks

Use `node scripts/deal.mjs --check` to verify the data and token pairs. Use `node scripts/style-check.mjs --self` to verify positive matches, cross-style separation and six-axis distance. Source pattern matches are evidence to inspect. A visually unrelated page can still match a pattern.

Use `node scripts/qa.mjs page.html` for 360×800, 390×844, 768×1024 and 1440×900. Set `TASTE_CHROMIUM` to a locally installed browser executable when needed. Use a recent Playwright with locator ariaSnapshot. Local pages run offline by default. Check the screenshots, address errors and investigate warnings. The probe for missing accessible names, layout metrics and CSS animations covers a subset of accessibility. Run the [declared interaction proof](20-interaction-proof.md) where applicable and report any unverified behavior. For visual judgment beyond the machine checks, use [art-direction review](21-art-direction-review.md). Then pass the Taste Gate: `node scripts/critique.mjs page.html` plus the written review (see [22 · Taste Forge](22-taste-forge.md)). After a fix, run QA and critique again on the edited page.

## Material and control checks in 5.7

- Spectral caustic. Compare the narrow and wide envelopes at both slider endpoints. Overlap should add light while keeping individual paths legible. Interrupt one winding change with another, then check the last selected mode.
- Pleat theatre. Unfold completely and inspect the registration of printed rings across adjacent faces. Close halfway, check alternating valley shadows, then reverse without jumping.
- Liquid glass. Tap three times quickly. The moving selection should stop on the last choice. Cancel a loupe drag and check its original position.
- Chrome knot. Approach 0 degrees from either side and step once. No full extra turn. A material change cannot reset orientation.
- Celadon. Change glaze before the previous transition finishes. The bottle silhouette and cracks stay fixed.
- Contour trail. Drag on the elevation profile, cancel by scrolling and confirm the old distance returns. Use Home and End to check both paths.
- Abyssal bloom. Check the slider fill, value and intensity together with keyboard input. Drift must stop with reduced motion.
