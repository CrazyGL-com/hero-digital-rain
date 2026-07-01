import { jsx as _jsx, Fragment as _Fragment, jsxs as _jsxs } from "react/jsx-runtime";
import * as React from 'react';
import CrazyGLWrapper, { useContent, useHeroAnimationFrame, createDeterministicRandom, useHeroReady } from '@crazygl/core';
import metadata from './metadata.json';
import './style.css';
/* ─────────────────────────────────────────────────────────────────────────
   Digital Rain Curtain — depth-stacked streams of glowing glyphs.

   Approach
     Three "focal layers" of falling glyph columns. Each layer has:
       - its own column density and glyph size
       - a parallax fall-speed (far layer slow, near layer fast)
       - a render alpha and CSS filter blur amount, so the back layers
         softly blur out and the front layer stays crisp
     Each column carries a head index (the topmost glyph that's lit
     hottest) and a trail of N earlier glyphs that fade with distance
     from the head. Glyphs are picked from a curated set (Katakana,
     Greek, math + code symbols) so the result looks like signal rather
     than English text.

     Trails are produced by overlaying a translucent fade rectangle
     each frame (instead of a hard clear) — the cheapest correct
     long-exposure approximation. Only the leading glyph is brightened
     with an extra radial bloom layer so it looks like the head of the
     stream is hotter, which is where most cinematic-rain looks live.
   ───────────────────────────────────────────────────────────────────────── */
// Glyph pool — Katakana + Greek + math + code marks. Curated to avoid
// glyphs that need exotic font files.
const GLYPHS = ('ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜｦﾝ' +
    'αβγδεζηθλμπρσφψω' +
    '∀∃∇∂∑∏∫∞≠≈≤≥⊕⊗' +
    '0123456789' +
    '{}<>()[]/=#$%&*+-').split('');
function DigitalRainHero(props) {
    const { size, seed, reducedMotion, backgroundColor = '#03060c', headColor = '#e8ffe6', trailColor = '#3effb6', accentColor = '#5cf2ff', columnDensity = 1, fontSize = 16, fallSpeed = 1, glow = 1, depthBlur = 0.7, transparent = false, } = props;
    const content = useContent(props);
    useHeroReady(props);
    const canvasRef = React.useRef(null);
    const layersRef = React.useRef([]);
    const initRef = React.useRef(true);
    // Layer config is a function of canvas size — rebuild whenever the
    // size changes meaningfully or the user adjusts density / size.
    const buildLayers = React.useCallback((w, h) => {
        const rng = createDeterministicRandom(seed);
        const layers = [];
        // Far layer: small glyphs, slow, blurred
        // Mid layer: medium glyphs, normal speed
        // Near layer: large glyphs, fast, sharp
        const layerSpecs = [
            { depth: 0.2, fontMul: 0.65, speedMul: 0.5, alpha: 0.55, blurMul: 1.3 },
            { depth: 0.5, fontMul: 0.85, speedMul: 0.85, alpha: 0.85, blurMul: 0.4 },
            { depth: 1.0, fontMul: 1.20, speedMul: 1.30, alpha: 1.00, blurMul: 0.0 },
        ];
        for (const spec of layerSpecs) {
            const font = Math.max(8, Math.floor(fontSize * spec.fontMul));
            const colSpacing = font * 1.3;
            const colCount = Math.max(4, Math.floor((w / colSpacing) * columnDensity));
            const cols = [];
            for (let i = 0; i < colCount; i++) {
                const x = (i + 0.5) * (w / colCount) + rng.range(-3, 3);
                const trailLen = Math.floor(rng.range(8, 22));
                const chars = [];
                for (let j = 0; j < trailLen; j++) {
                    chars.push(GLYPHS[Math.floor(Math.random() * GLYPHS.length)]);
                }
                cols.push({
                    x,
                    headY: rng.range(-h * 0.6, h * 0.4),
                    speed: font * (4 + spec.speedMul * 6 * rng.range(0.85, 1.2)),
                    trailLen,
                    swapEvery: rng.range(0.05, 0.18),
                    swapAcc: 0,
                    chars,
                    hueShift: rng.range(0, 1),
                });
            }
            layers.push({
                depth: spec.depth,
                cols,
                font,
                alpha: spec.alpha,
                blurPx: spec.blurMul * font * 0.30 * depthBlur,
            });
        }
        layersRef.current = layers;
        initRef.current = false;
    }, [seed, columnDensity, fontSize, depthBlur]);
    // Rebuild whenever size or controls relevant to layout change.
    React.useEffect(() => {
        if (size.width > 0 && size.height > 0) {
            buildLayers(size.width, size.height);
        }
    }, [buildLayers, size.width, size.height]);
    const eff = reducedMotion ? 0 : fallSpeed;
    useHeroAnimationFrame(props.rootRef, ({ delta }) => {
        const canvas = canvasRef.current;
        if (!canvas)
            return;
        // alpha:true unconditionally — getContext only honours the
        // options on first call, so passing a dynamic value here was a
        // no-op once the canvas had been created. With alpha:true the
        // canvas always SUPPORTS transparency; whether it actually
        // shows through depends on whether we paint an opaque bg this
        // frame or use destination-out fades.
        const ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx)
            return;
        const w = size.width, h = size.height;
        if (!w || !h)
            return;
        const dpr = Math.min(size.dpr, 2);
        const cw = Math.floor(w * dpr);
        const ch = Math.floor(h * dpr);
        if (canvas.width !== cw)
            canvas.width = cw;
        if (canvas.height !== ch)
            canvas.height = ch;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        // Long-exposure trail effect — the small fade exposes glyphs that
        // the columns have moved past, so the rain leaves visible streaks
        // rather than discrete characters. transparent mode uses
        // destination-out so trails fade against the page bg.
        if (transparent) {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.fillStyle = `rgba(0, 0, 0, 0.10)`;
            ctx.fillRect(0, 0, w, h);
            ctx.globalCompositeOperation = 'source-over';
        }
        else {
            const [bgR, bgG, bgB] = parseHexRGB(backgroundColor);
            ctx.fillStyle = `rgba(${bgR}, ${bgG}, ${bgB}, 0.12)`;
            ctx.fillRect(0, 0, w, h);
        }
        const dt = Math.min(delta, 0.05) * eff;
        const layers = layersRef.current;
        for (const layer of layers) {
            ctx.save();
            ctx.globalAlpha = layer.alpha;
            ctx.font = `${layer.font}px ui-monospace, "JetBrains Mono", "SF Mono", Menlo, monospace`;
            ctx.textBaseline = 'top';
            for (const col of layer.cols) {
                // Advance head
                col.headY += col.speed * dt;
                // Wrap when the entire trail has exited the bottom.
                const trailHeight = col.trailLen * layer.font;
                if (col.headY - trailHeight > h + layer.font) {
                    col.headY = -trailHeight - Math.random() * h * 0.4;
                    // Reroll some glyphs so each cycle feels fresh.
                    for (let j = 0; j < col.chars.length; j++) {
                        if (Math.random() < 0.5) {
                            col.chars[j] = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
                        }
                    }
                }
                // Glyph swap — periodically replace a random glyph in
                // the trail so the rain "scrambles" as it falls.
                col.swapAcc += dt;
                while (col.swapAcc > col.swapEvery) {
                    col.swapAcc -= col.swapEvery;
                    const idx = Math.floor(Math.random() * col.chars.length);
                    col.chars[idx] = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
                }
                // Pick a per-column tint (mix between trailColor and accentColor).
                const tint = mix(trailColor, accentColor, col.hueShift * 0.5);
                // Draw the trail (bottom-up, ageing from head to tail).
                for (let j = 0; j < col.trailLen; j++) {
                    const y = col.headY - j * layer.font;
                    if (y < -layer.font || y > h + layer.font)
                        continue;
                    const ageT = j / Math.max(col.trailLen - 1, 1);
                    // Fade from white head -> trail tint -> transparent.
                    if (j === 0) {
                        ctx.fillStyle = headColor;
                    }
                    else {
                        const alpha = (1 - ageT) ** 1.4;
                        ctx.fillStyle = tintToRgba(tint, alpha);
                    }
                    ctx.fillText(col.chars[j] ?? '·', col.x, y);
                }
                // Head glow — a soft radial bloom under the leading glyph.
                if (col.headY > -layer.font && col.headY < h + layer.font && glow > 0) {
                    const radius = layer.font * 1.4 * glow;
                    const grad = ctx.createRadialGradient(col.x + layer.font * 0.4, col.headY + layer.font * 0.5, 0, col.x + layer.font * 0.4, col.headY + layer.font * 0.5, radius);
                    grad.addColorStop(0, tintToRgba(headColor, 0.45));
                    grad.addColorStop(0.45, tintToRgba(tint, 0.18));
                    grad.addColorStop(1, tintToRgba(tint, 0));
                    const prevComp = ctx.globalCompositeOperation;
                    ctx.globalCompositeOperation = 'lighter';
                    ctx.fillStyle = grad;
                    ctx.fillRect(col.x - radius, col.headY - radius * 0.3, radius * 2, radius * 1.6);
                    ctx.globalCompositeOperation = prevComp;
                }
            }
            ctx.restore();
        }
    });
    return (_jsxs(_Fragment, { children: [_jsx("crazygl-stage", { style: { background: transparent ? 'transparent' : backgroundColor }, children: _jsx("canvas", { ref: canvasRef, className: "crazygl-digital-rain-canvas", "aria-hidden": "true" }) }), _jsx("crazygl-content", { children: content.node })] }));
}
function parseHexRGB(hex) {
    const h = hex.replace('#', '');
    const f = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = parseInt(f, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
    const [ar, ag, ab] = parseHexRGB(a);
    const [br, bg, bb] = parseHexRGB(b);
    return `rgb(${Math.round(ar + (br - ar) * t)},${Math.round(ag + (bg - ag) * t)},${Math.round(ab + (bb - ab) * t)})`;
}
function tintToRgba(tint, alpha) {
    if (tint.startsWith('#')) {
        const [r, g, b] = parseHexRGB(tint);
        return `rgba(${r},${g},${b},${alpha})`;
    }
    if (tint.startsWith('rgb(')) {
        return tint.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
    }
    return tint;
}
export default function DigitalRain(props) {
    return _jsx(CrazyGLWrapper, { hero: DigitalRainHero, metadata: metadata, ...props });
}
export { metadata };
