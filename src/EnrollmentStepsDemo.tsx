// An illustrated walkthrough of the enrollment steps posted at the school:
// six for new students, nine for old students. No recordings or real data.
// The words are in STEPS below; the narration is src/config/demos-voiceover.json
// (lines "steps.*").
import { Audio } from "@remotion/media";
import { useId } from "react";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Easing,
  Img,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { clamp, font } from "./components/flow/shared";
import { IconName, LOGO, Sfx, Sky, Words, tween } from "./components/promo2/ui";
import {
  VoiceClips,
  Voiceover,
  duck,
  loadVoice,
  speak,
} from "./components/promo2/Voice";

// The DTC EMS colors, on the same bright sky as PromoDemoV2.
const BLUE = "#0F4CDB";
const GOLD = "#FFC72C";
const INK = "#0B1020";
const TEXT = INK;
const SOFT = "#46546F";
const FAINT = "rgba(70,84,111,.62)";
const MUSIC = 0.4;
const FOLDER = "assets/demos-voiceover";

type Kind = "verify" | "pay" | "clinic" | "copy" | "submit" | "release" | "advise" | "grades" | "clearance";
type Step = { title: string; sub?: string; window?: string; icon: IconName; kind: Kind };

// Exactly as posted. Windows are where the step happens.
const NEW: Step[] = [
  { title: "Verification of results", sub: "Evaluation of requirements", icon: "Check", kind: "verify" },
  { title: "Payment", window: "Window 1", icon: "Pay", kind: "pay" },
  { title: "Clinic · Medical screening", icon: "People", kind: "clinic" },
  { title: "Copying of study loads", icon: "Request", kind: "copy" },
  { title: "Submission & encoding of study loads", window: "Window 2", icon: "Enroll", kind: "submit" },
  { title: "Releasing of official study loads", window: "Window 3", icon: "Check", kind: "release" },
];
const OLD: Step[] = [
  { title: "Submission of clearance", window: "Window 2", icon: "Request", kind: "clearance" },
  { title: "Releasing of grades", icon: "Check", kind: "release" },
  { title: "Payment", window: "Window 1", icon: "Pay", kind: "pay" },
  { title: "Clinic · Medical screening", icon: "People", kind: "clinic" },
  { title: "Evaluation of grades", icon: "Check", kind: "grades" },
  { title: "Academic advising", icon: "People", kind: "advise" },
  { title: "Copying of study loads", icon: "Request", kind: "copy" },
  { title: "Submission & encoding of study loads", window: "Window 2", icon: "Enroll", kind: "submit" },
  { title: "Releasing of official study loads", window: "Window 3", icon: "Check", kind: "release" },
];

const TITLE = 210;
const NEW_PER = 165;
const OLD_PER = 165;
const CLOSE = 210;
const MAP = 120;
const MAP_NEW_AT = TITLE;
const NEW_AT = MAP_NEW_AT + MAP;
const MAP_OLD_AT = NEW_AT + NEW.length * NEW_PER;
const OLD_AT = MAP_OLD_AT + MAP;
const CLOSE_AT = OLD_AT + OLD.length * OLD_PER;
export const STEPS_TOTAL = CLOSE_AT + CLOSE;

const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const prog = (f: number, from: number, to: number) =>
  interpolate(f, [from, to], [0, 1], { ...clamp, easing: ease });

const WHITE = "#F4F8FF";
const SKINS = ["#F2C9A0", "#C98F63", "#8A5A3B"];
const HAIR = ["#1B1B2F", "#3A2417", "#0B1020"];
const SHIRTS = [GOLD, "#FFFFFF", BLUE, "#FF8A5B"];

const pop = (f: number, at: number) =>
  interpolate(f, [at, at + 14], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.44, 1) });

// A chibi figure built in layers, base then shade then edge: a big head with
// highlighted eyes and blush, jointed arms, shoes, rim light on one side.
// `walk` swings legs and arms, `wave` lifts an arm, `headset` makes staff.
const SKIN_SHADE = ["#E5AE82", "#A8704A", "#6D4328"];
const CLOTH_SHADE: Record<string, string> = { [GOLD]: "#E0A300", "#FFFFFF": "#D2DCF4", [BLUE]: "#0A37A8", "#FF8A5B": "#E0623A" };
const EDGE = "rgba(11,16,32,.55)";

const Arm = ({ x, a, b, cloth, shade, skin }: { x: number; a: number; b: number; cloth: string; shade: string; skin: string }) => (
  <g transform={`translate(${x} -188) rotate(${a})`}>
    <rect x={-12} y={-6} width={24} height={60} rx={12} fill={cloth} stroke={EDGE} strokeWidth={4} />
    <rect x={-12} y={-6} width={9} height={60} rx={4.5} fill={shade} opacity={0.35} />
    <g transform={`translate(0 50) rotate(${b})`}>
      <rect x={-11} y={-6} width={22} height={52} rx={11} fill={cloth} stroke={EDGE} strokeWidth={3.5} />
      <circle cy={50} r={13} fill={skin} stroke={EDGE} strokeWidth={3} />
    </g>
  </g>
);

const Person = ({
  x, y, s = 1, f, skin = 0, shirt = 0, walk = false, wave = false, flip = false, headset = false,
}: {
  x: number; y: number; s?: number; f: number; skin?: number; shirt?: number;
  walk?: boolean; wave?: boolean; flip?: boolean; headset?: boolean;
}) => {
  const id = useId().replace(/\W/g, "");
  const step = walk ? Math.sin(f / 4) : 0;
  const bob = walk ? -Math.abs(Math.sin(f / 4)) * 8 : Math.sin(f / 22) * -2.5;
  const squash = 1 + (walk ? Math.cos(f / 2) * 0.018 : Math.sin(f / 22) * 0.012);
  const sk = SKINS[skin % 3];
  const skShade = SKIN_SHADE[skin % 3];
  const cloth = SHIRTS[shirt % 4];
  const shade = CLOTH_SHADE[cloth] ?? "#000";
  const hair = HAIR[skin % 3];
  const blink = f % 96 > 91 ? 0.12 : 1;
  const style = skin % 3;
  const wv = wave ? Math.sin(f / 4) * 20 : 0;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${flip ? -s : s} ${s})`}>
      <defs>
        <clipPath id={`t${id}`}><rect x={-48} y={-210} width={96} height={136} rx={40} /></clipPath>
        <clipPath id={`h${id}`}><circle cy={-262} r={62} /></clipPath>
      </defs>
      <ellipse cy={2} rx={72} ry={12} fill="rgba(11,16,32,.16)" />
      {/* back arm */}
      <Arm x={-46} a={step * 24} b={-8 - Math.abs(step) * 10} cloth={cloth} shade={shade} skin={sk} />
      {/* legs and shoes */}
      {[-1, 1].map((d) => (
        <g key={d} transform={`translate(${d * 24} -82) rotate(${step * 20 * d})`}>
          <rect x={-15} y={-6} width={30} height={76} rx={14} fill={d < 0 ? "#14204A" : "#1B2A63"} stroke={EDGE} strokeWidth={4} />
          <ellipse cx={d * 5} cy={72} rx={26} ry={13} fill="#FFFFFF" stroke={EDGE} strokeWidth={4} />
          <rect x={d * 5 - 22} y={74} width={44} height={6} rx={3} fill={GOLD} />
        </g>
      ))}
      {/* torso: base, shade, edge */}
      <g transform={`scale(1 ${squash})`} style={{ transformOrigin: "0 -80px" }}>
        <rect x={-48} y={-210} width={96} height={136} rx={40} fill={cloth} />
        <g clipPath={`url(#t${id})`}>
          <rect x={14} y={-215} width={50} height={150} fill={shade} opacity={0.45} />
          <path d="M-48 -120 H48" stroke={shade} strokeWidth={0} />
        </g>
        <rect x={-48} y={-210} width={96} height={136} rx={40} fill="none" stroke={EDGE} strokeWidth={5} />
        <path d="M-40 -170 A44 44 0 0 1 -20 -200" stroke="rgba(255,255,255,.55)" strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M-16 -208 L0 -186 L16 -208" fill="#FFFFFF" stroke={EDGE} strokeWidth={3} strokeLinejoin="round" />
        {headset ? (
          <g>
            <path d="M-20 -196 Q-24 -150 -14 -128" stroke={GOLD} strokeWidth={5} fill="none" strokeLinecap="round" />
            <rect x={-26} y={-136} width={24} height={32} rx={6} fill="#fff" stroke={BLUE} strokeWidth={3} />
            <circle cx={-14} cy={-124} r={5} fill={BLUE} />
          </g>
        ) : (
          <path d="M-44 -190 Q-10 -120 30 -76 M44 -190 Q20 -140 -10 -78" stroke="#14204A" strokeWidth={9} fill="none" opacity={0.85} strokeLinecap="round" />
        )}
      </g>
      {/* front arm */}
      <Arm x={46} a={wave ? -150 + wv : -step * 24} b={wave ? -20 + wv : -8 - Math.abs(step) * 10} cloth={cloth} shade={shade} skin={sk} />
      {/* head */}
      <circle cx={-62} cy={-258} r={13} fill={sk} stroke={EDGE} strokeWidth={4} />
      <circle cx={62} cy={-258} r={13} fill={sk} stroke={EDGE} strokeWidth={4} />
      <circle cy={-262} r={62} fill={sk} />
      <g clipPath={`url(#h${id})`}>
        <ellipse cx={50} cy={-250} rx={30} ry={64} fill={skShade} opacity={0.5} />
        {style === 1 && (
          <>
            <rect x={-70} y={-300} width={34} height={90} rx={17} fill={hair} />
            <rect x={36} y={-300} width={34} height={90} rx={17} fill={hair} />
          </>
        )}
      </g>
      <circle cy={-262} r={62} fill="none" stroke={EDGE} strokeWidth={5} />
      {/* hair: three styles */}
      {style === 0 && <path d="M-64 -268 C-70 -340 64 -350 64 -266 C44 -296 6 -300 -26 -280 C-44 -274 -56 -272 -64 -268Z" fill={hair} stroke={EDGE} strokeWidth={4} />}
      {style === 1 && <path d="M-64 -262 C-68 -336 68 -336 64 -262 C46 -300 -46 -300 -64 -262Z" fill={hair} stroke={EDGE} strokeWidth={4} />}
      {style === 2 && (
        <g fill={hair} stroke={EDGE} strokeWidth={3}>
          {[-48, -24, 0, 24, 48].map((cx, k) => <circle key={k} cx={cx} cy={-312 + Math.abs(cx) * 0.35} r={24} />)}
          <path d="M-62 -276 A62 62 0 0 1 62 -276 Q0 -306 -62 -276Z" />
        </g>
      )}
      <path d="M-52 -296 A62 62 0 0 1 -14 -322" stroke="rgba(255,255,255,.6)" strokeWidth={4} fill="none" strokeLinecap="round" />
      {/* face */}
      {[-24, 24].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={-258} rx={11} ry={14 * blink} fill="#0B1020" />
          <circle cx={cx - 3.5} cy={-263} r={4.2} fill="#fff" opacity={blink > 0.5 ? 1 : 0} />
          <circle cx={cx + 4} cy={-253} r={2} fill="#fff" opacity={blink > 0.5 ? 0.9 : 0} />
          <path d={`M${cx - 12} -282 Q${cx} -290 ${cx + 12} -282`} stroke={hair} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <ellipse cx={-40} cy={-238} rx={11} ry={7} fill="#FF7A7A" opacity={0.32} />
      <ellipse cx={40} cy={-238} rx={11} ry={7} fill="#FF7A7A" opacity={0.32} />
      <path d="M-13 -232 Q0 -218 13 -232" stroke="#0B1020" strokeWidth={3.5} fill="none" strokeLinecap="round" />
      {headset && (
        <g>
          <path d="M-66 -262 A66 66 0 0 1 66 -262" stroke={BLUE} strokeWidth={8} fill="none" strokeLinecap="round" />
          <rect x={-76} y={-276} width={20} height={40} rx={9} fill={BLUE} stroke="#fff" strokeWidth={3} />
          <path d="M-66 -238 Q-60 -214 -34 -218" stroke={BLUE} strokeWidth={5} fill="none" strokeLinecap="round" />
          <circle cx={-32} cy={-218} r={6} fill={GOLD} />
        </g>
      )}
    </g>
  );
};

const Doc = ({ x, y, r = 0, s = 1 }: { x: number; y: number; r?: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-42} y={-56} width={84} height={112} rx={10} fill="#fff" stroke={BLUE} strokeWidth={4} />
    <rect x={-26} y={-34} width={52} height={7} rx={3.5} fill={BLUE} />
    <rect x={-26} y={-16} width={40} height={7} rx={3.5} fill="#C9D8FF" />
    <rect x={-26} y={2} width={46} height={7} rx={3.5} fill="#C9D8FF" />
    <rect x={-26} y={22} width={22} height={14} rx={4} fill={GOLD} />
  </g>
);

const Check = ({ x, y, p }: { x: number; y: number; p: number }) => (
  <g transform={`translate(${x} ${y}) scale(${p})`}>
    <circle r={38} fill={GOLD} />
    <path d="M-17 2 L-5 14 L19 -12" stroke={INK} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

// What happens at the step, drawn over the wall and counter.
const Prop = ({ kind, f, light }: { kind: Kind; f: number; light: boolean }) => {
  const ink = light ? BLUE : "#FFFFFF";
  const card = "#FFFFFF";
  switch (kind) {
    case "verify":
    case "grades":
      return (
        <g>
          <rect x={1190} y={320} width={210} height={290} rx={22} fill={card} stroke={BLUE} strokeWidth={5} />
          <rect x={1250} y={304} width={90} height={30} rx={12} fill={GOLD} />
          {[0, 1, 2].map((i) => {
            const p = pop(f, 50 + i * 14);
            return (
              <g key={i} transform={`translate(1222 ${380 + i * 66})`}>
                {kind === "verify" ? (
                  <>
                    <rect width={34} height={34} rx={9} fill="#E3ECFF" />
                    <path d="M7 18 L15 26 L29 8" stroke={BLUE} strokeWidth={6} fill="none" strokeLinecap="round" strokeDasharray={40} strokeDashoffset={40 * (1 - p)} />
                  </>
                ) : (
                  <rect y={4} width={30 + (i * 37) % 60} height={26} rx={8} fill={GOLD} transform={`scale(${p} 1)`} />
                )}
                <rect x={kind === "verify" ? 52 : 120} y={8} width={kind === "verify" ? 100 : 40} height={16} rx={8} fill="#C9D8FF" />
              </g>
            );
          })}
        </g>
      );
    case "pay": {
      return (
        <g>
          {[0, 1, 2].map((i) => {
            const p = pop(f, 46 + i * 10);
            return <g key={i} transform={`translate(${1650 + i * 40} ${470 - i * 26 - Math.sin((f + i * 9) / 12) * 8}) scale(${p})`}><circle r={30} fill={GOLD} stroke={ink} strokeWidth={4} /><text y={11} textAnchor="middle" fontSize={32} fontWeight={700} fill={INK}>₱</text></g>;
          })}
          <g transform={`translate(1240 ${600 - pop(f, 70) * 0}) scale(${pop(f, 64)})`}>
            <rect x={-60} y={-70} width={120} height={150} rx={10} fill="#fff" stroke={BLUE} strokeWidth={4} />
            <rect x={-38} y={-44} width={76} height={9} rx={4} fill={BLUE} />
            <rect x={-38} y={-22} width={56} height={9} rx={4} fill="#C9D8FF" />
            <rect x={-38} y={0} width={66} height={9} rx={4} fill="#C9D8FF" />
          </g>
        </g>
      );
    }
    case "clinic": {
      const t = (f / 2) % 120;
      return (
        <g>
          <g transform={`translate(1650 430) scale(${pop(f, 40)})`}>
            <rect x={-70} y={-70} width={140} height={140} rx={30} fill={card} />
            <path d="M-16 -46 H16 V-16 H46 V16 H16 V46 H-16 V16 H-46 V-16 H-16Z" fill={GOLD} stroke={BLUE} strokeWidth={5} strokeLinejoin="round" />
          </g>
          <polyline points="1190,480 1250,480 1280,420 1320,540 1350,480 1410,480" fill="none" stroke={card} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={420} strokeDashoffset={420 - (t / 120) * 840} opacity={0.95} />
        </g>
      );
    }
    case "copy":
      return (
        <g>
          <rect x={1580} y={590} width={190} height={100} rx={16} fill={ink} />
          <rect x={1596} y={604} width={158} height={14} rx={7} fill={GOLD} />
          {[0, 1, 2].map((i) => {
            const p = prog(f, 40 + i * 16, 62 + i * 16);
            return <rect key={i} x={1600} y={640 + 14 * i - p * 70} width={110} height={70} rx={6} fill="#fff" stroke={BLUE} strokeWidth={3} opacity={p > 0 ? 1 : 0} />;
          })}
        </g>
      );
    case "submit": {
      const p = prog(f, 50, 100);
      return (
        <g>
          <rect x={1190} y={600} width={190} height={92} rx={10} fill="#0B1020" />
          <rect x={1202} y={612} width={166} height={68} rx={6} fill="#EAF1FF" />
          <rect x={1160} y={692} width={250} height={14} rx={7} fill={ink} />
          <rect x={1190} y={400} width={230} height={30} rx={15} fill="#C9D8FF" />
          <rect x={1190} y={400} width={230 * p} height={30} rx={15} fill={GOLD} />
          <text x={1190} y={380} fontSize={30} fontWeight={700} fill={ink}>Encoding… {Math.round(p * 100)}%</text>
        </g>
      );
    }
    case "release":
      return (
        <g transform={`translate(0 ${-Math.sin(f / 14) * 4})`}>
          {[0, 1, 2].map((i) => (
            <rect key={i} x={1580 + i * 8} y={640 - i * 18} width={150} height={20} rx={5} fill={i % 2 ? BLUE : GOLD} />
          ))}
        </g>
      );
    case "advise": {
      const a = pop(f, 40);
      const b = pop(f, 70);
      return (
        <g>
          <g transform={`translate(1000 430) scale(${a})`}><rect x={-100} y={-50} width={200} height={90} rx={28} fill="#fff" /><path d="M-30 40 L-50 70 L0 40Z" fill="#fff" /><rect x={-70} y={-24} width={120} height={10} rx={5} fill={BLUE} /><rect x={-70} y={-2} width={80} height={10} rx={5} fill="#C9D8FF" /></g>
          <g transform={`translate(1560 400) scale(${b})`}><rect x={-100} y={-50} width={200} height={90} rx={28} fill={GOLD} /><path d="M30 40 L50 70 L0 40Z" fill={GOLD} /><rect x={-70} y={-24} width={130} height={10} rx={5} fill={INK} /><rect x={-70} y={-2} width={90} height={10} rx={5} fill="#7A5B00" opacity={0.6} /></g>
        </g>
      );
    }
    case "clearance": {
      const down = prog(f, 50, 62) - prog(f, 66, 82);
      return (
        <g>
          <g transform={`translate(1290 ${470 + down * 120})`}>
            <rect x={-26} y={-120} width={52} height={80} rx={14} fill={BLUE} stroke="#fff" strokeWidth={4} />
            <rect x={-60} y={-44} width={120} height={36} rx={12} fill={GOLD} />
          </g>
          <g transform={`translate(1290 640) rotate(-8) scale(${pop(f, 64)})`}>
            <rect x={-110} y={-30} width={220} height={60} rx={14} fill="none" stroke={ink} strokeWidth={6} />
            <text y={14} textAnchor="middle" fontSize={38} fontWeight={700} fill={ink}>CLEARED</text>
          </g>
        </g>
      );
    }
  }
};

// One step as a flat-illustrated scene.
const StepScene = ({ step, n, of, i, per }: { step: Step; n: number; of: number; i: number; per: number }) => {
  const f = useCurrentFrame();
  const light = i % 3 !== 0;
  const bg = ["#1A55E6", WHITE, "#FFD45C"][i % 3];
  const counter = light ? BLUE : "#FFFFFF";
  const wall = ["#1747C4", "#E3ECFF", "#FFC72C"][i % 3];
  const walkIn = prog(f, 4, 46);
  const arrived = walkIn >= 1;
  const leave = prog(f, per - 34, per - 4);
  const sx = 470 + walkIn * 530 + leave * 900;
  const flies = step.kind === "release";
  const p = prog(f, 40, 76);
  const doc = flies ? { x: 1330 - p * 300, y: 610 + Math.sin(p * Math.PI) * -80 } : { x: 1010 + p * 270, y: 620 + Math.sin(p * Math.PI) * -90 };
  const cardIn = prog(f, 10, 34);
  const wipe = interpolate(f, [0, 22], [-700, 2300], clamp);
  return (
    <AbsoluteFill style={{ fontFamily: font, background: light ? bg : undefined }}>
      {!light && <BlueBackdrop floor={false} />}
      <div style={{ position: "absolute", inset: 0, transformOrigin: "1450px 560px", transform: `translateX(${(1 - prog(f, 0, 36)) * 140}px) scale(${1 + (f / per) * 0.07 + (1 - prog(f, 0, 36)) * 0.05})` }}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <rect y={140} width={1920} height={760} fill={wall} opacity={0.55} />
        <rect x={1170} y={290} width={580} height={340} rx={26} fill="rgba(255,255,255,.28)" stroke={light ? BLUE : "#fff"} strokeWidth={5} />
        {step.window && (
          <g transform={`translate(1460 ${232 + (1 - pop(f, 18)) * -40}) scale(${1 + Math.sin(f / 8) * 0.025})`} opacity={pop(f, 18)}>
            <rect x={-150} y={-42} width={300} height={78} rx={22} fill={GOLD} />
            <text y={14} textAnchor="middle" fontSize={44} fontWeight={700} fill={INK}>{step.window.toUpperCase()}</text>
          </g>
        )}
        <Prop kind={step.kind} f={f} light={light} />
        <Person x={1500} y={700} s={1} f={f} skin={(i + 1) % 3} shirt={(i + 2) % 4} headset wave={arrived && f % 90 < 30} />
        <rect x={1110} y={700} width={710} height={190} rx={18} fill={counter} />
        <rect x={1100} y={686} width={730} height={28} rx={14} fill={GOLD} />
        <rect y={890} width={1920} height={190} fill={light ? "#C9D8FF" : "#0F3FAE"} opacity={light ? 0.75 : 0.6} />
        <Person x={sx} y={900} s={0.95} f={f} skin={i % 3} shirt={(i + 1) % 4} walk={!arrived || leave > 0} />
        {f >= 40 && f < 80 && <Doc x={doc.x} y={doc.y} r={p * 18} s={0.85} />}
        <Check x={flies ? sx + 90 : 1300} y={flies ? 600 : 600} p={pop(f, 78)} />
      </svg>
      </div>
      <div
        style={{
          position: "absolute", left: 110, top: 96, width: 780, padding: "36px 44px 40px",
          background: "#fff", borderRadius: 30, borderTop: `10px solid ${GOLD}`,
          boxShadow: "0 24px 64px rgba(11,16,32,.25)", opacity: cardIn, translate: `${(1 - cardIn) * -80}px 0`,
        }}
      >
        <div style={{ fontSize: 30, fontWeight: 700, color: BLUE, letterSpacing: 2 }}>STEP {n} OF {of}</div>
        <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.08, marginTop: 12, color: INK, letterSpacing: -0.5 }}>{step.title}</div>
        {step.sub && <div style={{ fontSize: 38, color: SOFT, marginTop: 14 }}>+ {step.sub}</div>}
        {step.window && (
          <div style={{ display: "inline-block", marginTop: 22, padding: "10px 28px", borderRadius: 999, background: GOLD, fontSize: 32, fontWeight: 700, color: INK }}>
            @ {step.window}
          </div>
        )}
      </div>
      <div style={{ position: "absolute", top: 0, bottom: 0, left: wipe, width: 520, background: GOLD, transform: "skewX(-14deg)" }} />
      <Sfx at={4} sound="promo2-air" volume={0.25} />
      <Sfx at={78} sound="promo2-chime" volume={0.25} />
    </AbsoluteFill>
  );
};


// A top-down campus map: the path through the posted steps, drawn as a
// student walks it.
const MapScene = ({ title, steps }: { title: string; steps: Step[] }) => {
  const f = useCurrentFrame();
  const rows = steps.length > 6 ? 3 : 2;
  const xs = [360, 960, 1560];
  const ys = rows === 3 ? [450, 700, 950] : [520, 860];
  const pts = steps.map((_, k) => {
    const r = Math.floor(k / 3);
    const c = k % 3;
    return { x: xs[r % 2 ? 2 - c : c], y: ys[r] };
  });
  const lens = pts.map((q, k) => (k ? Math.hypot(q.x - pts[k - 1].x, q.y - pts[k - 1].y) : 0));
  const total = lens.reduce((a, b) => a + b, 0);
  const t = prog(f, 30, 130);
  const dist = t * total;
  let acc = 0;
  let pos = pts[0];
  let reach: number[] = [0];
  for (let k = 1; k < pts.length; k++) {
    reach.push(acc + lens[k]);
    if (dist >= acc + lens[k]) pos = pts[k];
    else if (dist > acc) {
      const u = (dist - acc) / lens[k];
      pos = { x: pts[k - 1].x + (pts[k].x - pts[k - 1].x) * u, y: pts[k - 1].y + (pts[k].y - pts[k - 1].y) * u };
    }
    acc += lens[k];
  }
  const enter = prog(f, 0, 24);
  const d = pts.map((q, k) => `${k ? "L" : "M"}${q.x} ${q.y}`).join(" ");
  return (
    <AbsoluteFill style={{ fontFamily: font, background: WHITE, transformOrigin: "50% 50%", transform: `scale(${1.06 - enter * 0.06})` }}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {Array.from({ length: 14 }).map((_, k) => (
          <line key={k} x1={k * 150} x2={k * 150} y1={0} y2={1080} stroke="rgba(15,76,219,.07)" strokeWidth={2} />
        ))}
        {Array.from({ length: 8 }).map((_, k) => (
          <line key={k} y1={k * 150} y2={k * 150} x1={0} x2={1920} stroke="rgba(15,76,219,.07)" strokeWidth={2} />
        ))}
        <path d={d} fill="none" stroke="#C9D8FF" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 28" />
        <path d={d} fill="none" stroke={BLUE} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={total} strokeDashoffset={total - dist} />
        <Person x={pos.x} y={pos.y + 70} s={0.34} f={f} walk={t > 0 && t < 1} skin={0} shirt={0} />
      </svg>
      {steps.map((step, k) => {
        const p = pop(f, 14 + (reach[k] / total) * 100);
        return (
          <div key={k} style={{ position: "absolute", left: pts[k].x - 210, top: pts[k].y - 62, width: 420, height: 124, borderRadius: 26, background: "#fff", border: `3px solid ${BLUE}`, boxShadow: "0 14px 34px rgba(15,76,219,.2)", display: "flex", alignItems: "center", gap: 18, padding: "0 22px", transform: `scale(${p})`, opacity: Math.min(1, p) }}>
            <div style={{ flex: "none", width: 54, height: 54, borderRadius: "50%", background: GOLD, fontSize: 28, fontWeight: 700, color: INK, display: "flex", alignItems: "center", justifyContent: "center" }}>{k + 1}</div>
            <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.15, color: INK }}>
              {step.title}
              {step.window && <div style={{ fontSize: 22, color: BLUE }}>{step.window}</div>}
            </div>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: 120, top: 70, opacity: enter, translate: `0 ${(1 - enter) * 20}px` }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: BLUE, letterSpacing: 2 }}>THE PATH</div>
        <div style={{ fontSize: 84, fontWeight: 700, color: INK, letterSpacing: -1 }}>{title}</div>
      </div>
      <Sfx at={30} sound="promo2-rise" volume={0.25} />
    </AbsoluteFill>
  );
};

const Track = ({ label, steps, per }: { label: string; steps: Step[]; per: number }) => {
  const f = useCurrentFrame();
  const active = Math.min(steps.length - 1, Math.floor(f / per));
  const local = f - active * per;
  const pos = active > 0 ? active - 1 + prog(local, 0, 20) : 0;
  const x0 = 230;
  const x1 = 1700;
  const at = (k: number) => x0 + (k * (x1 - x0)) / (steps.length - 1);
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      {steps.map((step, i) => (
        <Sequence key={i} from={i * per} durationInFrames={per} layout="none">
          <StepScene step={step} n={i + 1} of={steps.length} i={i} per={per} />
        </Sequence>
      ))}
      <div style={{ position: "absolute", left: 110, right: 110, bottom: 34, height: 96, background: "#fff", borderRadius: 48, boxShadow: "0 12px 36px rgba(11,16,32,.22)" }}>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <line x1={x0} x2={x1} y1={998} y2={998} stroke="#C9D8FF" strokeWidth={8} strokeLinecap="round" />
        <line x1={x0} x2={at(pos)} y1={998} y2={998} stroke={BLUE} strokeWidth={8} strokeLinecap="round" />
        {steps.map((_, k) => (
          <g key={k}>
            <circle cx={at(k)} cy={998} r={19} fill={k <= active ? GOLD : "#fff"} stroke={k <= active ? INK : "#9DB3E8"} strokeWidth={4} />
            <text x={at(k)} y={1006} textAnchor="middle" fontSize={22} fontWeight={700} fill={INK}>{k + 1}</text>
          </g>
        ))}
        <g transform={`translate(${at(pos)} 958)`}><circle r={13} fill={BLUE} /></g>
      </svg>
    </AbsoluteFill>
  );
};

// The blue background: a deep-to-bright gradient, soft light, faint rings and
// a dot grid that fades out, all drifting slowly. Quiet, so the scene reads.
const BlueBackdrop = ({ floor = true }: { floor?: boolean }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: "linear-gradient(160deg, #0E3CB8 0%, #1A55E6 48%, #2F72FF 100%)" }}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <defs>
          <radialGradient id="bbA" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.3} />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="bbB" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFC72C" stopOpacity={0.32} />
            <stop offset="100%" stopColor="#FFC72C" stopOpacity={0} />
          </radialGradient>
          <radialGradient id="bbV" cx="50%" cy="50%" r="75%">
            <stop offset="60%" stopColor="#04215F" stopOpacity={0} />
            <stop offset="100%" stopColor="#04215F" stopOpacity={0.45} />
          </radialGradient>
          <pattern id="bbD" width={48} height={48} patternUnits="userSpaceOnUse">
            <circle cx={4} cy={4} r={2.2} fill="#fff" opacity={0.22} />
          </pattern>
          <linearGradient id="bbF" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0B2F95" stopOpacity={0.9} />
            <stop offset="100%" stopColor="#071E66" stopOpacity={0.95} />
          </linearGradient>
          <linearGradient id="bbM" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fff" stopOpacity={1} />
            <stop offset="100%" stopColor="#fff" stopOpacity={0} />
          </linearGradient>
          <mask id="bbMask"><rect width={1920} height={700} fill="url(#bbM)" /></mask>
        </defs>
        <rect width={1920} height={700} fill="url(#bbD)" mask="url(#bbMask)" transform={`translate(${(f * 0.3) % 48} 0)`} />
        <circle cx={960 + Math.sin(f / 140) * 40} cy={330} r={760} fill="url(#bbA)" />
        <circle cx={-60 + Math.cos(f / 160) * 50} cy={1000} r={620} fill="url(#bbB)" />
        {[420, 640, 880].map((r, k) => (
          <circle key={r} cx={960} cy={330} r={r + Math.sin(f / 90 + k) * 8} fill="none" stroke="#fff" strokeOpacity={0.1 - k * 0.025} strokeWidth={3} />
        ))}
        <rect width={1920} height={1080} fill="url(#bbV)" />
        {floor && (
          <>
            <rect y={900} width={1920} height={180} fill="url(#bbF)" />
            <rect y={898} width={1920} height={4} fill="#FFC72C" opacity={0.7} />
          </>
        )}
      </svg>
    </AbsoluteFill>
  );
};

// The intro in PromoDemo's style: a question comes into focus on the bright
// sky, then the logo and name close in from both sides, the headline follows
// and the two paths rise from below.
const Title = () => {
  const f = useCurrentFrame();
  const HOOK = 96;
  const JOIN = 100;
  const LINE = 126;
  const RISE = 150;
  const gone = tween(f, HOOK - 10, HOOK, ease);
  const join = tween(f, JOIN, JOIN + 18);
  const lift = tween(f, LINE - 6, LINE + 14, ease);
  const rise = tween(f, RISE, RISE + 22);
  const through = tween(f, TITLE - 14, TITLE, ease);
  const chip = (text: string, p: number) => (
    <div
      style={{
        padding: "22px 46px",
        fontSize: 42,
        fontWeight: 700,
        borderRadius: 999,
        background: GOLD,
        color: INK,
        boxShadow: "0 16px 40px rgba(15,76,219,.25)",
        opacity: p,
        translate: `0 ${(1 - p) * 80}px`,
      }}
    >
      {text}
    </div>
  );
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Sky kind="wash" />
      <Sfx at={6} sound="promo2-air" volume={0.5} />
      <Sfx at={JOIN - 24} sound="promo2-rise" volume={0.5} />
      <Sfx at={JOIN + 10} sound="promo2-thump" volume={0.8} />
      <Sfx at={JOIN + 12} sound="promo2-chime" volume={0.45} />
      <Sfx at={LINE + 2} sound="promo2-pop" volume={0.45} />
      <Sfx at={RISE} sound="promo2-air" volume={0.7} />
      {f < HOOK && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            fontSize: 118,
            fontWeight: 700,
            lineHeight: 1.3,
            letterSpacing: -2,
            color: INK,
            opacity: 1 - gone,
            filter: gone > 0 ? `blur(${gone * 16}px)` : "none",
            translate: `0px ${-70 * gone}px`,
            scale: String(1 + 0.05 * (f / HOOK)),
          }}
        >
          <div><Words text="Wondering how" start={10} gap={6} /></div>
          <div><Words text="enrollment works?" start={34} gap={8} accent={2} /></div>
        </AbsoluteFill>
      )}
      {f >= JOIN && (
        <AbsoluteFill
          style={{
            opacity: 1 - through,
            scale: String(1 + 0.14 * through),
            filter: through > 0 ? `blur(${through * 12}px)` : "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 540 - 250 * lift,
              translate: "0px -50%",
              scale: String(1 - 0.3 * lift),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 36,
              opacity: join,
              filter: join < 1 ? `blur(${(1 - join) * 18}px)` : "none",
            }}
          >
            <Img src={staticFile(LOGO)} style={{ height: 190, translate: `${-300 * (1 - join)}px 0px` }} />
            <span style={{ fontSize: 150, fontWeight: 700, color: INK, whiteSpace: "nowrap", translate: `${300 * (1 - join)}px 0px` }}>
              DTC <span style={{ color: BLUE }}>EMS</span>
            </span>
          </div>
          {f >= LINE && (
            <div style={{ position: "absolute", left: 0, right: 0, top: 440 - 60 * rise, textAlign: "center", fontSize: 100, fontWeight: 700, letterSpacing: -2, color: INK }}>
              <Words text="Enrollment, step by step" start={LINE} gap={5} accent={2} />
            </div>
          )}
          <div style={{ position: "absolute", left: 0, right: 0, top: 700 - 40 * rise, display: "flex", justifyContent: "center", gap: 36 }}>
            {f >= RISE && chip("New students · 6 steps", rise)}
            {f >= RISE + 10 && chip("Old students · 9 steps", tween(f, RISE + 10, RISE + 32))}
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const Closing = () => {
  const f = useCurrentFrame();
  const col = (title: string, steps: Step[], from: number) => {
    const t = prog(f, from, from + 30);
    return (
      <div style={{ flex: 1, padding: 44, background: "#fff", borderRadius: 30, borderTop: `10px solid ${GOLD}`, boxShadow: "0 24px 64px rgba(11,16,32,.25)", opacity: t, translate: `0 ${(1 - t) * 30}px` }}>
        <div style={{ fontSize: 44, fontWeight: 700, color: BLUE }}>{title}</div>
        <div style={{ fontSize: 28, color: SOFT, marginTop: 8 }}>{steps.length} steps</div>
        <div style={{ display: "flex", gap: 10, marginTop: 30, flexWrap: "wrap" }}>
          {steps.map((_, i) => {
            const q = pop(f, from + 20 + i * 4);
            return <div key={i} style={{ width: 62, height: 62, borderRadius: "50%", background: GOLD, color: INK, fontWeight: 700, fontSize: 28, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${q})` }}>{i + 1}</div>;
          })}
        </div>
        <div style={{ fontSize: 30, color: SOFT, marginTop: 30 }}>
          {steps.map((s) => s.window).filter((w, i, all) => w && all.indexOf(w) === i).join(" · ")}
        </div>
      </div>
    );
  };
  const end = prog(f, 120, 160);
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <BlueBackdrop />
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <Person x={300} y={1070} s={0.72} f={f} skin={1} shirt={0} wave />
        <Person x={1620} y={1070} s={0.72} f={f} skin={0} shirt={1} wave flip />
      </svg>
      <div style={{ position: "absolute", left: 120, top: 80 }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: GOLD, letterSpacing: 2 }}>THE POSTED PATH</div>
        <div style={{ fontSize: 88, fontWeight: 700, color: "#fff", letterSpacing: -1 }}>Two paths, one goal</div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, top: 300, display: "flex", gap: 40 }}>
        {col("New students", NEW, 14)}
        {col("Old students", OLD, 34)}
      </div>
      <div style={{ position: "absolute", left: 480, right: 480, bottom: 60, textAlign: "center", fontSize: 28, color: "#fff", opacity: end * 0.9 }}>
        Steps as posted at the school · Illustrated, no real student data
      </div>
    </AbsoluteFill>
  );
};

const slots = () => [
  { keys: ["steps.title"], from: 20, frames: TITLE - 30 },
  { keys: ["steps.mapnew"], from: MAP_NEW_AT + 14, frames: MAP - 24 },
  { keys: ["steps.mapold"], from: MAP_OLD_AT + 14, frames: MAP - 24 },
  ...NEW.map((_, i) => ({ keys: [`steps.new.${i}`], from: NEW_AT + i * NEW_PER + 16, frames: NEW_PER - 24 })),
  ...OLD.map((_, i) => ({ keys: [`steps.old.${i}`], from: OLD_AT + i * OLD_PER + 14, frames: OLD_PER - 20 })),
  { keys: ["steps.close"], from: CLOSE_AT + 20, frames: CLOSE - 40 },
];

export const stepsMetadata: CalculateMetadataFunction<{ voice: VoiceClips }> = async () => ({
  props: { voice: await loadVoice(FOLDER) },
  durationInFrames: STEPS_TOTAL,
});

export const EnrollmentStepsDemo = ({ voice }: { voice: VoiceClips }) => {
  const lines = speak(slots(), voice);
  lines.filter((l) => l.tooLong).forEach((l) => console.warn(`Voiceover ${l.key} is too long for its scene.`));
  return (
    <AbsoluteFill style={{ backgroundColor: "#EAF1FF" }}>
      <Audio
        src={staticFile("assets/audio/promo2-music.wav")}
        loop
        volume={(frame) =>
          interpolate(frame, [0, 30, STEPS_TOTAL - 60, STEPS_TOTAL - 1], [0, 1, 1, 0], clamp) *
          MUSIC *
          duck(frame, lines)
        }
      />
      <Voiceover lines={lines} folder={FOLDER} />
      <Sequence durationInFrames={TITLE}>
        <Title />
      </Sequence>
      <Sequence from={MAP_NEW_AT} durationInFrames={MAP}>
        <MapScene title="For new students" steps={NEW} />
      </Sequence>
      <Sequence from={MAP_OLD_AT} durationInFrames={MAP}>
        <MapScene title="For old students" steps={OLD} />
      </Sequence>
      <Sequence from={NEW_AT} durationInFrames={NEW.length * NEW_PER}>
        <Track label="FOR NEW STUDENTS" steps={NEW} per={NEW_PER} />
      </Sequence>
      <Sequence from={OLD_AT} durationInFrames={OLD.length * OLD_PER}>
        <Track label="FOR OLD STUDENTS" steps={OLD} per={OLD_PER} />
      </Sequence>
      <Sequence from={CLOSE_AT} durationInFrames={CLOSE}>
        <Closing />
      </Sequence>
    </AbsoluteFill>
  );
};
