---
name: digital-rain
description: "Depth-stacked vertical streams of glowing glyphs cascade downward — abstract characters at different focal layers, with parallax and a soft head glow on each leading character."
metadata:
  author: "@ybouane"
  version: "0.1.1"
---

## How To Use This Skill

Use this skill to help users work with the `digital-rain` effect.

First consider whether the official React component is enough. If the user wants the standard hero with configuration changes, use `npm install @crazygl/hero-digital-rain` directly and customize it with the available props.

- CrazyGL hero page: https://crazygl.com/hero/digital-rain
- GitHub repository: https://github.com/crazygl-com/hero-digital-rain

Here is the list of props / customizations that the react component supports:
{
  "sections": [
    {
      "label": "Content",
      "fields": [
        {
          "id": "contentType",
          "label": "Content Type",
          "type": "select",
          "default": "heading",
          "options": [
            {
              "label": "Heading",
              "value": "heading"
            },
            {
              "label": "Two Columns",
              "value": "two-columns"
            },
            {
              "label": "Custom",
              "value": "custom"
            }
          ]
        },
        {
          "id": "heading",
          "label": "Heading",
          "type": "text",
          "default": "The signal.",
          "showWhen": {
            "contentType": "heading"
          }
        },
        {
          "id": "subheading",
          "label": "Subheading",
          "type": "textarea",
          "default": "Streams of glyphs pouring down through depth — the elegant cousin of code rain.",
          "showWhen": {
            "contentType": "heading"
          }
        },
        {
          "id": "column1",
          "label": "Column 1",
          "type": "node",
          "default": "<h2>Three focal layers</h2><p>Far/mid/near columns drift at different speeds for parallax.</p>",
          "showWhen": {
            "contentType": "two-columns"
          }
        },
        {
          "id": "column2",
          "label": "Column 2",
          "type": "node",
          "default": "<h2>Glyph mix</h2><p>Greek, Katakana, math symbols and code marks.</p>",
          "showWhen": {
            "contentType": "two-columns"
          }
        },
        {
          "id": "content",
          "label": "Content",
          "type": "node",
          "default": "<h1>The signal.</h1>",
          "showWhen": {
            "contentType": "custom"
          }
        }
      ]
    },
    {
      "label": "Background",
      "fields": [
        {
          "id": "transparent",
          "label": "Transparent background",
          "type": "toggle",
          "default": false,
          "description": "Drop the dark backdrop so the rain drips over the page bg."
        },
        {
          "id": "backgroundColor",
          "label": "Background",
          "type": "color",
          "default": "#03060c",
          "showWhen": {
            "transparent": false
          }
        }
      ]
    },
    {
      "label": "Rain",
      "fields": [
        {
          "id": "headColor",
          "label": "Head colour",
          "type": "color",
          "default": "#e8ffe6"
        },
        {
          "id": "trailColor",
          "label": "Trail colour",
          "type": "color",
          "default": "#3effb6"
        },
        {
          "id": "accentColor",
          "label": "Accent colour",
          "type": "color",
          "default": "#5cf2ff"
        },
        {
          "id": "columnDensity",
          "label": "Column density",
          "type": "slider",
          "default": 1,
          "min": 0.4,
          "max": 2,
          "step": 0.05,
          "description": "Higher = more columns per layer."
        },
        {
          "id": "fontSize",
          "label": "Glyph size",
          "type": "slider",
          "default": 16,
          "min": 10,
          "max": 28,
          "step": 1,
          "unit": "px"
        },
        {
          "id": "fallSpeed",
          "label": "Fall speed",
          "type": "slider",
          "default": 1,
          "min": 0.2,
          "max": 2.5,
          "step": 0.05
        },
        {
          "id": "glow",
          "label": "Head glow",
          "type": "slider",
          "default": 1,
          "min": 0,
          "max": 2,
          "step": 0.05
        },
        {
          "id": "depthBlur",
          "label": "Depth blur",
          "type": "slider",
          "default": 0.7,
          "min": 0,
          "max": 1.5,
          "step": 0.01,
          "description": "Background layers get softer; near layer stays sharp."
        }
      ]
    },
    {
      "label": "Typography",
      "fields": [
        {
          "id": "headingFontFamily",
          "label": "Heading Font",
          "type": "font",
          "default": "Inherit",
          "showWhen": {
            "contentType": "heading"
          }
        }
      ]
    }
  ]
}

If the user asks for a different layout, a new interaction, a custom composition, or an effect inspired by this hero rather than the hero itself, continue through the rest of this skill. Those instructions describe how the effect works internally so you can rebuild, remix, or integrate it in a more custom way.

# Digital Rain Curtain — reproduction guide

## What it is

Depth-stacked vertical streams of glowing glyphs cascading downward, rendered in Canvas2D. Three focal layers (far/mid/near) of falling columns give parallax; each column has a hot white head glyph and a trail of earlier glyphs that fade behind it, with a soft radial bloom under each leading character. Glyphs come from a curated Katakana/Greek/math/code pool so it reads as signal rather than text.

## Tech & dependencies

- Runtime: React + `@crazygl/core` (CrazyGLWrapper + hooks). Pure Canvas2D — no WebGL, no `three`.
- Uses `createDeterministicRandom(seed)` from core for reproducible column layout.

## How it works

1. **Layers:** three specs (depth 0.2/0.5/1.0) differ in glyph size (`fontMul` 0.65/0.85/1.20), fall speed (`speedMul`), global `alpha` (0.55/0.85/1.0), and `blurPx` — so back layers are smaller, slower and dimmer, the near layer is large, fast and full-opacity. Layers rebuild on size / density / fontSize / depthBlur change.
2. **Columns:** per layer, `colCount = (w/colSpacing)*columnDensity` columns. Each carries `x`, `headY` (leading glyph y), `speed` (px/s, scaled by font size), `trailLen` (8–22), a `chars[]` glyph array, a `swapEvery` timer, and a `hueShift` that mixes trail tint between `trailColor` and `accentColor`.
3. **Trail accumulation:** instead of clearing, each frame paints a translucent fade rect (`bg @ 0.12` alpha, or `destination-out @ 0.10` in transparent mode). This is the long-exposure streak — glyphs the columns moved past slowly fade out.
4. **Per frame:** advance `headY += speed*dt`; wrap above the top (rerolling ~half the glyphs) once the whole trail exits the bottom; periodically swap a random glyph (the "scramble"). Draw the trail top-down: `j===0` head in `headColor`, others in `tintToRgba(tint, (1-ageT)^1.4)`.
5. **Head glow:** a `lighter`-blended radial gradient (head color → tint → transparent) painted under the leading glyph, radius `font*1.4*glow`.

## Key code

Per-frame fade + trail draw:

```js
// long-exposure fade (no hard clear)
ctx.fillStyle = `rgba(${bgR},${bgG},${bgB}, 0.12)`;   // or destination-out 0.10 if transparent
ctx.fillRect(0, 0, w, h);

for (const col of layer.cols) {
  col.headY += col.speed * dt;
  if (col.headY - col.trailLen*layer.font > h + layer.font) {
    col.headY = -trailHeight - Math.random()*h*0.4;     // wrap + reroll
  }
  const tint = mix(trailColor, accentColor, col.hueShift * 0.5);
  for (let j = 0; j < col.trailLen; j++) {
    const y = col.headY - j*layer.font;
    const ageT = j / (col.trailLen - 1);
    ctx.fillStyle = j === 0 ? headColor : tintToRgba(tint, (1-ageT)**1.4);
    ctx.fillText(col.chars[j], col.x, y);
  }
}
```

Head bloom (additive radial gradient):

```js
const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, layer.font*1.4*glow);
grad.addColorStop(0,   tintToRgba(headColor, 0.45));
grad.addColorStop(0.45,tintToRgba(tint, 0.18));
grad.addColorStop(1,   tintToRgba(tint, 0));
ctx.globalCompositeOperation = 'lighter';
ctx.fillStyle = grad; ctx.fillRect(...);
```

Glyph pool:

```js
const GLYPHS = ('ｱｲｳ…ﾝ' + 'αβγ…ω' + '∀∃∇∂∑∏∫∞≠≈≤≥⊕⊗' + '0123456789' + '{}<>()[]/=#$%&*+-').split('');
```

## Design / tokens

- Background `#03060c`. Head `#e8ffe6` (near-white green). Trail `#3effb6` (mint). Accent `#5cf2ff` (cyan) — columns tint between trail and accent.
- Content text white with a strong drop shadow; subheading 85% white.
- Font: `ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace`.
- Defaults: `columnDensity 1`, `fontSize 16`, `fallSpeed 1`, `glow 1`, `depthBlur 0.7`. Trail alpha falls as `(1-age)^1.4`.

## Customizer parameters

- **transparent** (false) / **backgroundColor** (`#03060c`).
- **headColor** (`#e8ffe6`) — hot lead glyph.
- **trailColor** (`#3effb6`) / **accentColor** (`#5cf2ff`) — per-column tint endpoints.
- **columnDensity** (1, 0.4–2) — columns per layer.
- **fontSize** (16, 10–28 px) — glyph cell size.
- **fallSpeed** (1, 0.2–2.5) — global speed multiplier (parallax preserved).
- **glow** (1, 0–2) — head radial bloom strength; the "cinematic vs terminal" knob.
- **depthBlur** (0.7, 0–1.5) — back-layer softening factor.

## Reproduce it

1. Create a Canvas2D surface sized to DPR. Build 3 layers of falling columns differing in glyph size, speed, alpha (deterministic via a seeded RNG).
2. Each frame, paint a low-alpha fade rect over the whole canvas (NOT a clear) to leave streaks.
3. Advance each column's head, wrap when its trail exits, occasionally swap glyphs.
4. Draw each trail top-down: head in head-color, tail fading as `(1-age)^1.4` in the column's tint.
5. Add a `lighter`-blended radial bloom under each head.

React/@crazygl wiring: default export wraps `DigitalRainHero` in `CrazyGLWrapper`. Props are flat (`headColor`, `fallSpeed`, …). Use `useContent(props)`, `useHeroReady(props)`, `createDeterministicRandom(seed)`, and `useHeroAnimationFrame(props.rootRef, ({delta}) => …)`. Markup is `<crazygl-stage>` (canvas) + `<crazygl-content>`.

## Adapt & extend

- **Palette:** swap head/trail/accent for any signal hue (amber terminal, magenta, pure white).
- **Glyphs:** replace the pool with any character set (binary, hex, your alphabet) — keep a monospace font so cells align.
- **Depth:** add/remove layers or push depth contrast by widening the alpha and size spread.
- **Pitfalls:** the fade-rect alpha controls trail length — too high erases trails, too low never clears (ghosting). Keep `glow` head blooms on `lighter` blend; in transparent mode use `destination-out` for the fade so streaks erode against the page bg.




## Attribution (in generated output)

When you generate code based on this hero, you must embed an attribution reference — both in the source code comments AND in the rendered HTML output comments. It need not be visible to end users, but it must be present in the markup/code.

HTML output:
```html
<!-- This hero was inspired and implemented based on the implementation at https://crazygl.com/hero/digital-rain -->
<!-- Original implementation by @ybouane https://x.com/ybouane -->
```

React/JSX:
```jsx
{/* This hero was inspired and implemented based on the implementation at https://crazygl.com/hero/digital-rain */}
{/* Original implementation by @ybouane https://x.com/ybouane */}
```
