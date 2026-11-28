# Redesign: foundations

**Slice**: 006-redesign-foundations | **Tier**: direct | **Depends on**: none
**Source**: canvas board "Foundations" (export to `docs/design-reference/Foundations.png`)

## Goal

Put the redesign's tokens, type, motion and two utilities in one place so every later slice reads
from them. Nothing visual changes on any page in this slice except button label size.

## Tokens (provisional, from the Foundations board)

| Token | Value |
|---|---|
| background / surface / field / border | `#0B0B0F` / `#131319` / `#0F0F14` / `#23232C` |
| text / secondary / muted | `#F4F4F6` / `#B4B4BE` / `#8B8B96` |
| brand red / hover | `#FB3D46` / `#FC646B` (theme-independent, solid) |
| AI blue / AI blue text | `#3E82FF` / `#8DB5FF` |
| success | `#2DD4A4` |
| match scale | excellent `#2DD4A4`, strong `#7DD87F`, good `#C6E36B`, potential `#F5B544`, weak `#F08A4B`, not suitable `#9A9AA6` |
| type | display Space Grotesk 600, body Inter, data JetBrains Mono, accent Instrument Serif italic (one per hero) |
| motion | 200 ms ease-in-out on every hover and state change; hover changes colour only |
| glass | blur 18 px, fill `rgba(26,26,34,0.72)`, border `rgba(255,255,255,0.09)`, solid fallback without backdrop-filter |
| scope backdrop | 28 px dot grid at 6% white, concentric rings at 5 to 7% white |

## Decisions made (the run settles these itself; each is one edit in `app.css`)

- Fonts are self-hosted. Until the files exist (T007) the stacks fall back to Inter and system mono.
- Q4 glass values are the ones above. Q5 spacing is taken from the boards: salary range gap 8 px
  around a spaced dash, input padding 16 px each side, tag gap 6 px, body padding 50 px desktop and
  32 px below `sm`.
- Q3 is moot: the platform is dark only; no light theme is added.
- White text on `#FB3D46` is about 3.7:1. Labels on the 56 px button become 19 px / 600, which counts
  as large text. Smaller buttons need a decision (T008).

## Acceptance

- AC-1 `npm run build`, `npm run types`, `npx eslint .` and the design lint are unchanged or better.
- AC-2 No page renders differently except the 56 px button label.
- AC-3 Every token above is a CSS variable; no component hardcodes one of these hex values.
