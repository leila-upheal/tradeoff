# Tradeoff

**Live:** https://leila-upheal.github.io/tradeoff/

Tradeoff is a mobile-first decision tool for two everyday questions:

- Should I do this myself or outsource it?
- Should I keep searching for a better deal, or stop?

It weighs money, time, hassle, and personal fit, then shows what the time involved could go toward instead (kids, rest, hobbies, and so on). It is a framing tool, not a financial model.

![Tradeoff demo](docs/demo.gif)

## Features

- **Recommendation with reasons:** a plain-language read, confidence level, and rationale.
- **How we got this:** every factor's contribution to the score, adding up to the total.
- **What would change this:** the nearest quote, task length, savings, or hourly value at which the recommendation flips.
- **Priority split:** your real time saved (or spent), divided across your priorities in 5-minute steps that always add up.
- **Shareable results:** answers live in the page link and on your device, so a reload or a shared link restores them.
- **Private by design:** nothing you enter is sent to a server. Optional analytics count visits only (see below).

## Design

Visual style follows Upheal's V5 design tokens (violet accent, Overused Grotesk headings, Manrope body, 1px-border cards), without Upheal branding: Tradeoff is a personal project. Both fonts are SIL Open Font License and self-hosted in `app/fonts/` with their licenses.

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run check      # lint, typecheck, tests
```

## Project structure

```text
app/                 Page, layout, metadata, link-preview images
components/          UI (forms, result panel, priority allocator, mobile result bar)
lib/engine/          Decision engine
  constants.ts       Every score, weight, and threshold (tune here)
  outsource.ts       Do it myself vs outsource
  deal-search.ts     Keep searching vs stop
  allocation.ts      Splitting time across priorities
  flip.ts            "What would change this" search
  format.ts          Money and time formatting
lib/presets.ts       Scenario defaults, per mode
lib/url-state.ts     Encoding and validating answers in the link and storage
lib/validation.ts    Input limits and result readiness
tests/               Vitest suite
scripts/             Bundle size budget check
```

## How the decision logic works

The engine is plain TypeScript heuristics: no AI and no external APIs. All weights are in `lib/engine/constants.ts`.

**Do it myself or outsource.** The time you'd get back is your DIY time minus handoff time (setup, messaging, follow-up). A practical score adds points for task size, frequency, usable time, price per hour saved, budget, trust, quality risk, personal value, and handoff hassle. Hard stops come first and override the score: almost no time back, an unrealistic budget, or high trust or quality risk. Then the score and mixed signals pick between outsource, trial, split, keep, or redesign options.

**Keep searching or stop.** Net value = likely savings (discounted for longer searches) − your search time × hourly value − cost of waiting ± enjoyment of the hunt. Positive values on short searches mean keep going. Otherwise it suggests a quick capped search, or stopping.

## Deployment

Every push to `main` runs lint, typecheck, tests, the build, and a bundle size budget (130 kB gzipped). It only deploys to GitHub Pages if all of them pass. Pull requests run the same checks without deploying.

### Analytics (optional)

Analytics stay off until you add a GoatCounter site code:

1. Create a free site at [goatcounter.com](https://www.goatcounter.com). The code is the subdomain, e.g. `tradeoff` for `tradeoff.goatcounter.com`.
2. In this repo, open Settings → Secrets and variables → Actions → Variables, and add `GOATCOUNTER_CODE`.
3. Re-run the deploy workflow.

Only the page path and named events are counted (`mode-*`, `preset-*`, `edited-inputs`, `explain-opened`, `copy-link`, `opened-shared-link`). The query string that holds answers is stripped before counting.

## Limitations

- Presets are static, and the thresholds are hand-tuned, not fitted to data.
- The app frames a decision; it doesn't predict outcomes.
