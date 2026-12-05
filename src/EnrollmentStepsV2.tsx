// EnrollmentStepsV2: the same posted enrollment steps and narration as
// EnrollmentStepsDemo, as a 3:4 portrait transit-route story in orange,
// light orange and light red. Each step is a station on the student's line.
// Everything is timed in 30 fps units (see src/lib/timescale.tsx) and rendered
// at 60 fps; the voice lines are the same "steps.*" lines as V1.
import { Audio } from "@remotion/media";
import { useId } from "react";
import { AbsoluteFill, CalculateMetadataFunction, Easing, Img, interpolate, staticFile } from "remotion";
import { Seq, TimeScaleContext, useFrame } from "./lib/timescale";
import { enrollmentMapStops, enrollmentTiming, enrollmentV2Timing } from "./config/enrollment-timing";
import { enrollmentHand, enrollmentMove } from "./config/enrollment-motion";
import { clamp, font } from "./components/flow/shared";
import { Icon, LOGO } from "./components/promo2/ui";
import { VoiceClips, Voiceover, duck, loadVoice, speak } from "./components/promo2/Voice";
import { CampusLine, HEAD, Kind, NEW, OLD, Person, STEPS_FPS, Step, stepStretch } from "./EnrollmentStepsDemo";

export const V2_WIDTH = 1080;
export const V2_HEIGHT = 1440;

const ORANGE = "#FF7A1A";
const DEEP = "#E85D04";
const LORANGE = "#FFB066";
const PEACH = "#FFE6CC";
const CREAM = "#FFF7EE";
const RED = "#F26A5A";
const LRED = "#FFB3A8";
const RSOFT = "#FFDDD6";
const INK = "#3A1F12";
const SOFT = "#8C5E48";
const SCALE = STEPS_FPS / 30;
const MUSIC = 0.18;
const FOLDER = "assets/enrollment-v2-voiceover";
const AUDIO = "assets/audio/enrollment-v2-earshot";

const V2Sound = ({ at, sound, volume = 0.12 }: { at: number; sound: "paper" | "tap" | "payment" | "complete" | "reveal" | "settle"; volume?: number }) => (
  <Seq from={Math.round(at)} durationInFrames={60} layout="none">
    <Audio src={staticFile(`${AUDIO}/${sound}.wav`)} volume={volume} />
  </Seq>
);

const StepSounds = ({ kind, final, k }: { kind: Step["kind"]; final: boolean; k: number }) => {
  const w = (at: number) => Math.round(24 + (at - 24) * k);
  return <>
    {(kind === "submit" || kind === "copy") && <V2Sound at={w(38)} sound="paper" />}
    {(kind === "verify" || kind === "grades" || kind === "clearance" || kind === "clinic") && <V2Sound at={w(61)} sound="tap" volume={0.09} />}
    {kind === "pay" && <V2Sound at={w(72)} sound="payment" />}
    {final && <V2Sound at={w(94)} sound="complete" volume={0.18} />}
  </>;
};

// Extra effects for every scene (scripts/generate-enrollment-v2-sfx.py), kept
// light so they sit under the Earshot sounds above.
const FX_SECONDS = { coin: 0.7, success: 1, stamp: 0.3, ping1: 0.5, ping2: 0.5, ping3: 0.5, whoosh: 0.55, beep: 0.12, step: 0.1, scratch: 0.24, pop: 0.15, confetti: 0.7, swish: 0.2 };
type FxName = keyof typeof FX_SECONDS;

const Fx = ({ at, sound, volume = 0.2 }: { at: number; sound: FxName; volume?: number }) => (
  <Seq from={Math.max(0, Math.round(at))} durationInFrames={Math.ceil(FX_SECONDS[sound] * 30) + 2} layout="none">
    <Audio src={staticFile(`assets/audio/v2-${sound}.wav`)} volume={volume} />
  </Seq>
);

// The same beats as Station, in scene frames; `k` stretches them with the
// narration (see stepStretch).
const V2Sounds = ({ kind, final, frames, k }: { kind: Kind; final: boolean; frames: number; k: number }) => {
  const w = (at: number) => (at < 24 ? at : Math.round(24 + (at - 24) * k));
  const fx = (at: number, sound: FxName, volume?: number) => <Fx key={`${sound}${at}`} at={w(at)} sound={sound} volume={volume} />;
  return <>
    {[10, 16, 22, 28].map((at) => fx(at, "step", 0.1))}
    {fx(2, "whoosh", 0.1)}
    {kind === "pay" && <>{fx(50, "swish", 0.14)}{fx(76, "coin", 0.2)}{fx(88, "swish", 0.14)}{fx(84, "success", 0.16)}</>}
    {kind === "submit" && <>{fx(50, "swish", 0.14)}{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => fx(62 + i * 4, "pop", 0.05))}{fx(100, "success", 0.17)}</>}
    {kind === "clearance" && <>{fx(50, "swish", 0.14)}{fx(82, "stamp", 0.26)}{fx(86, "success", 0.16)}</>}
    {kind === "release" && <>{fx(62, "swish", 0.14)}{fx(98, "success", 0.17)}</>}
    {kind === "verify" && <>{fx(52, "ping1", 0.16)}{fx(66, "ping2", 0.16)}{fx(80, "ping3", 0.16)}{fx(90, "success", 0.17)}</>}
    {kind === "clinic" && <>{[44, 58, 72, 86].map((at) => fx(at, "beep", 0.12))}{fx(96, "success", 0.17)}</>}
    {kind === "copy" && <>{[0, 1, 2, 3].map((i) => fx(32 + i * 17, "scratch", 0.16))}{fx(104, "swish", 0.14)}{fx(112, "success", 0.17)}</>}
    {kind === "grades" && <>{fx(40, "swish", 0.12)}{[44, 58, 72, 86].map((at, i) => fx(at, i % 2 ? "ping2" : "ping1", 0.14))}{fx(96, "success", 0.17)}</>}
    {kind === "advise" && <>{fx(38, "pop", 0.16)}{fx(64, "pop", 0.16)}{fx(96, "success", 0.17)}</>}
    {final && fx(98, "confetti", 0.22)}
    <Fx at={frames - 16} sound="whoosh" volume={0.12} />
  </>;
};

const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const prog = (f: number, from: number, to: number) => interpolate(f, [from, to], [0, 1], { ...clamp, easing: ease });
const pop = (f: number, at: number) => interpolate(f, [at, at + 14], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.44, 1) });

const theme = (old: boolean) => (old ? { accent: RED, light: LRED, soft: RSOFT, tint: "#FFE9E4" } : { accent: ORANGE, light: LORANGE, soft: PEACH, tint: "#FFEFD9" });

// ---------- shared pieces ----------

const Backdrop = ({ old = false, f }: { old?: boolean; f: number }) => {
  const t = theme(old);
  const id = useId().replace(/\W/g, "");
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${CREAM} 0%, ${t.tint} 100%)` }}>
      <svg width={V2_WIDTH} height={V2_HEIGHT} style={{ position: "absolute" }}>
        <defs>
          <radialGradient id={`${id}a`}><stop offset="0" stopColor={t.light} stopOpacity="0.55" /><stop offset="1" stopColor={t.light} stopOpacity="0" /></radialGradient>
          <pattern id={`${id}d`} width="36" height="36" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="2" fill={t.accent} opacity="0.16" /></pattern>
          <linearGradient id={`${id}m`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
          <mask id={`${id}k`}><rect width={V2_WIDTH} height={560} fill={`url(#${id}m)`} /></mask>
        </defs>
        <circle cx={900 + Math.sin(f / 90) * 24} cy={150 + Math.cos(f / 110) * 18} r={460} fill={`url(#${id}a)`} />
        <circle cx={80 - Math.sin(f / 100) * 20} cy={1280} r={420} fill={`url(#${id}a)`} />
        <rect width={V2_WIDTH} height={560} fill={`url(#${id}d)`} mask={`url(#${id}k)`} />
      </svg>
    </AbsoluteFill>
  );
};

// A ripple that punches out from a point (the route dot at the bottom, or
// the bottom centre between sections), covers the scene and then opens at the
// next point.
const SceneWipe = ({ frame, frames, old = false, from = [540, V2_HEIGHT] }: { frame: number; frames: number; old?: boolean; from?: [number, number] }) => {
  const cover = frame < 14 ? 1 - enrollmentMove(frame, 0, 14).progress : frame >= frames - 14 ? enrollmentMove(frame, frames - 14, frames - 1).progress : 0;
  if (cover <= 0.001) return null;
  const r = cover * 2000;
  const at = `${from[0]}px ${from[1]}px`;
  return <>
    <AbsoluteFill style={{ background: old ? LRED : LORANGE, clipPath: `circle(${r + 46 * Math.min(1, cover * 3)}px at ${at})`, pointerEvents: "none" }} />
    <AbsoluteFill style={{ background: old ? RED : ORANGE, clipPath: `circle(${r}px at ${at})`, pointerEvents: "none" }} />
  </>;
};

const DocO = ({ x, y, r = 0, s = 1, accent = ORANGE }: { x: number; y: number; r?: number; s?: number; accent?: string }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-42} y={-56} width={84} height={112} rx={10} fill="#fff" stroke={accent} strokeWidth={4} />
    <rect x={-26} y={-34} width={52} height={7} rx={3.5} fill={accent} />
    <rect x={-26} y={-16} width={40} height={7} rx={3.5} fill={PEACH} />
    <rect x={-26} y={2} width={46} height={7} rx={3.5} fill={PEACH} />
    <rect x={-26} y={22} width={22} height={14} rx={4} fill={LORANGE} />
  </g>
);

const Peso = ({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-56} y={-30} width={112} height={60} rx={10} fill="#FFF1D6" stroke={ORANGE} strokeWidth={4} />
    <circle r={19} fill={ORANGE} />
    <text y={9} textAnchor="middle" fontSize={26} fontWeight={800} fill="#fff">₱</text>
  </g>
);

const Receipt = ({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d="M-34 -52 H34 V50 L26 44 L17 50 L9 44 L0 50 L-9 44 L-17 50 L-26 44 L-34 50Z" fill="#fff" stroke={ORANGE} strokeWidth={4} strokeLinejoin="round" />
    <rect x={-20} y={-34} width={40} height={7} rx={3.5} fill={ORANGE} />
    <rect x={-20} y={-16} width={30} height={7} rx={3.5} fill={PEACH} />
    <path d="M-14 12 L-4 22 L16 0" stroke={ORANGE} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const Tick = ({ x, y, p, accent = ORANGE, r = 38 }: { x: number; y: number; p: number; accent?: string; r?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${p})`}>
    <circle r={r} fill={accent} />
    <path d={`M${-r * 0.44} ${r * 0.05} L${-r * 0.13} ${r * 0.36} L${r * 0.5} ${-r * 0.32}`} stroke="#fff" strokeWidth={r * 0.24} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const Confetti = ({ x, y, f, at }: { x: number; y: number; f: number; at: number }) => {
  const t = prog(f, at, at + 26);
  return <g opacity={1 - prog(f, at + 22, at + 40)}>
    {Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2 + 0.3;
      const d = 40 + (i % 3) * 34;
      return <rect key={i} x={x + Math.cos(a) * d * t - 6} y={y + Math.sin(a) * d * t + t * t * 30 - 6} width={12} height={12} rx={3} fill={[ORANGE, LORANGE, RED, LRED][i % 4]} transform={`rotate(${i * 40 + t * 120} ${x + Math.cos(a) * d * t} ${y + Math.sin(a) * d * t})`} opacity={t > 0 ? 1 : 0} />;
    })}
  </g>;
};

// ---------- stations ----------

const FLOOR = 566;

const Station = ({ step, f, old, final }: { step: Step; f: number; old: boolean; final: boolean }) => {
  const { accent, light, soft } = theme(old);
  const skin = old ? 2 : 0;
  const arrive = enrollmentMove(f, 8, 30);
  const gesture = prog(f, 32, 48) * (1 - prog(f, 78, 98));
  const sx = -80 + 410 * arrive.progress;
  const reach = step.kind === "clearance" || step.kind === "verify" ? gesture * 0.5 : gesture * 0.6;
  const hand = enrollmentHand(reach, old);
  const hx = sx + hand.x * 0.9;
  const hy = FLOOR + hand.y * 0.9 - 6;
  const nod = Math.sin(prog(f, 84, 108) * Math.PI);
  const happy = f > 96;
  const student = (
    <g opacity={prog(f, 8, 18)}>
      <Person x={sx} y={FLOOR} s={0.9} f={f} gait={arrive.progress * 410 / 20} walk={arrive.walk} skin={skin} shirt={0} look={0.8} reach={reach} nod={nod} happy={happy} />
    </g>
  );
  const holding = f >= 24 && f < 50;
  const fly = (a: number, b: number, from: [number, number], to: [number, number], arc = 70) => {
    const t = enrollmentMove(f, a, b).progress;
    return { x: from[0] + (to[0] - from[0]) * t, y: from[1] + (to[1] - from[1]) * t - Math.sin(t * Math.PI) * arc, t };
  };
  const window = step.window;
  const sign = (cx: number) => (
    <g opacity={prog(f, 0, 16)}>
      <path d={`M${cx} 0 V74`} stroke={accent} strokeWidth={6} />
      {window ? (
        <g transform={`translate(${cx - 150} 74)`}>
          <rect width={300} height={84} rx={24} fill="#fff" stroke={accent} strokeWidth={5} />
          <circle cx={46} cy={42} r={26} fill={soft} />
          <g transform="translate(30 26)"><Icon name={step.icon} size={32} color={accent} /></g>
          <text x={86} y={55} fontSize={34} fontWeight={800} fill={accent} letterSpacing={1}>{window.toUpperCase()}</text>
        </g>
      ) : (
        <g transform={`translate(${cx - 48} 74)`}>
          <circle cx={48} cy={48} r={48} fill="#fff" stroke={accent} strokeWidth={5} />
          <g transform="translate(24 24)"><Icon name={step.icon} size={48} color={accent} /></g>
        </g>
      )}
    </g>
  );
  const counter = (staffShirt: number, female: boolean) => (
    <>
      <g opacity={prog(f, 0, 18)}>
        <Person x={770} y={FLOOR + 8} s={0.9} f={f} skin={1} shirt={staffShirt} headset accent={accent} look={-0.7} flip nod={Math.sin(prog(f, 36, 56) * Math.PI) + nod} reach={female ? gesture * 0.4 : gesture * 0.5} />
      </g>
      <g opacity={prog(f, 0, 16)}>
        <rect x={580} y={430} width={350} height={146} rx={22} fill={DEEP} />
        <rect x={564} y={412} width={382} height={34} rx={17} fill={light} />
      </g>
    </>
  );
  const counterTop: [number, number] = [700, 398];

  switch (step.kind) {
    case "pay": {
      const bill = fly(50, 76, [hx + 30, hy - 10], counterTop, 60);
      const back = fly(88, 112, [760, 392], [hx + 36, hy - 14], 60);
      return <>
        {sign(760)}{counter(1, true)}{student}
        {f >= 24 && f < 50 && <Peso x={hx + 34} y={hy - 12} r={-8} s={0.8} />}
        {f >= 50 && f < 80 && <Peso x={bill.x} y={bill.y} r={-8 + bill.t * 8} s={0.8} />}
        {f >= 76 && f < 88 && <Peso x={counterTop[0]} y={counterTop[1] - 6} s={0.8} />}
        {f >= 88 && <Receipt x={back.x} y={back.y} r={-6 * back.t} s={0.8 + 0.2 * (1 - back.t)} />}
        <Tick x={520} y={330} p={pop(f, 84)} accent={accent} />
        {final && <Confetti x={700} y={260} f={f} at={96} />}
      </>;
    }
    case "submit":
    case "clearance": {
      const doc = fly(50, 76, [hx + 34, hy - 20], counterTop, 70);
      const bar = prog(f, 78, 100);
      return <>
        {sign(760)}{counter(0, false)}{student}
        {holding && <DocO x={hx + 34} y={hy - 20} r={-8} s={0.8} accent={accent} />}
        {f >= 50 && f < 80 && <DocO x={doc.x} y={doc.y} r={-8 + doc.t * 8} s={0.8 - 0.1 * doc.t} accent={accent} />}
        {f >= 76 && f < 104 && <DocO x={700} y={380} s={0.7} accent={accent} />}
        {step.kind === "submit" && <g opacity={prog(f, 60, 76)}>
          <rect x={780} y={354} width={120} height={72} rx={8} fill="#fff" stroke={accent} strokeWidth={4} />
          <rect x={794} y={398} width={92} height={10} rx={5} fill={PEACH} />
          <rect x={794} y={398} width={92 * bar} height={10} rx={5} fill={accent} />
          <rect x={800} y={370} width={50} height={7} rx={3.5} fill={light} />
          <path d="M770 430 H910 L900 438 H780Z" fill={light} />
        </g>}
        {step.kind === "clearance" && <g transform={`translate(700 ${348 - Math.sin(prog(f, 76, 88) * Math.PI) * 26})`} opacity={prog(f, 70, 78) * (1 - prog(f, 100, 110))}>
          <rect x={-26} y={-34} width={52} height={22} rx={6} fill={accent} /><rect x={-14} y={-12} width={28} height={30} rx={5} fill={DEEP} />
        </g>}
        <Tick x={520} y={330} p={pop(f, 86)} accent={accent} />
        {final && <Confetti x={700} y={260} f={f} at={96} />}
      </>;
    }
    case "release": {
      const doc = fly(62, 94, [700, 388], [hx + 34, hy - 20], 60);
      return <>
        {sign(760)}{counter(final ? 0 : 1, !final)}{student}
        {f >= 40 && f < 62 && <DocO x={700} y={376} s={0.8} accent={accent} />}
        {f >= 62 && <DocO x={doc.x} y={doc.y} r={-8 * doc.t} s={0.7 + 0.1 * doc.t} accent={accent} />}
        <Tick x={520} y={330} p={pop(f, 98)} accent={accent} />
        {final && <Confetti x={520} y={300} f={f} at={100} />}
      </>;
    }
    case "verify": {
      const rows = [52, 66, 80];
      return <>
        {student}
        <g opacity={prog(f, 4, 20)}>
          <rect x={560} y={130} width={400} height={360} rx={30} fill="#fff" stroke={accent} strokeWidth={5} />
          <circle cx={620} cy={190} r={32} fill={soft} />
          <g transform="translate(603 173)"><Icon name={step.icon} size={34} color={accent} /></g>
          <rect x={672} y={176} width={180} height={16} rx={8} fill={light} />
          {rows.map((at, i) => <g key={i}>
            <rect x={596} y={246 + i * 76} width={44} height={44} rx={12} fill="#fff" stroke={light} strokeWidth={4} />
            <path d={`M${606} ${268 + i * 76} l9 10 l17 -20`} fill="none" stroke={accent} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={60} strokeDashoffset={60 * (1 - prog(f, at, at + 10))} />
            <rect x={666} y={258 + i * 76} width={220 - i * 30} height={16} rx={8} fill={PEACH} />
          </g>)}
        </g>
        {holding && <DocO x={hx + 34} y={hy - 20} r={-8} s={0.8} accent={accent} />}
        {f >= 50 && <g opacity={1 - prog(f, 84, 98)}><DocO x={hx + 34} y={hy - 20} r={-8} s={0.8} accent={accent} /></g>}
        <Tick x={880} y={470} p={pop(f, 90)} accent={accent} r={44} />
      </>;
    }
    case "clinic": {
      const ecg = "M0 40 H40 L52 40 L62 8 L76 72 L88 24 L100 40 H160 L172 40 L182 8 L196 72 L208 24 L220 40 H260";
      return <>
        {student}
        <g opacity={prog(f, 4, 20)}>
          <circle cx={900} cy={150} r={54} fill={accent} /><path d="M900 124 V176 M874 150 H926" stroke="#fff" strokeWidth={22} strokeLinecap="round" />
          <rect x={540} y={150} width={290} height={170} rx={26} fill="#fff" stroke={accent} strokeWidth={5} />
          <g transform="translate(556 190)"><path d={ecg} pathLength={1} fill="none" stroke={PEACH} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" transform="scale(1.04 1)" />
            <path d={ecg} pathLength={1} fill="none" stroke={accent} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - prog(f, 40, 96)} transform="scale(1.04 1)" /></g>
          <g transform={`translate(786 172) scale(${1 + Math.sin(f / 5) * 0.08})`}><path d="M0 12 C-18 -4 -8 -18 0 -8 C8 -18 18 -4 0 12Z" fill={RED} /></g>
        </g>
        <g opacity={prog(f, 0, 18)}><Person x={860} y={FLOOR + 6} s={0.9} f={f} skin={1} shirt={1} staff look={-0.8} flip nod={Math.sin(prog(f, 36, 60) * Math.PI) + nod} reach={gesture * 0.6} /></g>
        <Tick x={640} y={410} p={pop(f, 96)} accent={accent} r={42} />
      </>;
    }
    case "copy": {
      const rows = [0, 1, 2, 3].map((i) => prog(f, 30 + i * 17, 44 + i * 17));
      const row = Math.min(3, Math.max(0, Math.floor((f - 30) / 17)));
      const penX = 646 + rows[row] * 230 - row * 10;
      const penY = 500 + row * 15 + Math.sin(f * 1.3) * 1.5 * (rows[row] > 0 && rows[row] < 1 ? 1 : 0);
      const wavy = "q 5 -7 10 0" + " t 10 0".repeat(22);
      const done = prog(f, 104, 128);
      return <>
        {student}
        <g opacity={prog(f, 0, 18)}>
          <rect x={570} y={530} width={400} height={50} rx={20} fill={DEEP} />
          <DocO x={640} y={448} s={1.25} r={-4} accent={accent} />
        </g>
        <g opacity={1 - done}>
          <polygon points="700,490 960,490 990,545 672,545" fill="#fff" stroke={light} strokeWidth={3} strokeLinejoin="round" />
          {rows.map((r, i) => <path key={i} d={`M${712 + (i % 2) * 4 - i * 8} ${506 + i * 13} ${wavy}`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - r} fill="none" stroke={accent} strokeWidth={3} strokeLinecap="round" opacity={r > 0 ? 1 : 0} />)}
        </g>
        <g opacity={prog(f, 26, 34) * (1 - prog(f, 96, 104))} transform={`translate(${penX + 60} ${penY}) rotate(-52)`}>
          <rect x={-5} y={-62} width={10} height={54} rx={4} fill={LORANGE} stroke={INK} strokeWidth={2} />
          <path d="M-5 -8 L0 6 L5 -8Z" fill="#F3D7B5" stroke={INK} strokeWidth={2} strokeLinejoin="round" /><path d="M-1.5 0 L0 6 L1.5 0Z" fill={INK} />
        </g>
        <g opacity={done} transform={`translate(${(1 - done) * 120} ${(1 - done) * 120})`}><DocO x={560} y={380} s={0.9} r={6} accent={accent} /></g>
        <Tick x={880} y={400} p={pop(f, 112)} accent={accent} />
      </>;
    }
    case "grades": {
      const rows = [44, 58, 72, 86];
      const scan = prog(f, 40, 92);
      return <>
        {student}
        <g opacity={prog(f, 4, 20)}>
          <rect x={530} y={120} width={400} height={380} rx={30} fill="#fff" stroke={accent} strokeWidth={5} />
          <rect x={554} y={146} width={352} height={46} rx={14} fill={soft} /><rect x={570} y={162} width={110} height={14} rx={7} fill={accent} />
          {["1.25", "1.5", "1.75", "1.25"].map((g, i) => <g key={i} opacity={prog(f, rows[i], rows[i] + 10)}>
            <rect x={570} y={222 + i * 66} width={190 - i * 14} height={14} rx={7} fill={PEACH} />
            <text x={890} y={238 + i * 66} textAnchor="end" fontSize={38} fontWeight={800} fill={accent}>{g}</text>
          </g>)}
          <g transform={`translate(${680 + Math.sin(scan * Math.PI) * 30} ${230 + scan * 200})`} opacity={prog(f, 36, 44) * (1 - prog(f, 92, 100))}>
            <circle r={34} fill="rgba(255,255,255,.35)" stroke={accent} strokeWidth={7} /><path d="M24 24 L52 52" stroke={accent} strokeWidth={9} strokeLinecap="round" />
          </g>
        </g>
        <Tick x={890} y={470} p={pop(f, 96)} accent={accent} r={44} />
      </>;
    }
    default: {
      // advise
      const you = prog(f, 38, 46) * (1 - prog(f, 62, 68));
      const them = prog(f, 64, 72) * (1 - prog(f, 90, 98));
      return <>
        {student}
        <g opacity={prog(f, 0, 18)}><Person x={800} y={FLOOR + 6} s={0.9} f={f} skin={1} shirt={1} staff look={-0.8} flip nod={Math.sin(prog(f, 64, 90) * Math.PI) + nod} reach={gesture * 0.5} />
          <rect x={650} y={450} width={290} height={126} rx={20} fill={DEEP} /><rect x={636} y={434} width={318} height={30} rx={15} fill={light} /></g>
        <g opacity={you} transform={`translate(380 84) scale(${0.8 + you * 0.2})`}>
          <rect width={170} height={96} rx={28} fill="#fff" stroke={accent} strokeWidth={5} /><path d="M40 96 L26 126 L70 96Z" fill="#fff" stroke={accent} strokeWidth={5} strokeLinejoin="round" /><rect x={34} y={32} width={102} height={12} rx={6} fill={PEACH} /><rect x={34} y={54} width={66} height={12} rx={6} fill={PEACH} />
        </g>
        <g opacity={them} transform={`translate(690 100) scale(${0.8 + them * 0.2})`}>
          <rect width={200} height={96} rx={28} fill={accent} /><path d="M130 96 L148 124 L96 96Z" fill={accent} />
          <path d="M56 50 L88 74 L146 22" stroke="#fff" strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <Tick x={560} y={420} p={pop(f, 96)} accent={accent} r={42} />
      </>;
    }
  }
};

// ---------- scenes ----------

const StepScene = ({ step, n, of, per, talk, old }: { step: Step; n: number; of: number; per: number; talk: number; old: boolean }) => {
  const now = useFrame();
  const k = stepStretch(talk);
  const f = now < 24 ? now : 24 + (now - 24) / k;
  const final = n === of;
  const { accent, soft, light } = theme(old);
  const camera = enrollmentMove(now, 24, per - 24).progress;
  return (
    <AbsoluteFill style={{ fontFamily: font, color: INK }}>
      <Backdrop old={old} f={now} />
      <div style={{ position: "absolute", left: 70, top: 96, fontSize: 28, fontWeight: 800, letterSpacing: 5, color: accent, opacity: prog(f, 4, 18) }}>{old ? "OLD STUDENTS" : "NEW STUDENTS"} · STOP {n} OF {of}</div>
      <div style={{ position: "absolute", left: 70, top: 170, width: 900, opacity: prog(f, 8, 24), translate: `0 ${(1 - prog(f, 8, 26)) * 30}px` }}>
        <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2.5 }}>{HEAD[step.title] ?? step.title}</div>
        {step.window && <div style={{ display: "inline-block", marginTop: 30, padding: "12px 30px", borderRadius: 999, background: soft, color: accent, fontSize: 36, fontWeight: 800, border: `3px solid ${light}` }}>{step.window}</div>}
      </div>
      <div style={{ position: "absolute", left: 40, top: 520, width: 1000, height: 640, borderRadius: 56, background: soft, overflow: "hidden", boxShadow: "0 30px 60px rgba(180,80,20,.16)", opacity: prog(f, 0, 14) }}>
        <svg viewBox="0 0 1000 640" width={1000} height={640} style={{ position: "absolute" }}>
          <rect y={FLOOR} width={1000} height={80} fill="rgba(255,255,255,.55)" />
          <path d={`M0 ${FLOOR} H1000`} stroke={light} strokeWidth={4} />
          <g transform={`translate(540 ${FLOOR}) scale(${1.08 + camera * 0.03}) translate(-540 ${-FLOOR})`}>
            <Station step={step} f={f} old={old} final={final} />
          </g>
        </svg>
      </div>
      <StepSounds kind={step.kind} final={final} k={k} />
      <V2Sounds kind={step.kind} final={final} frames={per} k={k} />
    </AbsoluteFill>
  );
};

const Track = ({ steps, timing, old, voice }: { steps: Step[]; timing: ReturnType<typeof enrollmentTiming>["newSteps"]; old: boolean; voice: VoiceClips }) => {
  const f = useFrame();
  const { accent, light } = theme(old);
  const start = timing[0].from;
  const found = timing.findIndex((slot) => f < slot.from - start + slot.frames);
  const active = found < 0 ? steps.length - 1 : found;
  const local = f - (timing[active].from - start);
  const pos = active > 0 ? active - 1 + prog(local, 0, 20) : 0;
  const x0 = 120;
  const x1 = 960;
  const at = (i: number) => x0 + (i * (x1 - x0)) / (steps.length - 1);
  const y = 1296;
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      {steps.map((step, i) => (
        <Seq key={i} from={timing[i].from - start} durationInFrames={timing[i].frames} layout="none">
          <StepScene step={step} n={i + 1} of={steps.length} per={timing[i].frames} talk={Math.ceil((voice[timing[i].key]?.seconds ?? 0) * 30)} old={old} />
        </Seq>
      ))}
      <svg width={V2_WIDTH} height={V2_HEIGHT} style={{ position: "absolute", pointerEvents: "none" }}>
        <rect x={40} y={y - 56} width={1000} height={112} rx={36} fill="#fff" opacity={0.9} />
        <line x1={x0} x2={x1} y1={y} y2={y} stroke={RSOFT} strokeWidth={12} strokeLinecap="round" />
        <line x1={x0} x2={at(pos)} y1={y} y2={y} stroke={accent} strokeWidth={12} strokeLinecap="round" />
        {steps.map((_, i) => <g key={i}>
          {i === active && <circle cx={at(i)} cy={y} r={34 + Math.sin(f / 6) * 2} fill={accent} opacity={0.16} />}
          <circle cx={at(i)} cy={y} r={i === active ? 24 : 18} fill={i === active ? accent : i < active ? light : "#fff"} stroke={i <= active ? "none" : light} strokeWidth={4} />
          {steps.length < 8 || i === active ? <text x={at(i)} y={y + 9} textAnchor="middle" fontSize={24} fontWeight={800} fill={i === active || i < active ? "#fff" : SOFT}>{i + 1}</text> : null}
        </g>)}
      </svg>
      <SceneWipe frame={local} frames={timing[active].frames} old={old} from={[at(active), y]} />
    </AbsoluteFill>
  );
};

// A vertical transit line: the route is drawn stop by stop as the narration
// introduces the path.
const RouteScene = ({ title, steps, old, frames }: { title: string; steps: Step[]; old: boolean; frames: number }) => {
  const f = useFrame();
  const { accent, soft, light } = theme(old);
  const n = steps.length;
  const stops = enrollmentMapStops(frames, n);
  const top = 440;
  const gap = (1260 - top) / (n - 1);
  const yOf = (i: number) => top + i * gap;
  const idx = interpolate(f, stops, stops.map((_, i) => i), { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  const ty = top + idx * gap;
  const arrival = Math.max(...stops.map((at) => Math.sin(interpolate(f, [at, at + 12], [0, Math.PI], clamp))));
  const big = n <= 6;
  return (
    <AbsoluteFill style={{ fontFamily: font, color: INK }}>
      <Backdrop old={old} f={f} />
      <div style={{ position: "absolute", left: 70, top: 110, opacity: prog(f, 0, 14), translate: `0 ${(1 - prog(f, 0, 16)) * 24}px` }}>
        <div style={{ display: "inline-block", padding: "10px 28px", borderRadius: 999, background: accent, color: "#fff", fontSize: 28, fontWeight: 800, letterSpacing: 3 }}>{title.toUpperCase()}</div>
        <div style={{ fontSize: 108, fontWeight: 800, letterSpacing: -3, lineHeight: 1.05, marginTop: 28 }}>Your route</div>
      </div>
      <svg width={V2_WIDTH} height={V2_HEIGHT} style={{ position: "absolute" }}>
        <line x1={170} x2={170} y1={top} y2={yOf(n - 1)} stroke={soft} strokeWidth={26} strokeLinecap="round" />
        <line x1={170} x2={170} y1={top} y2={ty} stroke={accent} strokeWidth={26} strokeLinecap="round" />
        {steps.map((step, i) => {
          const shown = prog(f, stops[i] - 8, stops[i] + 8);
          const ripple = prog(f, stops[i], stops[i] + 18);
          const passed = idx >= i - 0.02;
          return <g key={i} opacity={0.35 + 0.65 * shown}>
            <circle cx={170} cy={yOf(i)} r={38 + ripple * 34} fill="none" stroke={accent} strokeWidth={5 * (1 - ripple)} opacity={f >= stops[i] ? (1 - ripple) * 0.5 : 0} />
            <circle cx={170} cy={yOf(i)} r={passed ? 36 : 30} fill={passed ? accent : "#fff"} stroke={passed ? "#fff" : light} strokeWidth={6} />
            <text x={170} y={yOf(i) + 12} textAnchor="middle" fontSize={34} fontWeight={800} fill={passed ? "#fff" : SOFT}>{i + 1}</text>
            <g transform={`translate(${(1 - shown) * 18} 0)`}>
            <text x={250} y={yOf(i) + (step.window ? (big ? -2 : -4) : 12)} fontSize={big ? 56 : 44} fontWeight={800} fill={INK}>{HEAD[step.title] ?? step.title}</text>
            {step.window && <g transform={`translate(250 ${yOf(i) + (big ? 14 : 10)})`}>
              <rect width={big ? 170 : 150} height={big ? 44 : 38} rx={22} fill={soft} stroke={light} strokeWidth={3} />
              <text x={big ? 85 : 75} y={big ? 31 : 27} textAnchor="middle" fontSize={big ? 26 : 22} fontWeight={800} fill={accent}>{step.window}</text>
            </g>}
            </g>
          </g>;
        })}
        <g transform={`translate(170 ${ty}) scale(${1 + arrival * 0.08})`}>
          <circle r={58 + Math.sin(f / 5) * 4} fill={accent} opacity={0.18} />
          <circle r={44} fill={accent} stroke="#fff" strokeWidth={8} />
          <path d="M-10 -16 L16 0 L-10 16Z" fill="#fff" transform="rotate(90)" />
        </g>
      </svg>
      <V2Sound at={30} sound="reveal" volume={0.12} />
      <Fx at={4} sound="whoosh" volume={0.12} />
      <Fx at={frames - 16} sound="whoosh" volume={0.12} />
      {stops.map((at, i) => <V2Sound key={i} at={at - 2} sound="tap" volume={0.12} />)}
      <SceneWipe frame={f} frames={frames} old={old} />
    </AbsoluteFill>
  );
};

const Title = ({ frames }: { frames: number }) => {
  const f = useFrame();
  const move = enrollmentMove(f, 0, 42);
  const girl = enrollmentMove(f, 6, 48);
  const reveal = prog(f, 72, 96);
  const rise = enrollmentMove(f, 0, 70).progress;
  return (
    <AbsoluteFill style={{ fontFamily: font, color: INK }}>
      <Backdrop f={f} />
      <V2Sound at={80} sound="reveal" volume={0.1} />
      {[6, 12, 18, 24, 30, 36].map((at) => <Fx key={at} at={at} sound="step" volume={0.09} />)}
      <Fx at={4} sound="whoosh" volume={0.12} />
      <Fx at={frames - 16} sound="whoosh" volume={0.12} />
      {[110, 122].map((at) => <V2Sound key={at} at={at} sound="settle" volume={0.14} />)}
      <svg width={V2_WIDTH} height={V2_HEIGHT} style={{ position: "absolute" }}>
        <circle cx={540} cy={1180 - rise * 150} r={470} fill={ORANGE} opacity={0.9} />
        <circle cx={540} cy={1180 - rise * 150} r={470} fill="none" stroke={LORANGE} strokeWidth={30} opacity={0.5} />
        <g transform="translate(120 800) scale(0.78)" opacity={prog(f, 10, 40)}><CampusLine c="#fff" w={6} /></g>
        <path d="M0 1340 H1080" stroke={DEEP} strokeWidth={0} />
        <rect y={1340} width={1080} height={100} fill={DEEP} />
        <Person x={420 + (1 - move.progress) * 300} y={1360} s={1.05} f={f} gait={move.progress * 300 / 24} skin={0} shirt={0} walk={move.walk} flip turn={1} />
        <Person x={650 + (1 - girl.progress) * 300} y={1360} s={1} f={f + 9} gait={girl.progress * 300 / 24} skin={2} shirt={0} walk={girl.walk} flip turn={1} />
      </svg>
      <div style={{ position: "absolute", left: 70, top: 84, display: "flex", alignItems: "center", gap: 20 }}>
        <Img src={staticFile(LOGO)} style={{ width: 70, height: 70, background: "#fff", borderRadius: "50%", padding: 5 }} />
        <div style={{ fontSize: 24, letterSpacing: 2, fontWeight: 800, color: DEEP }}>DANAO TECHNOLOGICAL COLLEGE</div>
      </div>
      <div style={{ position: "absolute", left: 70, top: 250, width: 940, opacity: 1 - reveal, translate: `0 ${-reveal * 30}px` }}>
        <div style={{ color: ORANGE, fontSize: 30, fontWeight: 800, letterSpacing: 5 }}>ENROLLMENT DAY</div>
        <div style={{ fontSize: 150, lineHeight: 1.02, fontWeight: 800, letterSpacing: -5, marginTop: 24 }}>Where do<br />I start?</div>
      </div>
      <div style={{ position: "absolute", left: 70, top: 250, width: 940, opacity: reveal, translate: `0 ${(1 - reveal) * 40}px` }}>
        <div style={{ fontSize: 112, lineHeight: 1.04, fontWeight: 800, letterSpacing: -3.5 }}>Follow your<br />enrollment<br />path.</div>
        <div style={{ marginTop: 44, display: "grid", gap: 18, width: 640 }}>
          {([["New students", 6, ORANGE], ["Old students", 9, RED]] as const).map(([text, count, c], i) => {
            const t = prog(f, 98 + i * 12, 116 + i * 12);
            return <div key={text} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 28px", borderRadius: 24, background: "#fff", borderLeft: `12px solid ${c}`, boxShadow: "0 14px 34px rgba(180,80,20,.18)", opacity: t, translate: `0 ${(1 - t) * 22}px` }}>
              <div style={{ fontSize: 38, fontWeight: 800, color: c }}>{text}</div>
              <div style={{ padding: "8px 16px", borderRadius: 12, background: PEACH, color: INK, fontSize: 24, fontWeight: 800 }}>{count} STEPS</div>
            </div>;
          })}
        </div>
      </div>
      <SceneWipe frame={f} frames={frames} />
    </AbsoluteFill>
  );
};

const CLOSE_LINE = "That's the whole route. Six stops for new students, nine for old students. See you at enrollment.";

const Closing = ({ frames, talk }: { frames: number; talk: number }) => {
  const f = useFrame();
  const spoken = talk > 0 ? talk : 130;
  const at = (phrase: string) => 18 + spoken * (CLOSE_LINE.indexOf(phrase) / CLOSE_LINE.length) - 8;
  const newAt = at("Six stops");
  const oldAt = at("nine for old");
  const out = prog(f, newAt - 14, newAt + 4);
  const card = (title: string, steps: Step[], from: number, old: boolean) => {
    const { accent, soft } = theme(old);
    const t = prog(f, from, from + 22);
    return <div style={{ padding: "28px 34px", background: "#fff", borderRadius: 30, borderLeft: `14px solid ${accent}`, boxShadow: "0 16px 38px rgba(180,80,20,.18)", opacity: t, translate: `0 ${(1 - t) * 24}px` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 20 }}>
        <div style={{ fontSize: 42, fontWeight: 800, color: accent }}>{title}</div>
        <div style={{ padding: "8px 16px", borderRadius: 12, background: PEACH, color: INK, fontSize: 24, fontWeight: 800 }}>{steps.length} STEPS</div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {steps.map((step, i) => <span key={i} style={{ width: 64, height: 64, borderRadius: "50%", background: step.window ? accent : soft, color: step.window ? "#fff" : accent, display: "grid", placeItems: "center", fontSize: 30, fontWeight: 800, scale: String(pop(f, from + 10 + i * 4)) }}>{i + 1}</span>)}
      </div>
    </div>;
  };
  return (
    <AbsoluteFill style={{ fontFamily: font, color: INK }}>
      <Backdrop f={f} />
      <V2Sound at={28} sound="complete" volume={0.14} />
      <Fx at={2} sound="whoosh" volume={0.12} />
      <Fx at={Math.round(oldAt) + 24} sound="confetti" volume={0.2} />
      {[newAt + 12, oldAt + 12].map((at, i) => <V2Sound key={i} at={at} sound="settle" volume={0.12} />)}
      <svg width={V2_WIDTH} height={V2_HEIGHT} style={{ position: "absolute" }}>
        <g transform="translate(110 840) scale(0.8)" opacity={prog(f, newAt, newAt + 36)}><CampusLine c={SOFT} w={5} /></g>
        <rect y={1340} width={1080} height={100} fill={DEEP} />
        <Person x={170} y={1360} s={0.95} f={f} skin={0} shirt={0} wave={prog(f, 0, 16) * (1 - prog(f, newAt - 30, newAt))} happy />
        <Person x={910} y={1360} s={0.9} f={f} skin={2} shirt={0} wave={prog(f, 6, 22) * (1 - prog(f, newAt - 24, newAt + 6))} happy flip />
      </svg>
      <div style={{ position: "absolute", left: 70, top: 230, width: 940, opacity: 1 - out }}>
        <div style={{ fontSize: 132, fontWeight: 800, lineHeight: 1.04, letterSpacing: -4 }}>Study loads<br />in hand.</div>
      </div>
      <svg width={V2_WIDTH} height={V2_HEIGHT} style={{ position: "absolute", opacity: 1 - out }}>
        <DocO x={540} y={810} s={3 * pop(f, 8)} r={-4} />
        <Tick x={700} y={930} p={pop(f, 30) * 1.4} />
      </svg>
      <div style={{ position: "absolute", left: 70, top: 96, opacity: prog(f, newAt - 4, newAt + 14) }}>
        <div style={{ fontSize: 88, fontWeight: 800, letterSpacing: -2.5, lineHeight: 1.05 }}>Two paths,<br />one goal</div>
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 410, display: "grid", gap: 28 }}>
        {card("New students", NEW, newAt, false)}
        {card("Old students", OLD, oldAt, true)}
      </div>
      <SceneWipe frame={f} frames={frames} />
    </AbsoluteFill>
  );
};

export const stepsV2Metadata: CalculateMetadataFunction<{ voice: VoiceClips }> = async () => {
  const voice = await loadVoice(FOLDER);
  return { props: { voice }, fps: STEPS_FPS, durationInFrames: enrollmentV2Timing(voice).total * SCALE };
};

export const STEPS_V2_TOTAL = enrollmentTiming({}).total * SCALE;

export const EnrollmentStepsV2 = ({ voice }: { voice: VoiceClips }) => {
  const timing = enrollmentV2Timing(voice);
  const slots = [timing.title, timing.mapNew, ...timing.newSteps, timing.mapOld, ...timing.oldSteps, timing.close];
  const lines = speak(slots.flatMap(({ key, from, frames }) =>
    (key === "steps.title" || key === "steps.close" ? [key, `${key}.girl`] : [key])
      .map((name) => ({ keys: [name], from: from + 18, frames: frames - 36 }))), voice);
  lines.filter((l) => l.tooLong).forEach((l) => console.warn(`Voiceover ${l.key} is too long for its scene.`));
  return (
    <TimeScaleContext.Provider value={SCALE}>
      <AbsoluteFill style={{ backgroundColor: CREAM }}>
        <Audio
          src={staticFile(`${AUDIO}/music.wav`)}
          loop
          volume={(real) => {
            const frame = real / SCALE;
            return interpolate(frame, [0, 30, timing.total - 60, timing.total - 1], [0, 1, 1, 0], clamp) * MUSIC * duck(frame, lines) *
              interpolate(frame, [timing.mapOld.from - 18, timing.mapOld.from + 18, timing.oldSteps[0].from, timing.oldSteps[0].from + 24], [1, 0.78, 0.78, 1], clamp);
          }}
        />
        <Voiceover lines={lines.filter((line) => !line.key.startsWith("steps.title") && !line.key.startsWith("steps.close"))} folder={FOLDER} />
        <Voiceover lines={lines.filter((line) => line.key.startsWith("steps.title") || line.key.startsWith("steps.close"))} folder={FOLDER} volume={0.5} />
        <Seq name="Introduction" durationInFrames={timing.title.frames}><Title frames={timing.title.frames} /></Seq>
        <Seq name="New student route" from={timing.mapNew.from} durationInFrames={timing.mapNew.frames}>
          <RouteScene title="For new students" steps={NEW} old={false} frames={timing.mapNew.frames} />
        </Seq>
        <Seq name="Old student route" from={timing.mapOld.from} durationInFrames={timing.mapOld.frames}>
          <RouteScene title="For old students" steps={OLD} old frames={timing.mapOld.frames} />
        </Seq>
        <Seq name="New student journey" from={timing.newSteps[0].from} durationInFrames={timing.mapOld.from - timing.newSteps[0].from}>
          <Track steps={NEW} timing={timing.newSteps} old={false} voice={voice} />
        </Seq>
        <Seq name="Old student journey" from={timing.oldSteps[0].from} durationInFrames={timing.close.from - timing.oldSteps[0].from}>
          <Track steps={OLD} timing={timing.oldSteps} old voice={voice} />
        </Seq>
        <Seq name="Enrollment recap" from={timing.close.from} durationInFrames={timing.close.frames}>
          <Closing frames={timing.close.frames} talk={Math.ceil((voice[timing.close.key]?.seconds ?? 0) * 30)} />
        </Seq>
      </AbsoluteFill>
    </TimeScaleContext.Provider>
  );
};
