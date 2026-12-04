# Taste Engine — Design & Motion Rules (CodeBuddy / WorkBuddy)

When handling UI design, layout, styling, animation, or visual polish:
1. Read and follow `.codebuddy/skills/taste-engine/SKILL.md` (or `.workbuddy/skills/taste-engine/SKILL.md` / `skills/taste-engine/SKILL.md`).
2. Run `node <skill-root>/scripts/deal.mjs --brief "<request>" --record`, read the dealt specimen page, build a NEW page in that style's world (never recolour another style), then prove it: `scripts/qa.mjs` (390px+1440px), `scripts/style-check.mjs --style <id>`, `scripts/slop-check.mjs`. See SKILL.md.
3. Enforce Claude-grade restrained editorial taste, zero AI-slop purple gradients, strict single-language purity, clear multi-product IA separation, elastic spring expand/collapse recoil, skeleton blur-up reveal, and Apple iOS 27 Liquid Glass specs.
4. Mandatory **Finish Gate**: run `node <skill-root>/scripts/slop-check.mjs <target>` before finishing.
