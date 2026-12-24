import { C } from "./palette";
import { mulberry32 } from "@/lib/svg";

/**
 * Procedural textures + illustrated props.
 * Everything is generated at runtime — no binary assets, everything
 * stays editable, and nothing heavy ships in the bundle.
 */

// ---------------------------------------------------------------------------
// Canvas textures
// ---------------------------------------------------------------------------

export function drawNightSky(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed = 7,
  withMoon = true
) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#03050c");
  g.addColorStop(0.45, "#0a1424");
  g.addColorStop(0.8, "#142238");
  g.addColorStop(1, "#1d2f4a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const rnd = mulberry32(seed);
  // stars
  for (let i = 0; i < 170; i++) {
    const x = rnd() * w;
    const y = rnd() * h * 0.72;
    const r = 0.4 + rnd() * 1.1;
    const a = 0.25 + rnd() * 0.75;
    ctx.fillStyle = `rgba(226,232,244,${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    if (rnd() < 0.06) {
      ctx.strokeStyle = `rgba(226,232,244,${a * 0.5})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x - r * 4, y);
      ctx.lineTo(x + r * 4, y);
      ctx.moveTo(x, y - r * 4);
      ctx.lineTo(x, y + r * 4);
      ctx.stroke();
    }
  }
  // faint cloud bands
  for (let i = 0; i < 5; i++) {
    const y = h * (0.18 + rnd() * 0.4);
    const cg = ctx.createLinearGradient(0, y - 24, 0, y + 24);
    cg.addColorStop(0, "rgba(30,44,68,0)");
    cg.addColorStop(0.5, `rgba(30,44,68,${0.18 + rnd() * 0.14})`);
    cg.addColorStop(1, "rgba(30,44,68,0)");
    ctx.fillStyle = cg;
    ctx.fillRect(0, y - 24, w, 48);
  }
  // moon
  if (withMoon) {
    const mx = w * 0.72;
    const my = h * 0.3;
    const mr = Math.max(w, h) * 0.055;
    const halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 5);
    halo.addColorStop(0, "rgba(214,224,240,0.32)");
    halo.addColorStop(1, "rgba(214,224,240,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(mx - mr * 5, my - mr * 5, mr * 10, mr * 10);
    ctx.fillStyle = "#e4e1cf";
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(160,160,150,0.22)";
    ctx.beginPath();
    ctx.arc(mx - mr * 0.3, my - mr * 0.15, mr * 0.22, 0, Math.PI * 2);
    ctx.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.16, 0, Math.PI * 2);
    ctx.arc(mx + mr * 0.05, my - mr * 0.4, mr * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawWallpaper(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  base = "#101720"
) {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  // subtle mottling
  const rnd = mulberry32(21);
  for (let i = 0; i < 420; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = 6 + rnd() * 26;
    const a = 0.015 + rnd() * 0.03;
    ctx.fillStyle = rnd() < 0.5 ? `rgba(0,0,0,${a})` : `rgba(150,170,200,${a * 0.5})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // damask lattice
  const step = 64;
  ctx.strokeStyle = "rgba(201,164,92,0.05)";
  ctx.lineWidth = 1;
  for (let x = -w; x < w * 2; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + w, w);
    ctx.moveTo(x, 0);
    ctx.lineTo(x - w, w);
    ctx.stroke();
  }
  const motif = (x: number, y: number, s: number, a: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = `rgba(201,164,92,${a})`;
    ctx.lineWidth = 1.4;
    const d = s * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, -d);
    ctx.quadraticCurveTo(d * 0.4, -d * 0.4, d, 0);
    ctx.quadraticCurveTo(d * 0.4, d * 0.4, 0, d);
    ctx.quadraticCurveTo(-d * 0.4, d * 0.4, -d, 0);
    ctx.quadraticCurveTo(-d * 0.4, -d * 0.4, 0, -d);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, s * 0.12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  };
  for (let x = step / 2; x < w; x += step) {
    for (let y = step / 2; y < h; y += step) {
      motif(x, y, 22, 0.075);
    }
  }
  for (let x = 0; x < w; x += step) {
    for (let y = 0; y < h; y += step) {
      ctx.fillStyle = "rgba(201,164,92,0.05)";
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawWoodFloor(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  const rnd = mulberry32(33);
  const rowH = 64;
  for (let row = 0; row * rowH < h; row++) {
    const shade = 12 + rnd() * 10;
    ctx.fillStyle = `rgb(${shade + 14},${shade + 4},${shade - 4})`;
    ctx.fillRect(0, row * rowH, w, rowH);
    // grain
    for (let i = 0; i < 26; i++) {
      const y = row * rowH + rnd() * rowH;
      const x0 = rnd() * w;
      const len = 40 + rnd() * 220;
      ctx.strokeStyle = `rgba(0,0,0,${0.05 + rnd() * 0.07})`;
      ctx.lineWidth = 0.8 + rnd() * 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.bezierCurveTo(x0 + len * 0.3, y + (rnd() - 0.5) * 4, x0 + len * 0.7, y + (rnd() - 0.5) * 4, x0 + len, y);
      ctx.stroke();
      if (rnd() < 0.4) {
        ctx.strokeStyle = `rgba(120,86,50,${0.04 + rnd() * 0.05})`;
        ctx.beginPath();
        ctx.moveTo(x0, y + 2);
        ctx.bezierCurveTo(x0 + len * 0.3, y + 2 + (rnd() - 0.5) * 4, x0 + len * 0.7, y + 2 + (rnd() - 0.5) * 4, x0 + len, y + 2);
        ctx.stroke();
      }
    }
    // gaps
    ctx.fillStyle = "rgba(4,2,1,0.9)";
    ctx.fillRect(0, row * rowH, w, 3);
    const seam = (row * 173) % w;
    ctx.fillRect(seam, row * rowH, 3, rowH);
    // nail
    ctx.fillStyle = "rgba(20,14,8,0.8)";
    ctx.beginPath();
    ctx.arc((seam + 20) % w, row * rowH + 32, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawCarpet(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#3a1120";
  ctx.fillRect(0, 0, w, h);
  const rnd = mulberry32(55);
  for (let i = 0; i < 700; i++) {
    ctx.fillStyle = `rgba(0,0,0,${rnd() * 0.12})`;
    ctx.fillRect(rnd() * w, rnd() * h, 1.6, 1.6);
  }
  ctx.strokeStyle = "rgba(201,164,92,0.4)";
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.lineWidth = 1.4;
  ctx.strokeRect(30, 30, w - 60, h - 60);
  ctx.strokeStyle = "rgba(201,164,92,0.12)";
  const step = 56;
  for (let x = -h; x < w + h; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h, h);
    ctx.moveTo(x, 0);
    ctx.lineTo(x - h, h);
    ctx.stroke();
  }
}

export function drawFog(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  const rnd = mulberry32(91);
  for (let i = 0; i < 14; i++) {
    const x = rnd() * w;
    const y = h * (0.35 + rnd() * 0.6);
    const rw = w * (0.16 + rnd() * 0.22);
    const rh = h * (0.16 + rnd() * 0.24);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rw);
    g.addColorStop(0, `rgba(146,166,196,${0.10 + rnd() * 0.1})`);
    g.addColorStop(1, "rgba(146,166,196,0)");
    ctx.fillStyle = g;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, rh / rw);
    ctx.beginPath();
    ctx.arc(0, 0, rw, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawFlame(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const g = ctx.createRadialGradient(cx, h * 0.62, 2, cx, h * 0.62, w * 0.52);
  g.addColorStop(0, "rgba(255,250,224,0.98)");
  g.addColorStop(0.22, "rgba(255,214,140,0.9)");
  g.addColorStop(0.5, "rgba(255,154,61,0.5)");
  g.addColorStop(1, "rgba(255,122,40,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, h * 0.6, w * 0.3, h * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();
  const inner = ctx.createRadialGradient(cx, h * 0.72, 1, cx, h * 0.72, w * 0.2);
  inner.addColorStop(0, "rgba(255,252,240,0.95)");
  inner.addColorStop(1, "rgba(255,220,150,0)");
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.ellipse(cx, h * 0.72, w * 0.12, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGlow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  color = "255,214,150"
) {
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, `rgba(${color},0.9)`);
  g.addColorStop(0.4, `rgba(${color},0.32)`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawBlobShadow(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.clearRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, "rgba(0,0,0,0.5)");
  g.addColorStop(0.7, "rgba(0,0,0,0.22)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export function drawStripes(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = "#3c1220";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#c9a45c";
  const step = 22;
  for (let x = -h; x < w + h; x += step * 2) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + step, 0);
    ctx.lineTo(x + step + h, h);
    ctx.lineTo(x + h, h);
    ctx.closePath();
    ctx.clip();
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// Illustrated props (SVG strings)
// ---------------------------------------------------------------------------

const svgWrap = (w: number, h: number, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${inner}</svg>`;

export function paintingSVG(kind: "tree" | "portrait" | "cathedral"): string {
  if (kind === "tree") {
    return svgWrap(
      300,
      380,
      `<defs>
        <linearGradient id="pt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#1a2735"/><stop offset="1" stop-color="#0c131d"/>
        </linearGradient>
      </defs>
      <rect width="300" height="380" fill="url(#pt)"/>
      <circle cx="212" cy="92" r="34" fill="#dfe4d4"/>
      <circle cx="212" cy="92" r="52" fill="#dfe4d4" opacity="0.12"/>
      <path d="M0,300 C60,280 120,296 180,288 C240,280 270,296 300,292 L300,380 L0,380 Z" fill="#0a0f16"/>
      <g stroke="#070b10" fill="none" stroke-linecap="round">
        <path d="M96,320 C92,260 88,220 92,180 C94,150 104,130 118,118" stroke-width="14"/>
        <path d="M94,240 C70,220 56,196 52,172" stroke-width="7"/>
        <path d="M92,200 C112,184 124,166 128,148" stroke-width="6"/>
        <path d="M118,122 C126,110 138,104 150,104" stroke-width="5"/>
        <path d="M96,280 C112,270 122,258 126,246" stroke-width="4"/>
      </g>
      <path d="M150,104 l-8,-12 l-7,12 l7,-4 Z" fill="#070b10"/>
      <path d="M126,246 l-6,-9 l-6,9 l6,-3 Z" fill="#070b10"/>
      <rect x="10" y="10" width="280" height="360" fill="none" stroke="#241a12" stroke-width="6"/>`
    );
  }
  if (kind === "portrait") {
    return svgWrap(
      300,
      380,
      `<defs>
        <radialGradient id="pp" cx="0.5" cy="0.4" r="0.8">
          <stop offset="0" stop-color="#5e3444"/><stop offset="1" stop-color="#22101c"/>
        </radialGradient>
        <clipPath id="pclip"><ellipse cx="150" cy="180" rx="102" ry="152"/></clipPath>
      </defs>
      <rect width="300" height="380" fill="#191009"/>
      <g clip-path="url(#pclip)">
        <rect width="300" height="380" fill="url(#pp)"/>
        <path d="M150,86 C122,86 104,110 104,138 C104,152 110,160 113,170 L117,180 C119,188 123,192 129,194 L129,204 C129,220 136,226 146,230 L146,332 L210,332 L210,128 C204,102 178,86 150,86 Z" fill="#140d16"/>
        <circle cx="172" cy="96" r="20" fill="#140d16"/>
        <circle cx="136" cy="208" r="4" fill="#c9a45c"/>
        <path d="M104,150 C124,142 158,140 196,146" stroke="#0d070f" stroke-width="8" fill="none" opacity="0.6"/>
      </g>
      <ellipse cx="150" cy="180" rx="102" ry="152" fill="none" stroke="#c9a45c" stroke-width="3" opacity="0.55"/>
      <rect x="8" y="8" width="284" height="364" fill="none" stroke="#241a12" stroke-width="6"/>`
    );
  }
  return svgWrap(
    300,
    380,
    `<defs>
      <linearGradient id="pc" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#101b2c"/><stop offset="1" stop-color="#0a0f18"/>
      </linearGradient>
    </defs>
    <rect width="300" height="380" fill="url(#pc)"/>
    <circle cx="70" cy="80" r="24" fill="#d8dde0" opacity="0.85"/>
    <g fill="#060a10">
      <rect x="120" y="140" width="60" height="200"/>
      <path d="M150,84 L178,140 L122,140 Z"/>
      <rect x="70" y="180" width="34" height="160"/>
      <path d="M87,132 L108,180 L66,180 Z"/>
      <rect x="196" y="180" width="34" height="160"/>
      <path d="M213,132 L234,180 L192,180 Z"/>
      <rect x="52" y="330" width="196" height="14"/>
    </g>
    <circle cx="150" cy="180" r="20" fill="none" stroke="#c9a45c" stroke-width="2.4" opacity="0.8"/>
    <path d="M150,160 L150,200 M130,180 L170,180" stroke="#c9a45c" stroke-width="1.4" opacity="0.8"/>
    <rect x="10" y="10" width="280" height="360" fill="none" stroke="#241a12" stroke-width="6"/>`
  );
}

export function photoArtSVG(kind: string): string {
  const grain = (o: number) =>
    `<rect width="400" height="300" fill="rgba(190,150,90,${o})"/>`;
  const frame = `<rect x="8" y="8" width="384" height="284" fill="none" stroke="rgba(230,220,200,0.25)" stroke-width="3"/>`;
  switch (kind) {
    case "bench":
      return svgWrap(
        400,
        300,
        `<defs><linearGradient id="ab" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#1c2a3e"/><stop offset="1" stop-color="#0c1520"/></linearGradient></defs>
        <rect width="400" height="300" fill="url(#ab)"/>
        <circle cx="286" cy="86" r="46" fill="#e2dfce"/>
        <circle cx="286" cy="86" r="72" fill="#e2dfce" opacity="0.1"/>
        <path d="M0,236 C90,224 210,240 400,228 L400,300 L0,300 Z" fill="#080d14"/>
        <g fill="#05080d">
          <rect x="150" y="216" width="120" height="8" rx="4"/>
          <rect x="158" y="224" width="8" height="30"/>
          <rect x="254" y="224" width="8" height="30"/>
          <path d="M196,196 C186,196 180,206 180,216 L236,216 C236,206 230,196 220,196 Z"/>
          <path d="M204,182 C196,182 190,190 190,198 L226,198 C226,190 220,182 212,182 Z"/>
        </g>
        ${grain(0.08)}${frame}`
      );
    case "moon":
      return svgWrap(
        400,
        300,
        `<defs><linearGradient id="am" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#141f33"/><stop offset="1" stop-color="#0a1120"/></linearGradient></defs>
        <rect width="400" height="300" fill="url(#am)"/>
        <path d="M240,120 A64,64 0 1 1 240,52 A50,50 0 1 0 240,120 Z" fill="#e6e1cf"/>
        <g stroke="#0a0f1a" stroke-width="3" fill="#0a0f1a">
          <path d="M120,96 q10,-12 20,0 q-10,-4 -20,0"/>
          <path d="M160,80 q8,-10 16,0 q-8,-3 -16,0"/>
          <path d="M148,112 q7,-9 14,0 q-7,-3 -14,0"/>
        </g>
        <g stroke="#263349" stroke-width="14" opacity="0.5">
          <path d="M0,180 C120,170 260,186 400,176"/>
          <path d="M0,220 C140,212 260,224 400,214"/>
        </g>
        ${grain(0.08)}${frame}`
      );
    case "rose":
      return svgWrap(
        400,
        300,
        `<defs><linearGradient id="ar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#2a1a24"/><stop offset="1" stop-color="#140b12"/></linearGradient></defs>
        <rect width="400" height="300" fill="url(#ar)"/>
        <path d="M120,0 L220,0 L260,300 L80,300 Z" fill="#e6d4b0" opacity="0.1"/>
        <g>
          <path d="M200,190 L200,268 L184,268 C184,240 188,210 194,192 Z" fill="#0d070c"/>
          <g stroke="#0d070c" fill="none" stroke-linecap="round">
            <path d="M200,196 C196,160 200,120 206,96" stroke-width="4"/>
            <path d="M202,150 C188,142 180,130 180,118" stroke-width="3"/>
            <path d="M201,130 C214,124 222,112 222,102" stroke-width="3"/>
          </g>
          <circle cx="207" cy="90" r="14" fill="#4a1626"/>
          <circle cx="207" cy="90" r="8" fill="#6e2438"/>
          <circle cx="207" cy="90" r="3.4" fill="#8e3a52"/>
        </g>
        <ellipse cx="200" cy="272" rx="26" ry="5" fill="#000" opacity="0.5"/>
        ${grain(0.08)}${frame}`
      );
    case "city":
      return svgWrap(
        400,
        300,
        `<defs><linearGradient id="ac" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#101c2e"/><stop offset="1" stop-color="#0a101c"/></linearGradient></defs>
        <rect width="400" height="300" fill="url(#ac)"/>
        <g fill="#060a12">
          <rect x="20" y="120" width="52" height="130"/>
          <rect x="86" y="90" width="40" height="160"/>
          <rect x="140" y="130" width="60" height="120"/>
          <rect x="252" y="100" width="46" height="150"/>
          <rect x="316" y="140" width="56" height="110"/>
        </g>
        <g fill="#c9a45c" opacity="0.5">
          <rect x="96" y="104" width="6" height="8"/><rect x="110" y="120" width="6" height="8"/>
          <rect x="262" y="116" width="6" height="8"/><rect x="276" y="140" width="6" height="8"/>
        </g>
        <path d="M0,250 C130,238 270,238 400,250 L400,300 L0,300 Z" fill="#05080e"/>
        <path d="M120,250 C170,262 230,262 280,250" stroke="#04060b" stroke-width="10" fill="none"/>
        <g fill="#03050a">
          <path d="M186,244 C183,236 187,230 192,230 C197,230 201,236 198,244 L196,252 L188,252 Z"/>
        </g>
        <rect x="316" y="196" width="4" height="56" fill="#04060b"/>
        <circle cx="318" cy="192" r="7" fill="#e6c887" opacity="0.9"/>
        <circle cx="318" cy="192" r="14" fill="#e6c887" opacity="0.2"/>
        ${grain(0.08)}${frame}`
      );
    default: // dancers
      return svgWrap(
        400,
        300,
        `<defs><linearGradient id="ad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#170f18"/><stop offset="1" stop-color="#0b070c"/></linearGradient>
        <linearGradient id="adl" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#e6d4b0" stop-opacity="0.32"/>
          <stop offset="1" stop-color="#e6d4b0" stop-opacity="0"/>
        </linearGradient></defs>
        <rect width="400" height="300" fill="url(#ad)"/>
        <path d="M170,0 L230,0 L320,300 L80,300 Z" fill="url(#adl)"/>
        <path d="M0,258 C120,246 280,246 400,258 L400,300 L0,300 Z" fill="#08060a"/>
        <g fill="#04030a">
          <path d="M186,118 C176,118 170,128 172,138 L168,180 C166,196 172,210 182,216 L196,216 C206,210 210,196 208,182 L204,138 C204,126 196,118 186,118 Z"/>
          <circle cx="186" cy="106" r="16"/>
          <path d="M182,216 C170,232 148,244 128,246 L124,258 L180,254 L196,240 Z"/>
          <path d="M208,180 C224,188 240,190 254,186 L256,196 C240,202 222,200 206,194 Z"/>
        </g>
        <g fill="#04030a" opacity="0.85">
          <path d="M232,132 C240,130 246,136 246,146 L248,180 C248,192 242,202 232,206 L220,206 C212,200 210,190 214,182 Z"/>
          <circle cx="240" cy="118" r="15"/>
          <path d="M234,206 C244,224 262,238 282,242 L286,254 L230,250 L216,238 Z"/>
          <path d="M214,182 C200,190 186,192 172,190 L170,200 C186,204 202,202 216,196 Z"/>
        </g>
        <ellipse cx="200" cy="262" rx="120" ry="12" fill="#e6d4b0" opacity="0.06"/>
        ${grain(0.08)}${frame}`
      );
  }
}

export function plaqueSVG(kind: "moon" | "book" | "note" | "star"): string {
  const bg = `<circle cx="64" cy="64" r="58" fill="#0e1218" stroke="${C.gold}" stroke-width="3"/>`;
  switch (kind) {
    case "moon":
      return svgWrap(
        128,
        128,
        `${bg}<path d="M78,34 A34,34 0 1 0 78,94 A27,27 0 1 1 78,34 Z" fill="${C.goldBright}" opacity="0.9"/>`
      );
    case "book":
      return svgWrap(
        128,
        128,
        `${bg}<g fill="none" stroke="${C.goldBright}" stroke-width="4" stroke-linejoin="round">
          <path d="M64,48 C52,40 38,40 30,44 L30,88 C38,84 52,84 64,92 Z" fill="rgba(201,164,92,0.2)"/>
          <path d="M64,48 C76,40 90,40 98,44 L98,88 C90,84 76,84 64,92 Z" fill="rgba(201,164,92,0.2)"/>
          <path d="M64,48 L64,92"/>
        </g>`
      );
    case "note":
      return svgWrap(
        128,
        128,
        `${bg}<g fill="${C.goldBright}" stroke="${C.goldBright}">
          <path d="M52,84 L52,44 L84,36 L84,54 L58,61 L58,90" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
          <ellipse cx="48" cy="90" rx="9" ry="7"/>
          <ellipse cx="80" cy="78" rx="9" ry="7"/>
        </g>`
      );
    default:
      return svgWrap(
        128,
        128,
        `${bg}<path d="M64,28 L72,56 L100,64 L72,72 L64,100 L56,72 L28,64 L56,56 Z" fill="${C.goldBright}" opacity="0.92"/>`
      );
  }
}

export function gateSVG(): string {
  return svgWrap(
    600,
    520,
    `<g fill="#05070b">
      <rect x="30" y="90" width="42" height="430"/>
      <path d="M51,58 L92,90 L10,90 Z"/>
      <rect x="528" y="90" width="42" height="430"/>
      <path d="M549,58 L590,90 L508,90 Z"/>
      <path d="M60,150 C60,60 180,26 300,26 C420,26 540,60 540,150 L540,190 C540,110 430,70 300,70 C170,70 60,110 60,190 Z"/>
      <rect x="72" y="170" width="456" height="350"/>
      <circle cx="300" cy="128" r="40"/>
      <rect x="120" y="200" width="12" height="320" rx="5"/>
      <rect x="180" y="200" width="12" height="320" rx="5"/>
      <rect x="240" y="200" width="12" height="320" rx="5"/>
      <rect x="348" y="200" width="12" height="320" rx="5"/>
      <rect x="408" y="200" width="12" height="320" rx="5"/>
      <rect x="468" y="200" width="12" height="320" rx="5"/>
      <path d="M120,240 L468,420 M468,240 L120,420" stroke="#05070b" stroke-width="10" fill="none"/>
      <path d="M262,340 q38,-52 76,0 q-38,44 -76,0 Z"/>
    </g>
    <g stroke="#0a0d13" stroke-width="3" fill="none">
      <path d="M300,88 C270,88 250,108 250,128"/>
      <path d="M300,88 C330,88 350,108 350,128"/>
    </g>
    <circle cx="300" cy="128" r="14" fill="#0a0d13"/>
    <path d="M60,150 C90,150 110,150 120,170" stroke="#05070b" stroke-width="6" fill="none"/>
    <path d="M540,150 C510,150 490,150 480,170" stroke="#05070b" stroke-width="6" fill="none"/>
    <g fill="#c9a45c" opacity="0.55">
      <rect x="34" y="120" width="34" height="7" rx="2"/>
      <rect x="532" y="120" width="34" height="7" rx="2"/>
    </g>`
  );
}

export function parchmentSVG(): string {
  return svgWrap(
    512,
    680,
    `<defs>
      <linearGradient id="pm" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#e6d5ac"/><stop offset="0.6" stop-color="#dcc79a"/><stop offset="1" stop-color="#cbb384"/>
      </linearGradient>
    </defs>
    <rect width="512" height="680" fill="url(#pm)"/>
    <g opacity="0.5">
      <ellipse cx="110" cy="120" rx="60" ry="40" fill="#c2a877" opacity="0.35"/>
      <ellipse cx="420" cy="560" rx="80" ry="55" fill="#c2a877" opacity="0.3"/>
      <ellipse cx="390" cy="180" rx="40" ry="26" fill="#c2a877" opacity="0.25"/>
    </g>
    <g stroke="#a8905f" stroke-width="1.4" opacity="0.4">
      ${Array.from({ length: 18 }, (_, i) => `<path d="M70,${140 + i * 28} L442,${140 + i * 28}"/>`).join("")}
    </g>
    <path d="M512,560 L442,680 L512,680 Z" fill="#b09468"/>
    <path d="M512,560 L442,680" stroke="#93794f" stroke-width="3"/>
    <circle cx="330" cy="600" r="34" fill="#5e1f30"/>
    <circle cx="330" cy="600" r="26" fill="#4a1524"/>
    <path d="M322,586 q8,-8 16,0 q-8,20 -16,20 q-8,0 -16,-20 q8,-8 16,0" fill="#c9a45c" opacity="0.5"/>
    <path d="M316,630 L306,668 M344,630 L354,668" stroke="#5e1f30" stroke-width="9" stroke-linecap="round"/>`
  );
}

export function skylineSVG(): string {
  return svgWrap(
    900,
    300,
    `<g fill="#0a111c">
      <rect x="0" y="200" width="80" height="100"/>
      <path d="M40,140 L80,200 L0,200 Z"/>
      <rect x="90" y="230" width="70" height="70"/>
      <rect x="180" y="180" width="56" height="120"/>
      <path d="M208,120 L236,180 L180,180 Z"/>
      <rect x="250" y="240" width="90" height="60"/>
      <rect x="350" y="200" width="60" height="100"/>
      <path d="M380,140 L410,200 L350,200 Z"/>
      <rect x="420" y="250" width="110" height="50"/>
      <rect x="540" y="190" width="50" height="110"/>
      <path d="M565,120 L590,190 L540,190 Z"/>
      <rect x="600" y="236" width="80" height="64"/>
      <rect x="690" y="206" width="52" height="94"/>
      <path d="M716,150 L742,206 L690,206 Z"/>
      <rect x="750" y="244" width="150" height="56"/>
    </g>
    <g fill="#c9a45c" opacity="0.4">
      <rect x="196" y="200" width="7" height="9"/><rect x="212" y="222" width="7" height="9"/>
      <rect x="362" y="216" width="7" height="9"/><rect x="378" y="238" width="7" height="9"/>
      <rect x="552" y="210" width="7" height="9"/><rect x="702" y="224" width="7" height="9"/>
    </g>`
  );
}

export function wallCatSVG(): string {
  return svgWrap(
    220,
    160,
    `<g fill="#06080c">
      <path d="M40,150 C40,110 52,86 78,80 C84,64 92,58 100,58 C108,58 114,64 118,74 L124,60 L136,62 L134,78 C158,84 176,102 180,132 L180,150 Z"/>
      <path d="M180,132 C196,116 202,92 196,70 C192,84 184,96 172,106"/>
    </g>
    <g fill="#f2b04d">
      <path d="M92,74 l8,3 l-8,3 Z" opacity="0.95"/>
      <path d="M108,74 l-8,3 l8,3 Z" opacity="0.95"/>
    </g>`
  );
}
