---
name: Lightfall backdrop
description: Reuse manavportfolio.in's Lightfall WebGL2 shader backdrop (falling red light streaks with bloom, twinkle and a dark wine glow) as a full-page animated background. Use when a project wants the portfolio's exact background, its config knobs (colors, speed, density, bloom, glow, opacity), or the vanilla engine extracted from the portfolio's js/common-ui.js.
---

# Lightfall backdrop

Lightfall is the animated background of `manavportfolio.in`: red fibre-optic
streaks falling through a dark wine field, with bloom, twinkle and an optional
intro fade. This skill carries the vanilla WebGL2 engine exactly as it runs on
the portfolio, plus the mount CSS and the portfolio's default config.

## Files

- `references/lightfall.js` — the engine (same code as
  `js/common-ui.js` lines 72–792 in the portfolio source). Exposes
  `window.initLightfall(target, options)` and `window.Lightfall.init`. Returns a
  controller with `destroy()`, `wake()` and `setOptions()`, or `null` when WebGL2
  is missing or the viewport is below 992px (the CSS fallback handles mobile).
- `references/lightfall.css` — the mount container, canvas and mobile rules.

## Mount

```html
<div id="cs-lightfall-bg" class="cs-lightfall-container" aria-hidden="true">
  <canvas class="lightfall-canvas" aria-hidden="true"></canvas>
</div>
```

Load `references/lightfall.js`, then initialize:

```js
window.initLightfall('#cs-lightfall-bg', {
  colors: ['#ff5757', '#ff7070', '#ff3344', '#ff8a8a', '#e04848'],
  backgroundColor: '#200608',
  speed: 0.05,
  streakCount: 2,
  streakWidth: 0.45,
  twinkle: 0.25,
  backgroundGlow: 0.08,
  headGlow: 0.6,
  bloom: 0.22,
  mouseInteraction: false,
  holdToWarp: false,
  intro: true,
  streakLength: 1.0,
  density: 0.38,
  glow: 0.75,
  depth: 0.5,
  zoom: 3.0,
  fade: 0.1,
  opacity: 0.72,
  lightMode: false
});
```

That config is the portfolio's `DEFAULT_LIGHTFALL_CONFIG`. Keep the container
`position: fixed; inset: 0; z-index: -1; pointer-events: none` and let page
content sit above it.

## Config knobs

| Option | What it does |
|---|---|
| `colors` | Up to 8 streak colors, sampled per streak |
| `backgroundColor` | Base field color behind the streaks |
| `speed` | Fall speed multiplier |
| `streakCount` / `streakWidth` / `streakLength` | Streak geometry |
| `density` | How many streaks spawn |
| `twinkle` / `glow` / `headGlow` / `bloom` | Light and post-processing intensity |
| `backgroundGlow` | Halo behind the whole field |
| `depth` / `zoom` / `fade` | Camera and depth falloff |
| `opacity` | Master canvas opacity |
| `mouseInteraction` / `holdToWarp` | Pointer steering and press-to-warp |
| `intro` | Plays the 2.6s intro fade |
| `lightMode` | Flips the shader for light backgrounds |

## Notes

- Respect `prefers-reduced-motion`: the engine halves motion when it is set,
  and `intro` should be disabled if you want an instant background.
- Skip WebGL below 992px, as the portfolio does, and show the CSS gradient.
- `setOptions(next)` re-tunes a live instance; `destroy()` releases the GL
  context when the mount is removed.
