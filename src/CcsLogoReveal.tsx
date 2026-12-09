import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  cancelRender,
  continueRender,
  delayRender,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import React, { useId } from "react";
import tracePaths from "./config/ccs-trace.json";

// Blueprint trace of the CCS emblem, a 3D build, a glow, then a Christmas
// greeting. 9:16, 30 fps, 39.5 seconds. Soundtrack: scripts/generate-ccs-logo-audio.py.
export const CCS_WIDTH = 1080;
export const CCS_HEIGHT = 1920;
export const CCS_FPS = 30;
// Double the sketch time, then preserve the later scene pacing at 1.5x slower.
const SLOW = 1.5;
const SKETCH_EXTRA = 190;
export const CCS_TOTAL = (600 + SKETCH_EXTRA) * SLOW;

const ASSET = "assets/ccs";
const GOLD = "#ffcd5a";
const ease = Easing.bezier(0.45, 0, 0.1, 1);
const out = Easing.bezier(0.25, 0.8, 0.25, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const seg = (f: number, a: number, b: number, e = ease) =>
  interpolate(f, [a, b], [0, 1], { ...clamp, easing: e });

// Title font: drop a script font at public/assets/fonts/script.ttf (for example
// Great Vibes) and it is used automatically. Without it the title falls back to
// Lora Italic, which ships with the project.
const TITLE_FONT = "CcsScript, CcsSerif, Georgia, serif";
const UI_FONT = "DemoPoppins, Poppins, sans-serif";
if (typeof document !== "undefined") {
  const handle = delayRender("Loading CCS fonts");
  const load = async (name: string, file: string, optional: boolean) => {
    try {
      const face = new FontFace(name, `url(${staticFile(`assets/fonts/${file}`)})`);
      document.fonts.add(await face.load());
    } catch (error) {
      if (!optional) throw error;
    }
  };
  Promise.all([
    load("CcsSerif", "Lora-Italic.ttf", false),
    load("CcsScript", "script.ttf", true),
    load("DemoPoppins", "Poppins-Medium.ttf", true),
  ]).then(
    () => continueRender(handle),
    (error) => cancelRender(error),
  );
}

const LOGO_W = 900;
const LOGO_H = 830;


// Each part of the emblem is traced, then filled with gold, one after another.
type Dir = "right" | "up" | "down" | "conic" | "radial";
const PARTS: { key: string; label: string; dir: Dir }[] = [
  { key: "rim", label: "SHIELD OUTLINE", dir: "conic" },
  { key: "body", label: "FIELD AND CIRCUITS", dir: "up" },
  { key: "person", label: "FIGURE", dir: "down" },
  { key: "ccs", label: "MONOGRAM", dir: "right" },
  { key: "nodes", label: "TECH NODES", dir: "radial" },
  { key: "arc", label: "ARC LETTERING", dir: "right" },
  { key: "ribbon", label: "BANNER", dir: "right" },
];
const TRACE_START = 0;
const TRACE_STEP = 12;
const TRACE_LEN = 190;
const FILL_LAG = 12;
const FILL_LEN = 12;
// Shield and ribbon first, inner relief next, then the monogram and fine details.
const BUILD_ORDER = [0, 1, 2, 3, 4, 4, 0];
const fillP = (f: number, i: number) => {
  const a = TRACE_START + BUILD_ORDER[i] * TRACE_STEP + TRACE_LEN + FILL_LAG;
  return seg(f, a, a + FILL_LEN, out);
};
const FILL_DONE = TRACE_START + 4 * TRACE_STEP + TRACE_LEN + FILL_LAG + FILL_LEN; // 262
const maskStyle = (img: string): React.CSSProperties => ({
  WebkitMaskImage: img,
  maskImage: img,
  WebkitMaskSize: "100% 100%",
  maskSize: "100% 100%",
});
const sweep = (dir: Dir, q: number, band: number) => {
  const from = q - band;
  switch (dir) {
    case "conic":
      return `conic-gradient(from -135deg at 50% 52%, transparent ${from * 3.6}deg, #000 ${from * 3.6 + 0.01}deg, #000 ${q * 3.6}deg, transparent ${q * 3.6 + 0.01}deg)`;
    case "radial":
      return `radial-gradient(circle at 50% 50%, transparent ${from * 0.6}%, #000 ${from * 0.6 + 0.01}%, #000 ${q * 0.6}%, transparent ${q * 0.6 + 0.01}%)`;
    default: {
      const a = dir === "right" ? "90deg" : dir === "up" ? "0deg" : "180deg";
      return `linear-gradient(${a}, transparent ${from}%, #000 ${from + 0.01}%, #000 ${q}%, transparent ${q + 0.01}%)`;
    }
  }
};
const partMask = (i: number) => `url(${staticFile(`${ASSET}/mask_${i}.png`)})`;

// Distance-based timing keeps the cutting tip attached to the actual logo strokes.
const STROKES = tracePaths.map((points) => {
  const distances = [0];
  for (let i = 1; i < points.length; i++) {
    distances.push(distances[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  return { points, distances, length: distances[distances.length - 1], d: points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ") };
});
const TRACE_DISTANCE = STROKES.reduce((sum, stroke) => sum + stroke.length, 0);
const LaserTrace = ({ f }: { f: number }) => {
  const distance = Math.min(1, Math.max(0, (f + 1) / TRACE_LEN)) * TRACE_DISTANCE;
  let offset = 0;
  let tip = tracePaths[0][0];
  const paths = STROKES.map((stroke, i) => {
    const drawn = Math.min(stroke.length, Math.max(0, distance - offset));
    offset += stroke.length;
    if (drawn <= 0) return null;
    if (distance >= offset - stroke.length && distance <= offset) {
      const at = Math.max(1, stroke.distances.findIndex(d => d >= drawn));
      const t = (drawn - stroke.distances[at - 1]) / (stroke.distances[at] - stroke.distances[at - 1]);
      tip = stroke.points[at].map((v, axis) => stroke.points[at - 1][axis] + (v - stroke.points[at - 1][axis]) * t);
    }
    return <path key={i} d={stroke.d} strokeDasharray={`${stroke.length} ${stroke.length}`} strokeDashoffset={stroke.length - drawn} />;
  });
  return (
    <svg width={LOGO_W} height={LOGO_H} viewBox="0 0 900 830" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      <g fill="none" stroke={GOLD} strokeWidth={2.4} strokeLinecap="butt" strokeLinejoin="miter" strokeMiterlimit={6}>{paths}</g>
      {f < TRACE_LEN && <g transform={`translate(${tip[0]} ${tip[1]})`}>
        <circle r={14} fill="#ff9900" opacity={0.5} style={{ filter: "blur(7px)" }} />
        <path d="M-15 0H15 M0-15V15" stroke="#fff1bd" strokeWidth={1.3} />
        <circle r={3.5} fill="#fffdf0" style={{ filter: "drop-shadow(0 0 6px #fff)" }} />
      </g>}
    </svg>
  );
};

const PartFill = ({ i, p, outline, depth }: { i: number; p: number; outline: number; depth: number }) => {
  const q = p * 112;
  return (
    <div style={{ position: "absolute", inset: 0, filter: "drop-shadow(2px 4px 0 #6b3d06) drop-shadow(0 8px 10px rgba(0,0,0,.45))" }}>
      {p > 0 && Array.from({ length: depth }, (_, layer) => (
        <div key={layer} style={{ position: "absolute", inset: 0, ...maskStyle(partMask(i)), transform: `translateZ(${-2 * (depth - layer)}px)`, filter: "brightness(.48)" }}>
          <div style={{ position: "absolute", inset: 0, ...maskStyle(sweep(PARTS[i].dir, q, 200)) }}>
            <Img src={staticFile(`${ASSET}/gold.png`)} style={{ width: LOGO_W, height: LOGO_H }} />
          </div>
        </div>
      ))}
      <div style={{ position: "absolute", inset: 0, ...maskStyle(partMask(i)) }}>
        {p < 1 && <div style={{ position: "absolute", inset: 0, opacity: outline * (1 - p) }}><LaserTrace f={TRACE_LEN} /></div>}
        {p > 0 && <div style={{ position: "absolute", inset: 0, ...maskStyle(sweep(PARTS[i].dir, q, 200)), filter: `brightness(${1 + (1 - p) * 0.3})` }}>
          <Img src={staticFile(`${ASSET}/gold.png`)} style={{ width: LOGO_W, height: LOGO_H }} />
        </div>}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- blueprint
const Blueprint = ({ f }: { f: number }) => {
  const gridIn = 0.7 + 0.3 * seg(f, 0, 26);
  const notes = seg(f, 26, 70);
  // Drafting lines draw themselves on, like a plotter.
  const D = (a: number, b: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - seg(f, a, b) });
  const R = 470;
  const CX = 540;
  const CY = 930;
  return (
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse at 50% 45%, #14407e 0%, #0a2a5c 55%, #061a3c 100%)",
      }}
    >
      <svg width={CCS_WIDTH} height={CCS_HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <g opacity={gridIn}>
          {Array.from({ length: 28 }, (_, i) => (
            <line key={`v${i}`} x1={i * 40} y1={0} x2={i * 40} y2={CCS_HEIGHT} stroke="#8fb8ff" strokeOpacity={i % 5 === 0 ? 0.3 : 0.12} />
          ))}
          {Array.from({ length: 49 }, (_, i) => (
            <line key={`h${i}`} x1={0} y1={i * 40} x2={CCS_WIDTH} y2={i * 40} stroke="#8fb8ff" strokeOpacity={i % 5 === 0 ? 0.3 : 0.12} />
          ))}
        </g>
        {/* centre lines and the construction circle (comet runs along it) */}
        <g stroke="#8fb8ff" strokeOpacity={0.55} strokeDasharray="22 10 4 10" fill="none" opacity={notes}>
          <line x1={540} y1={300} x2={540} y2={1560} />
          <line x1={90} y1={930} x2={990} y2={930} />
        </g>
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="#8fb8ff" strokeOpacity={0.35} strokeWidth={1.5} {...D(12, 56)} />
        <circle cx={760} cy={430} r={86} fill="none" stroke="#8fb8ff" strokeOpacity={0.4} strokeWidth={1.5} {...D(20, 60)} />
        <path d="M 760 430 L 880 330" stroke="#9cc4ff" strokeOpacity={0.7} fill="none" {...D(40, 64)} />
        {/* dimension lines */}
        <g stroke="#9cc4ff" strokeOpacity={0.9} fill="none" strokeWidth={1.5}>
          <path d="M 90 1500 H 990" {...D(14, 50)} />
          <path d="M 90 1485 V 1515 M 990 1485 V 1515" opacity={notes} />
          <path d="M 1020 515 V 1345" {...D(18, 54)} />
          <path d="M 1005 515 H 1035 M 1005 1345 H 1035" opacity={notes} />
          <path d="M 300 380 H 780" strokeOpacity={0.6} {...D(24, 58)} />
          <path d="M 300 366 V 394 M 780 366 V 394" opacity={notes} />
        </g>
        <g fill="#9cc4ff" fontFamily={UI_FONT} fontSize={22} opacity={notes} letterSpacing={2}>
          <text x={540} y={1488} textAnchor="middle">900.00</text>
          <text transform="translate(1008 930) rotate(-90)" textAnchor="middle">830.00</text>
          <text x={540} y={364} textAnchor="middle" fontSize={20}>480.00</text>
          <text x={560} y={286} fontSize={20}>FRONT ELEVATION</text>
          <text x={110} y={860}>R 470</text>
          <text x={890} y={326} fontSize={20}>R 86</text>
          <text x={110} y={1538} fontSize={16} opacity={0.7}>NOTES: ALL DIMENSIONS IN MM.</text>
          <text x={110} y={1558} fontSize={16} opacity={0.7}>TOLERANCE ± 0.05 UNLESS STATED.</text>
        </g>
      </svg>

      <div style={{ position: "absolute", left: 110, top: 150, fontFamily: UI_FONT, fontSize: 22, letterSpacing: 3, color: GOLD, opacity: seg(f, 0, 15) }}>
        {f < TRACE_LEN ? "TRACING EMBLEM" : "TRACE COMPLETE"} / {Math.round(Math.min(1, (f + 1) / TRACE_LEN) * 100)}%
      </div>

      {/* title block */}
      <div
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          bottom: 190,
          height: 150,
          border: "2px solid rgba(207,226,255,.8)",
          opacity: seg(f, 20, 50),
          color: "#cfe2ff",
          fontFamily: UI_FONT,
          display: "grid",
          gridTemplateColumns: "2fr 1fr",
          gridTemplateRows: "1fr 1fr",
          fontSize: 22,
          letterSpacing: 2,
        }}
      >
        {[
          "CCS EMBLEM  ·  2026",
          "SCALE  1 : 1",
          "COLLEGE OF COMPUTER STUDIES",
          "SHEET  1 / 1",
        ].map((t, i) => (
          <div
            key={t}
            style={{
              padding: "0 18px",
              display: "flex",
              alignItems: "center",
              borderRight: i % 2 === 0 ? "2px solid rgba(207,226,255,.8)" : undefined,
              borderBottom: i < 2 ? "2px solid rgba(207,226,255,.8)" : undefined,
            }}
          >
            {t}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------ 3D gold logo
const DEPTH = 30;
const COLOR_START = FILL_DONE + 6;
const Logo3D = ({ f }: { f: number }) => {
  const depth = Math.round(DEPTH * seg(f, FILL_DONE - 4, FILL_DONE + 50, out));
  const color = seg(f, COLOR_START, COLOR_START + 44, ease);
  const sheen = seg(f, COLOR_START + 30, COLOR_START + 84, ease);
  const orbit = seg(f, FILL_DONE - 6, FILL_DONE + 20) * (1 - 0.55 * seg(f, 340, 400));
  const ry = Math.sin((f - FILL_DONE) / 17) * 26 * orbit;
  const rx = Math.cos((f - FILL_DONE) / 23) * 6 * orbit;
  const id = useId();
  const front = f >= TRACE_START;
  return (
    <div style={{ width: LOGO_W, height: LOGO_H, perspective: 1800 }}>
      <div style={{ width: LOGO_W, height: LOGO_H, transformStyle: "preserve-3d", transform: `rotateY(${ry}deg) rotateX(${rx}deg)` }}>
        {f >= FILL_DONE && Array.from({ length: depth }, (_, i) => (
          <Img
            key={`${id}${i}`}
            src={staticFile(`${ASSET}/silhouette.png`)}
            style={{
              position: "absolute",
              inset: 0,
              width: LOGO_W,
              height: LOGO_H,
              transform: `translateZ(${-(i + 1) * 1.6}px)`,
              filter: `brightness(${0.55 + (i / Math.max(1, depth)) * 0.5})`,
            }}
          />
        ))}
        {front && (
          <div style={{ position: "absolute", inset: 0 }}>
            {f < TRACE_LEN + FILL_LEN && (
              <div style={{ position: "absolute", inset: 0, opacity: 1 - seg(f, TRACE_LEN, TRACE_LEN + FILL_LEN) }}>
                <LaserTrace f={f} />
              </div>
            )}
            {PARTS.map((_, i) => (
              <PartFill key={`f${i}`} i={i} p={fillP(f, i)} outline={seg(f, TRACE_LEN, TRACE_LEN + FILL_LAG)} depth={f < FILL_DONE ? Math.round(6 * fillP(f, i)) : 0} />
            ))}
            {color > 0 && (
              <div style={{ position: "absolute", inset: 0, ...maskStyle(sweep("down", color * 112, 200)) }}>
                <Img src={staticFile(`${ASSET}/logo.png`)} style={{ width: LOGO_W, height: LOGO_H }} />
              </div>
            )}
            {color > 0 && color < 1 && (
              <div style={{ position: "absolute", inset: 0, ...maskStyle(sweep("down", color * 112, 7)), filter: "brightness(2.4) saturate(.5) drop-shadow(0 0 16px #fff2c0)" }}>
                <Img src={staticFile(`${ASSET}/gold.png`)} style={{ width: LOGO_W, height: LOGO_H }} />
              </div>
            )}
            <div
              style={{
                position: "absolute",
                inset: 0,
                ...maskStyle(`url(${staticFile(`${ASSET}/logo.png`)})`),
                background: `linear-gradient(105deg, transparent ${sheen * 160 - 40}%, rgba(255,240,190,.85) ${sheen * 160 - 25}%, transparent ${sheen * 160 - 10}%)`,
                mixBlendMode: "screen",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

// ------------------------------------------------------------ Christmas set
const BRICK_W = 120;
const BRICK_H = 56;
const Bricks = () => (
  <svg width={CCS_WIDTH} height={CCS_HEIGHT} style={{ position: "absolute", inset: 0 }}>
    <defs>
      <pattern id="brick" width={BRICK_W} height={BRICK_H * 2} patternUnits="userSpaceOnUse">
        <rect width={BRICK_W} height={BRICK_H * 2} fill="#2b120c" />
        {[0, 1].map((r) =>
          [0, 1].map((c) => {
            const x = c * BRICK_W + (r ? -BRICK_W / 2 : 0);
            const shade = ["#7a3b24", "#6c321f", "#84432a", "#733824"][(r * 2 + c) % 4];
            return (
              <rect key={`${r}${c}`} x={x + 3} y={r * BRICK_H + 3} width={BRICK_W - 6} height={BRICK_H - 6} rx={4} fill={shade} />
            );
          }),
        )}
        <rect x={BRICK_W - 63} y={3} width={BRICK_W - 6} height={BRICK_H - 6} rx={4} fill="#7a3b24" />
        <rect x={-63} y={BRICK_H + 3} width={BRICK_W - 6} height={BRICK_H - 6} rx={4} fill="#6c321f" />
      </pattern>
    </defs>
    <rect width={CCS_WIDTH} height={CCS_HEIGHT} fill="url(#brick)" />
  </svg>
);

const Parol = ({ x, len, color, f, phase, appear }: { x: number; len: number; color: string; f: number; phase: number; appear: number }) => {
  const sway = Math.sin(f / 22 + phase) * 4;
  const glow = 0.8 + Math.sin(f / 7 + phase * 3) * 0.2;
  const drop = (1 - appear) * -(len + 160);
  const pts = Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 === 0 ? 70 : 32;
    const a = (Math.PI * 2 * i) / 16 - Math.PI / 2;
    return `${Math.cos(a) * r},${Math.sin(a) * r}`;
  }).join(" ");
  return (
    <g transform={`translate(${x} ${drop}) rotate(${sway} 0 0)`}>
      <line x1={0} y1={0} x2={0} y2={len} stroke="#f3d9a0" strokeWidth={3} />
      <g transform={`translate(0 ${len + 70})`} style={{ filter: `drop-shadow(0 0 ${22 * glow}px ${color})` }}>
        <polygon points={pts} fill={color} stroke="#fff3c4" strokeWidth={3} />
        <polygon points={pts} fill="#fff" opacity={0.22 * glow} transform="scale(.55)" />
        <circle r={14} fill="#fff6d0" opacity={glow} />
        {[-34, -12, 12, 34].map((d, i) => (
          <line key={d} x1={d} y1={64} x2={d * 1.15} y2={64 + 60 + i * 5} stroke={color} strokeWidth={5} strokeLinecap="round" />
        ))}
      </g>
    </g>
  );
};

const Person = ({ x, kind, f }: { x: number; kind: number; f: number }) => {
  const bob = Math.sin(f / 18 + x) * 2;
  const fill = "#1a0a08";
  return (
    <g transform={`translate(${x} ${bob})`} fill={fill}>
      <circle cx={0} cy={0} r={26} />
      <path d="M -52 90 Q -52 34 0 32 Q 52 34 52 90 Z" />
      {kind === 1 && <path d="M -26 -4 Q -34 40 -24 70 L -52 70 Q -42 10 -26 -22 Z" />}
      {kind === 2 && (
        <>
          <circle cx={62} cy={46} r={16} />
          <path d="M 38 100 Q 38 66 62 64 Q 86 66 86 100 Z" />
        </>
      )}
      {kind === 3 && <path d="M -20 -22 L 0 -62 L 20 -22 Z" />}
    </g>
  );
};

const Window = ({ x, y, w, h, on, kind, f, tone }: { x: number; y: number; w: number; h: number; on: number; kind: number[]; f: number; tone: string }) => {
  const flick = 0.94 + Math.sin(f / 5 + x) * 0.06;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-12} y={-12} width={w + 24} height={h + 24} rx={14} fill="#3a1a10" stroke="#18080a" strokeWidth={4} />
      <rect width={w} height={h} rx={6} fill="#241008" />
      <g opacity={on * flick}>
        <rect width={w} height={h} rx={6} fill={tone} />
        <rect width={w} height={h} rx={6} fill="url(#winGlow)" />
        <svg x={0} y={0} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
          <g transform={`translate(${w / 2} ${h - 100}) scale(.95)`}>
            {kind.map((k, i) => (
              <Person key={i} x={(i - (kind.length - 1) / 2) * 105} kind={k} f={f} />
            ))}
          </g>
        </svg>
      </g>
      <path d={`M ${w / 2} 0 V ${h} M 0 ${h * 0.55} H ${w}`} stroke="#2a1209" strokeWidth={8} />
      <rect width={w} height={h} rx={6} fill="none" stroke="#2a1209" strokeWidth={8} />
      <rect x={-22} y={h + 12} width={w + 44} height={16} rx={4} fill="#4a2616" />
      <ellipse cx={w / 2} cy={h / 2} rx={w * 0.9} ry={h * 0.9} fill="url(#winSpill)" opacity={on * 0.5} />
    </g>
  );
};

const Christmas = ({ f }: { f: number }) => {
  const t = f - 330; // scene-local frames
  const colors = ["#e8352e", "#2fae5e", "#ffc83a", "#ff7a2a", "#e8352e", "#2fae5e"];
  const parols = [
    { x: 70, len: 210 }, { x: 175, len: 400 }, { x: 905, len: 410 }, { x: 1010, len: 230 },
    { x: 330, len: 40 }, { x: 750, len: 40 },
  ];
  const bulbs = Array.from({ length: 19 }, (_, i) => {
    const x = (i / 18) * (CCS_WIDTH + 40) - 20;
    const y = 1815 + Math.sin((i / 18) * Math.PI) * 70;
    return { x, y, c: ["#ff5a4a", "#ffd24a", "#58d68d", "#6ab7ff"][i % 4], tw: 0.55 + 0.45 * Math.sin(f / 6 + i * 1.7) };
  });
  return (
    <AbsoluteFill style={{ background: "#1c0b07" }}>
      <Bricks />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 38%, rgba(255,170,70,.34) 0%, rgba(120,40,10,.1) 45%, rgba(10,3,2,.82) 100%)" }} />
      <svg width={CCS_WIDTH} height={CCS_HEIGHT} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <radialGradient id="winGlow" cx="50%" cy="60%" r="70%">
            <stop offset="0" stopColor="#fff2b8" stopOpacity="0.9" />
            <stop offset="1" stopColor="#ff9a3a" stopOpacity="0.2" />
          </radialGradient>
          <radialGradient id="winSpill">
            <stop offset="0" stopColor="#ffb44a" stopOpacity="0.55" />
            <stop offset="1" stopColor="#ffb44a" stopOpacity="0" />
          </radialGradient>
        </defs>
        {parols.map((p, i) => (
          <Parol key={i} {...p} color={colors[i]} f={f} phase={i * 1.3} appear={seg(t, 4 + i * 6, 44 + i * 6, out)} />
        ))}
        {[
          { x: 90, kind: [0, 1], tone: "#ffb347" },
          { x: 410, kind: [3, 2], tone: "#ffc65e" },
          { x: 730, kind: [1, 0, 2], tone: "#ffa94a" },
        ].map((w, i) => (
          <Window key={i} x={w.x} y={1445} w={260} h={270} kind={w.kind} tone={w.tone} on={seg(t, 70 + i * 14, 96 + i * 14, out)} f={f} />
        ))}
        {/* string lights */}
        <path d={`M -20 1815 Q 540 1960 1100 1815`} stroke="#2a1a14" strokeWidth={4} fill="none" />
        {bulbs.map((b, i) => (
          <g key={i} opacity={seg(t, 100 + i * 2, 114 + i * 2)}>
            <circle cx={b.x} cy={b.y} r={34 * b.tw} fill={b.c} opacity={0.22} />
            <circle cx={b.x} cy={b.y} r={11} fill={b.c} opacity={0.6 + b.tw * 0.4} />
          </g>
        ))}
        {/* drifting sparkles */}
        {Array.from({ length: 28 }, (_, i) => {
          const sx = (i * 97) % CCS_WIDTH;
          const sy = CCS_HEIGHT - (((f * (0.5 + (i % 5) * 0.18)) + i * 140) % CCS_HEIGHT);
          return <circle key={i} cx={sx + Math.sin(f / 30 + i) * 14} cy={sy} r={1.5 + (i % 3)} fill="#ffe3a0" opacity={0.15 + 0.35 * Math.abs(Math.sin(f / 12 + i))} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const TITLE = ["Maligayang", "Pasko"];
// Script fonts run wide, so each word is sized to fit the frame. Swashes are
// measured with the font that actually loaded.
const fitWord = (word: string, maxWidth: number, maxSize: number) => {
  const none = { size: maxSize, shift: 0 };
  if (typeof document === "undefined") return none;
  const ctx = document.createElement("canvas").getContext("2d");
  if (!ctx) return none;
  ctx.font = `italic 100px ${TITLE_FONT}`;
  const m = ctx.measureText(word);
  const left = m.actualBoundingBoxLeft ?? 0;
  const right = m.actualBoundingBoxRight ?? m.width;
  const ink = Math.max(m.width, left + right);
  const size = ink > 0 ? Math.min(maxSize, (maxWidth / ink) * 100) : maxSize;
  // Move the visible ink, not the advance box, to the middle of the frame.
  const shift = ((m.width / 2 - (right - left) / 2) * size) / 100;
  return { size, shift };
};
const Title = ({ f }: { f: number }) => {
  let n = 0;
  const fits = [fitWord(TITLE[0], 780, 170), fitWord(TITLE[1], 520, 190)];
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 715, textAlign: "center" }}>
      {TITLE.map((word, wi) => (
        <div
          key={word}
          style={{
            fontFamily: TITLE_FONT,
            fontStyle: "italic",
            fontSize: fits[wi].size,
            transform: `translateX(${fits[wi].shift}px)`,
            lineHeight: 1.3,
            marginTop: wi === 0 ? 0 : 6,
            whiteSpace: "nowrap",
          }}
        >
          {word.split("").map((ch) => {
            const p = seg(f, 392 + n * 3, 410 + n * 3, out);
            n += 1;
            return (
              <span
                key={n}
                style={{
                  display: "inline-block",
                  opacity: p,
                  transform: `translateY(${(1 - p) * 30}px) scale(${0.85 + 0.15 * p})`,
                  filter: `blur(${(1 - p) * 8}px) drop-shadow(0 0 22px rgba(255,190,70,.55))`,
                  color: "#ffd56a",
                  textShadow: "0 -2px 0 #fff0b8, 0 3px 0 #b8741a, 0 6px 0 #8a4a12",
                }}
              >
                {ch}
              </span>
            );
          })}
        </div>
      ))}
      <div style={{ opacity: seg(f, 446, 470), transform: `translateY(${(1 - seg(f, 446, 470, out)) * 12}px)`, marginTop: 4, fontFamily: TITLE_FONT, fontStyle: "italic", fontSize: 52, lineHeight: 1.1, color: "#ffd56a", textShadow: "0 2px 0 #8a4a12, 0 0 18px rgba(255,190,70,.5)" }}>
        from
      </div>
      <div style={{ opacity: seg(f, 462, 490), transform: `translateY(${(1 - seg(f, 462, 490, out)) * 16}px)`, marginTop: 14, fontFamily: UI_FONT, color: "#ffe6b0" }}>
        <div style={{ fontSize: 34, letterSpacing: 7, textTransform: "uppercase" }}>College of Computer Studies</div>
        <div style={{ margin: "18px auto", width: 320, height: 2, background: `linear-gradient(90deg,transparent,${GOLD},transparent)` }} />
        <div style={{ fontSize: 26, letterSpacing: 6, textTransform: "uppercase", opacity: 0.9 }}>Danao Technological College</div>
      </div>
    </div>
  );
};

// ------------------------------------------------------------------- video
export const CcsLogoReveal = () => {
  const time = useCurrentFrame() / SLOW;
  const f = time < TRACE_LEN * 2 ? time / 2 : time - SKETCH_EXTRA;
  const blue = 1 - seg(f, 300, 336);
  const warm = seg(f, 316, 352);
  const flash = interpolate(f, [292, 312, 345], [0, 1, 0], clamp);
  // The logo rises into the greeting layout after the glow.
  const move = seg(f, 330, 400, out);
  const y = interpolate(move, [0, 1], [515, 110]);
  const scale = interpolate(move, [0, 1], [1, 0.68]);
  const zoom = 1 + 0.1 * seg(f, 0, 300, Easing.linear);
  const hum = interpolate(f, [0, 20, 570, 600], [0, 1, 1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: "#061a3c", opacity: hum > 0 ? 1 : 1 }}>
      <Audio src={staticFile("assets/audio/ccs-logo-reveal-slow-sketch.wav")} />
      {blue > 0 && (
        <AbsoluteFill style={{ opacity: blue }}>
          <Blueprint f={f} />
        </AbsoluteFill>
      )}
      {warm > 0 && (
        <AbsoluteFill style={{ opacity: warm }}>
          <Christmas f={f} />
        </AbsoluteFill>
      )}
      <div
        style={{
          position: "absolute",
          left: 90,
          top: y,
          width: LOGO_W,
          height: LOGO_H,
          transformOrigin: "50% 0%",
          transform: `scale(${scale * zoom})`,
          filter: `drop-shadow(0 ${30 * (1 - move) + 18}px ${30 + 20 * move}px rgba(0,0,0,.55)) drop-shadow(0 0 ${60 * warm}px rgba(255,170,60,.55))`,
        }}
      >
        <Logo3D f={f} />
      </div>
      {/* glow */}
      <AbsoluteFill
        style={{
          opacity: flash,
          background: "radial-gradient(circle at 50% 45%, #fffbe6 0%, rgba(255,214,120,.9) 28%, rgba(255,170,60,.35) 60%, transparent 85%)",
          mixBlendMode: "screen",
        }}
      />
      {f >= 380 && <Title f={f} />}
      <AbsoluteFill style={{ background: "#000", opacity: seg(f, 575, 600) }} />
    </AbsoluteFill>
  );
};
