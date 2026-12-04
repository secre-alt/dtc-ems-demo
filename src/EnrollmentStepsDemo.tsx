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
import { enrollmentTiming } from "./config/enrollment-timing";
import { clamp, font } from "./components/flow/shared";
import { OPENING, Opening } from "./components/promo/Opening";
import { IconName, LOGO, Sfx } from "./components/promo2/ui";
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
const SOFT = "#46546F";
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
const SKINS = ["#F2C9A0", "#E8B88D", "#DDA878"];
const HAIR = ["#1B1B2F", "#231C19", "#151820"];
const SHIRTS = [GOLD, "#FFFFFF", BLUE, "#FF8A5B"];

const pop = (f: number, at: number) =>
  interpolate(f, [at, at + 14], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.44, 1) });

// A chibi figure built in layers, base then shade then edge: a big head with
// highlighted eyes and blush, jointed arms, shoes, rim light on one side.
// Feet share y=0; clean, stable outlines keep the small campus cast readable.
// `walk` swings legs and arms, `wave` lifts an arm, `headset` makes staff.
const SKIN_SHADE = ["#E5AE82", "#CF986E", "#C58E61"];
const CLOTH_SHADE: Record<string, string> = { [GOLD]: "#E0A300", "#FFFFFF": "#D2DCF4", [BLUE]: "#0A37A8", "#FF8A5B": "#E0623A" };
const EDGE = "rgba(11,16,32,.55)";

const Arm = ({ x, a, b, cloth, shade, skin }: { x: number; a: number; b: number; cloth: string; shade: string; skin: string }) => (
  <g transform={`translate(${x} -180) rotate(${a})`}>
    <rect x={-12} y={-6} width={24} height={48} rx={12} fill={cloth} stroke={EDGE} strokeWidth={3} />
    <rect x={3} y={0} width={7} height={35} rx={3.5} fill={shade} opacity={0.25} />
    <g transform={`translate(0 34) rotate(${b})`}>
      <rect x={-10} y={-4} width={20} height={43} rx={10} fill={cloth} stroke={EDGE} strokeWidth={3} />
      <path d="M-8 34 Q-12 39 -10 48 Q-8 56 1 55 Q10 54 10 46 L10 40 Q17 38 14 33 Q11 29 6 35 Q-2 30 -8 34Z" fill={skin} stroke={EDGE} strokeWidth={3} strokeLinejoin="round" />
    </g>
  </g>
);

const Person = ({
  x, y, s = 1, f, skin = 0, shirt = 0, walk = false, wave = false, flip = false, headset = false, happy = false,
}: {
  x: number; y: number; s?: number; f: number; skin?: number; shirt?: number;
  walk?: boolean | number; wave?: boolean | number; flip?: boolean; headset?: boolean; happy?: boolean;
}) => {
  const id = useId().replace(/\W/g, "");
  const step = Math.sin(f / 5) * Number(walk);
  const bob = -Math.abs(step) * 4 - Math.sin(f / 24 + skin) * 1.2 * (1 - Number(walk));
  const sk = SKINS[skin % 3];
  const skShade = SKIN_SHADE[skin % 3];
  const cloth = SHIRTS[shirt % 4];
  const shade = CLOTH_SHADE[cloth] ?? "#000";
  const hair = HAIR[skin % 3];
  const blinkFrame = (f + skin * 23) % 113;
  const blink = interpolate(blinkFrame, [0, 104, 107, 109, 112], [1, 1, 0.08, 0.08, 1], clamp);
  const style = skin % 3;
  const wv = Math.sin(f / 7 + skin) * 9 * Number(wave);
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <defs>
        <linearGradient id={`skin${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={sk} />
          <stop offset="1" stopColor={skShade} />
        </linearGradient>
        <linearGradient id={`cloth${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor={cloth} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
      </defs>
      <ellipse cy={2} rx={66} ry={9} fill="rgba(11,16,32,.18)" />
      <g transform={`translate(0 ${bob})`}>
      {/* back arm */}
      <Arm x={-46} a={12 + step * 18} b={12} cloth={cloth} shade={shade} skin={sk} />
      {/* legs and shoes */}
      {[-1, 1].map((d) => (
        <g key={d} transform={`translate(${d * 22} -82) rotate(${step * 16 * d})`}>
          <rect x={-15} y={-6} width={30} height={76} rx={14} fill={d < 0 ? "#14204A" : "#1B2A63"} stroke={EDGE} strokeWidth={4} />
          <ellipse cx={d * 5} cy={72} rx={26} ry={13} fill="#FFFFFF" stroke={EDGE} strokeWidth={4} />
          <rect x={d * 5 - 22} y={74} width={44} height={6} rx={3} fill={GOLD} />
        </g>
      ))}
      {/* torso: base, shade, edge */}
      <g>
        <rect x={-13} y={-213} width={26} height={28} rx={10} fill={skShade} stroke={EDGE} strokeWidth={3} />
        <rect x={-48} y={-202} width={96} height={128} rx={36} fill={`url(#cloth${id})`} stroke={EDGE} strokeWidth={3.5} />
        <path d="M24 -142 L30 -92 M-30 -106 L-20 -100" stroke={shade} strokeWidth={3} opacity={0.35} strokeLinecap="round" />
        <path d="M-39 -165 Q-39 -186 -23 -193" stroke="rgba(255,255,255,.55)" strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M-21 -200 L-10 -178 L0 -190 L10 -178 L21 -200" fill="#FFFFFF" stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" />
        {!headset && <g>
          <path d="M-13 -185 L-7 -143 H7 L13 -185" stroke={BLUE} strokeWidth={4} fill="none" strokeLinejoin="round" />
          <rect x={-10} y={-145} width={20} height={27} rx={4} fill="#FFFFFF" stroke={BLUE} strokeWidth={2} />
          <circle cy={-136} r={4} fill={GOLD} />
          <path d="M-5 -127 H5" stroke={BLUE} strokeWidth={2} strokeLinecap="round" />
        </g>}
        {headset ? (
          <g>
            <path d="M-20 -196 Q-24 -150 -14 -128" stroke={GOLD} strokeWidth={5} fill="none" strokeLinecap="round" />
            <rect x={-26} y={-136} width={24} height={32} rx={6} fill="#fff" stroke={BLUE} strokeWidth={3} />
            <circle cx={-14} cy={-124} r={5} fill={BLUE} />
          </g>
        ) : (
          <g>
            <path d="M-35 -199 L34 -100" stroke="#263557" strokeWidth={8} fill="none" strokeLinecap="round" />
            <rect x={19} y={-118} width={37} height={42} rx={10} fill="#263557" stroke={EDGE} strokeWidth={3} />
            <path d="M25 -106 H50" stroke="#64779A" strokeWidth={3} strokeLinecap="round" />
          </g>
        )}
      </g>
      {/* front arm */}
      <Arm x={46} a={-12 - step * 18 + (-108 + step * 18) * Number(wave)} b={-12 - 23 * Number(wave) + wv} cloth={cloth} shade={shade} skin={sk} />
      {/* head */}
      <g transform={`rotate(${Math.sin(f / 30 + skin) * 1.3 + Number(wave) * -3} 0 -262)`}>
      {style === 2 && <path d="M-72 -261 Q-77 -328 -12 -334 Q67 -340 73 -271 L77 -207 Q59 -190 40 -205 L-43 -205 Q-66 -192 -78 -210Z" fill={hair} stroke={EDGE} strokeWidth={4} />}
      <circle cx={-62} cy={-258} r={13} fill={sk} stroke={EDGE} strokeWidth={4} />
      <circle cx={62} cy={-258} r={13} fill={sk} stroke={EDGE} strokeWidth={4} />
      <path d="M-63 -269 C-66 -309 -37 -325 0 -325 C39 -325 66 -305 63 -269 L60 -241 C57 -213 27 -199 0 -199 C-28 -199 -57 -214 -60 -241Z" fill={`url(#skin${id})`} stroke={EDGE} strokeWidth={3.5} />
      <path d="M-64 -258 Q-58 -263 -56 -252 M64 -258 Q58 -263 56 -252" stroke={skShade} strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* hair: three styles */}
      {style === 0 && <path d="M-64 -268 C-70 -340 64 -350 64 -266 C44 -296 6 -300 -26 -280 C-44 -274 -56 -272 -64 -268Z" fill={hair} stroke={EDGE} strokeWidth={4} />}
      {style === 1 && <path d="M-64 -262 C-68 -336 68 -336 64 -262 C46 -300 -46 -300 -64 -262Z" fill={hair} stroke={EDGE} strokeWidth={4} />}
      {style === 2 && <g>
        <path d="M-65 -266 C-73 -314 -39 -334 0 -330 C42 -335 71 -309 65 -266 L52 -275 L39 -292 Q20 -274 2 -279 L12 -297 Q-14 -278 -45 -278 L-55 -264Z" fill={hair} stroke={EDGE} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M46 -290 L59 -283" stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
      </g>}
      <path d="M-46 -303 Q-29 -318 -12 -317" stroke="rgba(255,255,255,.25)" strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* face */}
      {[-24, 24].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy={-256} rx={11.5} ry={(happy ? 11 : 14) * blink} fill="#0B1020" />
          <circle cx={cx - 3.5} cy={-263} r={4.2} fill="#fff" opacity={blink > 0.5 ? 1 : 0} />
          <circle cx={cx + 4} cy={-253} r={2} fill="#fff" opacity={blink > 0.5 ? 0.9 : 0} />
          <path d={`M${cx - 10} -281 Q${cx} -286 ${cx + 10} -281`} stroke={hair} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <ellipse cx={-40} cy={-237} rx={9} ry={5} fill="#EF897E" opacity={0.28} />
      <ellipse cx={40} cy={-237} rx={9} ry={5} fill="#EF897E" opacity={0.28} />
      <path d="M-2 -243 Q3 -238 6 -242" stroke={skShade} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {happy ? <path d="M-13 -231 Q0 -225 13 -231 Q8 -211 0 -213 Q-8 -211 -13 -231Z" fill="#683B3B" stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" /> : <path d="M-11 -230 Q0 -220 11 -230" stroke="#0B1020" strokeWidth={3} fill="none" strokeLinecap="round" />}
      {headset && (
        <g>
          <path d="M-66 -262 A66 66 0 0 1 66 -262" stroke={BLUE} strokeWidth={8} fill="none" strokeLinecap="round" />
          <rect x={-76} y={-276} width={20} height={40} rx={9} fill={BLUE} stroke="#fff" strokeWidth={3} />
          <path d="M-66 -238 Q-60 -214 -34 -218" stroke={BLUE} strokeWidth={5} fill="none" strokeLinecap="round" />
          <circle cx={-32} cy={-218} r={6} fill={GOLD} />
        </g>
      )}
      </g>
      </g>
    </g>
  );
};

export const EnrollmentCharacterSheet = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: WHITE, fontFamily: font }}>
      <svg width={1920} height={1080}>
        <text x={100} y={92} fontSize={48} fontWeight={700} fill={INK}>DTC campus chibis</text>
        <text x={100} y={136} fontSize={25} fill={SOFT}>Soft cheeks · dark hair · campus polos · school IDs · clean silhouettes</text>
        {["Neutral", "Walking", "Waving", "Happy / mirrored"].map((label, i) => (
          <text key={label} x={450 + i * 400} y={206} textAnchor="middle" fontSize={28} fill={BLUE} fontWeight={700}>{label}</text>
        ))}
        {[0, 2].map((skin, row) => (
          <g key={skin}>
            <text x={100} y={380 + row * 430} fontSize={26} fill={INK} fontWeight={700}>{row === 0 ? "Side part" : "Soft bob"}</text>
            <text x={100} y={416 + row * 430} fontSize={22} fill={SOFT}>{row === 0 ? "Gold polo" : "White polo"}</text>
            <path d={`M320 ${585 + row * 430} H1800`} stroke="#D6E0F4" strokeWidth={2} />
            <Person x={450} y={580 + row * 430} s={0.85} f={f} skin={skin} shirt={row} />
            <Person x={850} y={580 + row * 430} s={0.85} f={f + 8} skin={skin} shirt={row} walk />
            <Person x={1250} y={580 + row * 430} s={0.85} f={f} skin={skin} shirt={row} wave />
            <Person x={1650} y={580 + row * 430} s={0.85} f={f} skin={skin} shirt={row} happy wave flip />
          </g>
        ))}
      </svg>
    </AbsoluteFill>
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

// Each stop has its own focal action; the same student and paper connect the route.
const ACTION: Record<Kind, { lead: string; result: string }> = {
  verify: { lead: "Start with your requirements.", result: "Requirements checked" },
  pay: { lead: "Make your payment.", result: "Keep your receipt" },
  clinic: { lead: "Your next stop: the clinic.", result: "Medical screening" },
  copy: { lead: "Get your study loads copied.", result: "Copies ready for submission" },
  submit: { lead: "Hand them in. Get them encoded.", result: "Study loads encoded" },
  release: { lead: "Pick up your documents.", result: "Documents released" },
  advise: { lead: "Plan your subjects together.", result: "Academic advising" },
  grades: { lead: "Have your grades evaluated.", result: "Grades evaluated" },
  clearance: { lead: "Bring your clearance first.", result: "Clearance submitted" },
};

const CampusAction = ({ step, f, old, final }: { step: Step; f: number; old: boolean; final: boolean }) => {
  const t = prog(f, 28, 84);
  const skin = old ? 2 : 0;
  const shirt = old ? 1 : 0;
  const student = (x: number, y: number, scale = 0.75, happy = false) =>
    <Person x={x} y={y} s={scale} f={f} skin={skin} shirt={shirt} happy={happy} wave={happy ? prog(f, 88, 100) : false} />;
  switch (step.kind) {
    case "pay":
      return <>
        <rect x={580} y={240} width={330} height={340} rx={28} fill={BLUE} />
        <rect x={560} y={220} width={370} height={24} rx={12} fill={GOLD} />
        <Person x={760} y={220} s={0.62} f={f} skin={1} shirt={2} headset />
        {student(180, 590)}
        {[0, 1, 2].map((i) => {
          const q = prog(f, 28 + i * 9, 54 + i * 9);
          return <g key={i} opacity={1 - prog(f, 76, 88)} transform={`translate(${240 + q * (380 + i * 55)} ${390 - Math.sin(q * Math.PI) * 160 - q * 120}) scale(${pop(f, 20 + i * 8)})`}>
            <circle r={34} fill={GOLD} stroke={INK} strokeWidth={3} /><text y={12} textAnchor="middle" fontSize={36} fontWeight={700} fill={INK}>PHP</text>
          </g>;
        })}
        <g transform={`translate(${660 - prog(f, 76, 104) * 370} ${320 + prog(f, 76, 104) * 85}) rotate(${-8 * prog(f, 76, 104)})`}>
          <g transform={`scale(${pop(f, 72) * 1.7})`}><Doc x={0} y={0} /><text y={46} textAnchor="middle" fill={BLUE} fontSize={11} fontWeight={700}>RECEIPT</text></g>
        </g>
      </>;
    case "clinic":
      return <>
        <rect x={260} y={70} width={650} height={340} rx={30} fill="#fff" stroke={BLUE} strokeWidth={4} />
        <path d="M790 105 H830 V145 H870 V185 H830 V225 H790 V185 H750 V145 H790Z" fill={BLUE} />
        <path d="M300 290 H390 L420 250 L460 335 L500 275 L530 290 H690" fill="none" stroke={BLUE} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={550} strokeDashoffset={550 * (1 - t)} />
        <rect x={130} y={465} width={230} height={30} rx={15} fill={GOLD} />
        <rect x={155} y={495} width={20} height={110} fill={BLUE} /><rect x={315} y={495} width={20} height={110} fill={BLUE} />
        {student(250, 490, 0.68)}
        <Person x={760} y={610} s={0.8} f={f} skin={1} shirt={1} />
        <g transform={`translate(${530 - t * 130} ${450 - Math.sin(t * Math.PI) * 35})`}><rect x={-45} y={-32} width={90} height={64} rx={18} fill={BLUE} /><circle r={18} fill="#fff" /><path d={`M0 0 L${Math.cos(-2 + t * 3) * 14} ${Math.sin(-2 + t * 3) * 14}`} stroke={BLUE} strokeWidth={4} /></g>
      </>;
    case "copy":
      return <>
        <Doc x={500} y={160 + t * 140} s={1.9} />
        <rect x={255} y={270} width={510} height={265} rx={36} fill={BLUE} />
        <rect x={290} y={245} width={440} height={70} rx={18} fill={INK} />
        <rect x={310} y={350} width={205} height={22} rx={11} fill={GOLD} />
        <circle cx={680} cy={360} r={15} fill={f > 56 ? GOLD : "#91ACF1"} />
        <rect x={320} y={445} width={380} height={60} rx={16} fill={INK} />
        {[0, 1, 2].map((i) => <g key={i} opacity={prog(f, 46 + i * 12, 56 + i * 12)}><Doc x={440 + i * 82} y={450 + prog(f, 48 + i * 12, 80 + i * 12) * 105} r={-8 + i * 8} s={1.35} /></g>)}
        {student(860, 620, 0.65, f > 94)}
      </>;
    case "submit":
      return <>
        <rect x={310} y={150} width={590} height={350} rx={28} fill={INK} />
        <rect x={335} y={175} width={540} height={295} rx={12} fill="#fff" />
        <path d="M250 510 H960 L900 555 H300Z" fill={BLUE} />
        <text x={385} y={235} fontSize={27} fontWeight={700} fill={BLUE}>STUDY LOAD</text>
        {[0, 1, 2].map((i) => <g key={i} opacity={prog(f, 38 + i * 12, 48 + i * 12)}><rect x={385} y={270 + i * 48} width={330 - i * 35} height={14} rx={7} fill="#D5E1FC" /><Check x={795} y={277 + i * 48} p={pop(f, 44 + i * 12) * 0.35} /></g>)}
        <g opacity={1 - prog(f, 62, 78)}><Doc x={140 + t * 350} y={450 - t * 130} r={t * 12} s={1.5} /></g>
        {student(155, 620, 0.65)}
      </>;
    case "advise":
      return <>
        <Person x={190} y={615} s={0.82} f={f} skin={skin} shirt={shirt} />
        <Person x={820} y={615} s={0.82} f={f} skin={1} shirt={2} />
        <rect x={320} y={450} width={390} height={28} rx={14} fill={GOLD} /><rect x={350} y={478} width={20} height={135} fill={BLUE} /><rect x={660} y={478} width={20} height={135} fill={BLUE} />
        <g transform={`translate(500 350) scale(${1.8 * pop(f, 38)})`}><Doc x={0} y={0} /></g>
        {[0, 1].map((i) => <g key={i} transform={`translate(${310 + i * 340} ${150 + i * 30}) scale(${pop(f, 24 + i * 28)})`}><rect x={-100} y={-50} width={200} height={90} rx={24} fill={i ? GOLD : BLUE} /><path d="M-40 38 L-60 74 L0 38Z" fill={i ? GOLD : BLUE} /><path d="M-55 -12 H55 M-55 10 H25" stroke={i ? INK : "#fff"} strokeWidth={8} strokeLinecap="round" /></g>)}
      </>;
    case "release":
      return <>
        <circle cx={500} cy={300} r={220 * pop(f, 16)} fill={GOLD} />
        <g transform={`translate(${340 + t * 190} ${280 - Math.sin(t * Math.PI) * 60}) rotate(${-12 + t * 12})`}>
          <Doc x={0} y={0} s={3.2} /><Check x={70} y={105} p={pop(f, 78)} />
        </g>
        {student(800, 620, 1.05, f > 78)}
        {final && Array.from({ length: 12 }, (_, i) => {
          const q = prog(f, 82, 124);
          const angle = i * Math.PI / 6;
          return <rect key={i} x={500 + Math.cos(angle) * q * 350} y={300 + Math.sin(angle) * q * 280 + q * q * 60} width={12} height={24} rx={3} fill={i % 2 ? BLUE : GOLD} opacity={q > 0 ? 1 - q : 0} transform={`rotate(${i * 30 + q * 120} ${500 + Math.cos(angle) * q * 350} ${300 + Math.sin(angle) * q * 280 + q * q * 60})`} />;
        })}
      </>;
    case "verify":
    case "grades":
    case "clearance":
      return <>
        <g transform={`translate(540 310) rotate(${-7 + t * 7})`}>
          <rect x={-190} y={-230} width={380} height={470} rx={28} fill="#fff" stroke={BLUE} strokeWidth={5} />
          <rect x={-70} y={-250} width={140} height={50} rx={16} fill={GOLD} />
          <text x={-145} y={-145} fontSize={28} fontWeight={700} fill={BLUE}>{step.kind === "grades" ? "GRADES" : step.kind === "clearance" ? "CLEARANCE" : "REQUIREMENTS"}</text>
          {[0, 1, 2].map((i) => <g key={i}><rect x={-140} y={-80 + i * 90} width={200} height={16} rx={8} fill="#D5E1FC" /><Check x={120} y={-70 + i * 90} p={pop(f, 30 + i * 18) * 0.55} /></g>)}
          {step.kind === "clearance" && <g transform={`translate(0 ${170 - (1 - prog(f, 62, 78)) * 90}) rotate(-10)`} opacity={prog(f, 62, 70)}><rect x={-150} y={-36} width={300} height={72} rx={10} fill={GOLD} /><text y={12} textAnchor="middle" fontSize={32} fontWeight={700} fill={INK}>SUBMITTED</text></g>}
        </g>
        {student(170, 620, 0.72)}
        <g opacity={1 - prog(f, 28, 44)}><Doc x={240 + t * 220} y={420 - t * 80} s={1.3} /></g>
      </>;
  }
};

const StepScene = ({ step, n, of, per, old }: { step: Step; n: number; of: number; per: number; old: boolean }) => {
  const f = useCurrentFrame();
  const final = n === of;
  const action = ACTION[step.kind];
  const paperCut = ["copy", "submit", "release"].includes(step.kind);
  const end = prog(f, per - 16, per - 1);
  return <AbsoluteFill style={{ fontFamily: font, background: old ? "#10275C" : WHITE, color: old ? "#fff" : INK }}>
    <svg width={1920} height={1080} style={{ position: "absolute" }}>
      <circle cx={1490} cy={490} r={500} fill={old ? "#173A7A" : "#E2EBFD"} />
      <path d="M790 810 H1810" stroke={old ? "#3E5E98" : "#BED0F2"} strokeWidth={3} />
      <text x={100} y={360} fontSize={280} fontWeight={800} fill={old ? "#2A4679" : "#DCE6FA"}>{String(n).padStart(2, "0")}</text>
    </svg>
    <div style={{ position: "absolute", left: 110, top: 88, fontSize: 26, fontWeight: 700, letterSpacing: 3, color: old ? GOLD : BLUE }}>{old ? "OLD STUDENT JOURNEY" : "NEW STUDENT JOURNEY"} / {n} OF {of}</div>
    <div style={{ position: "absolute", left: 110, top: 350, width: 650, opacity: prog(f, 4, 18), translate: `0 ${(1 - prog(f, 4, 22)) * 30}px` }}>
      <div style={{ fontSize: 70, fontWeight: 750, lineHeight: 1.06, letterSpacing: -2 }}>{final ? "Your official study load." : step.kind === "release" ? "Collect your grades." : action.lead}</div>
      <div style={{ fontSize: 28, lineHeight: 1.35, marginTop: 28, color: old ? "#C5D4EF" : SOFT }}>{step.title}{step.sub ? ` / ${step.sub}` : ""}</div>
      {step.window && <div style={{ display: "inline-block", marginTop: 26, padding: "12px 25px", background: GOLD, color: INK, borderRadius: 12, fontSize: 32, fontWeight: 750 }}>{step.window}</div>}
    </div>
    <svg viewBox="0 0 1000 650" style={{ position: "absolute", left: old ? 780 : 800, top: old ? 225 : 235, width: 1030, height: 670, overflow: "visible" }}>
      <g transform={`translate(${(1 - prog(f, 0, 20)) * 60} 0)`} opacity={prog(f, 0, 12)}><CampusAction step={step} f={f} old={old} final={final} /></g>
    </svg>
    <div style={{ position: "absolute", left: 110, bottom: 180, display: "flex", alignItems: "center", gap: 14, fontSize: 26, fontWeight: 700, color: old ? GOLD : BLUE, opacity: prog(f, 94, 108) }}><span style={{ width: 10, height: 10, borderRadius: "50%", background: GOLD }} />{final ? "Official study loads released" : action.result}</div>
    {paperCut && end > 0 && <svg width={1920} height={1080} style={{ position: "absolute" }}><Doc x={1320 - end * 360} y={550} s={1 + end * 34} r={-8 * (1 - end)} /></svg>}
    <Sfx at={paperCut ? per - 16 : 6} sound="promo2-air" volume={0.13} />
    <Sfx at={84} sound="promo2-chime" volume={final ? 0.3 : 0.16} />
  </AbsoluteFill>;
};


// A top-down campus map: the path through the posted steps, drawn as a
// student walks it.
const MapScene = ({ title, steps, old }: { title: string; steps: Step[]; old: boolean }) => {
  const f = useCurrentFrame();
  const rows = steps.length > 6 ? 3 : 2;
  const xs = [360, 960, 1560];
  const ys = rows === 3 ? [390, 620, 850] : [470, 790];
  const pts = steps.map((_, k) => {
    const r = Math.floor(k / 3);
    const c = k % 3;
    return { x: xs[r % 2 ? 2 - c : c], y: ys[r] };
  });
  const lens = pts.map((q, k) => (k ? Math.hypot(q.x - pts[k - 1].x, q.y - pts[k - 1].y) : 0));
  const total = lens.reduce((a, b) => a + b, 0);
  const t = prog(f, 24, 104);
  const dist = t * total;
  let acc = 0;
  let pos = pts[0];
  const reach: number[] = [0];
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
        <Person x={pos.x} y={pos.y + 156} s={0.28} f={f} walk={t > 0 && t < 1} skin={old ? 2 : 0} shirt={old ? 1 : 0} />
      </svg>
      {steps.map((step, k) => {
        const p = pop(f, 10 + (reach[k] / total) * 80);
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

const Track = ({ steps, timing, old }: { steps: Step[]; timing: ReturnType<typeof enrollmentTiming>["newSteps"]; old: boolean }) => {
  const f = useCurrentFrame();
  const start = timing[0].from;
  const found = timing.findIndex((slot) => f < slot.from - start + slot.frames);
  const active = found < 0 ? steps.length - 1 : found;
  const local = f - (timing[active].from - start);
  const pos = active > 0 ? active - 1 + prog(local, 0, 20) : 0;
  const x0 = 230;
  const x1 = 1700;
  const at = (k: number) => x0 + (k * (x1 - x0)) / (steps.length - 1);
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      {steps.map((step, i) => (
        <Sequence key={i} from={timing[i].from - start} durationInFrames={timing[i].frames} layout="none">
          <StepScene step={step} n={i + 1} of={steps.length} per={timing[i].frames} old={old} />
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

const Title = () => {
  const f = useCurrentFrame();
  const t = prog(f, 0, 30);
  const a = prog(f, 40, 70);
  const b = prog(f, 58, 88);
  const out = prog(f, TITLE - 14, TITLE);
  const chip = (text: string, pp: number) => (
    <div style={{ padding: "20px 44px", fontSize: 40, fontWeight: 700, borderRadius: 999, background: GOLD, color: INK, opacity: pp, translate: `0 ${(1 - pp) * 24}px`, boxShadow: "0 12px 30px rgba(11,16,32,.25)" }}>{text}</div>
  );
  return (
    <AbsoluteFill style={{ fontFamily: font, opacity: 1 - out }}>
      <BlueBackdrop />
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <Person x={170 + (1 - prog(f, 20, 70)) * -300} y={990} s={0.85} f={f} skin={0} shirt={0} walk={f < 70} wave={f >= 70} />
        <Person x={1750 + (1 - prog(f, 30, 80)) * 300} y={990} s={0.85} f={f} skin={2} shirt={1} walk={f < 80} wave={f >= 80} flip />
      </svg>
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", top: -150 }}>
        <div style={{ opacity: t, transform: `scale(${0.8 + t * 0.2})`, background: "#fff", borderRadius: "50%", padding: 14, boxShadow: "0 16px 40px rgba(11,16,32,.3)" }}>
          <Img src={staticFile(LOGO)} style={{ height: 150, display: "block" }} />
        </div>
        <div style={{ fontSize: 30, fontWeight: 700, color: GOLD, letterSpacing: 3, marginTop: 34, opacity: t }}>DANAO TECHNOLOGICAL COLLEGE</div>
        <div style={{ fontSize: 118, fontWeight: 700, letterSpacing: -2, marginTop: 12, opacity: t, color: "#fff" }}>How enrollment works</div>
        <div style={{ display: "flex", gap: 36, marginTop: 54 }}>
          {chip("New students · 6 steps", a)}
          {chip("Old students · 9 steps", b)}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Closing = () => {
  const f = useCurrentFrame();
  const col = (title: string, steps: Step[], from: number) => {
    const t = prog(f, from, from + 30);
    return (
      <div style={{ flex: 1, padding: 30, background: "#fff", borderRadius: 30, borderTop: `10px solid ${GOLD}`, boxShadow: "0 24px 64px rgba(11,16,32,.25)", opacity: t, translate: `0 ${(1 - t) * 30}px` }}>
        <div style={{ fontSize: 44, fontWeight: 700, color: BLUE }}>{title}</div>
        <div style={{ fontSize: 28, color: SOFT, marginTop: 8 }}>{steps.length} steps</div>
        <div style={{ marginTop: 22, display: "grid", gap: 10 }}>
          {steps.map((step, i) => (
            <div key={step.title} style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 25, lineHeight: 1.2, color: INK }}>
              <span style={{ flex: "none", width: 32, height: 32, borderRadius: "50%", background: GOLD, textAlign: "center", lineHeight: "32px", fontWeight: 700 }}>{i + 1}</span>
              <span>{step.title}{step.sub ? ` / ${step.sub}` : ""}{step.window ? ` · ${step.window}` : ""}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };
  const end = prog(f, 90, 120);
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <BlueBackdrop />
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <Person x={300} y={1070} s={0.72} f={f} skin={0} shirt={0} wave happy />
        <Person x={1620} y={1070} s={0.72} f={f} skin={2} shirt={1} wave happy flip />
      </svg>
      <div style={{ position: "absolute", left: 120, top: 80 }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: GOLD, letterSpacing: 2 }}>THE POSTED PATH</div>
        <div style={{ fontSize: 88, fontWeight: 700, color: "#fff", letterSpacing: -1 }}>Two paths, one goal</div>
      </div>
      <div style={{ position: "absolute", left: 120, right: 120, top: 260, display: "flex", gap: 40 }}>
        {col("New students", NEW, 14)}
        {col("Old students", OLD, 34)}
      </div>
      <div style={{ position: "absolute", left: 430, right: 430, bottom: 95, textAlign: "center", fontSize: 32, color: "#fff", opacity: end * 0.9 }}>
        Both paths finish at Window 3: official study loads
      </div>
    </AbsoluteFill>
  );
};

export const stepsMetadata: CalculateMetadataFunction<{ voice: VoiceClips }> = async () => {
  const voice = await loadVoice(FOLDER);
  return { props: { voice }, durationInFrames: enrollmentTiming(voice, NEW.length, OLD.length).total };
};

export const EnrollmentStepsDemo = ({ voice }: { voice: VoiceClips }) => {
  const timing = enrollmentTiming(voice, NEW.length, OLD.length);
  const slots = [timing.title, timing.mapNew, ...timing.newSteps, timing.mapOld, ...timing.oldSteps, timing.close];
  const lines = speak(slots.map(({ key, from, frames }) => ({ keys: [key], from: from + 18, frames: frames - 36 })), voice);
  lines.filter((l) => l.tooLong).forEach((l) => console.warn(`Voiceover ${l.key} is too long for its scene.`));
  return (
    <AbsoluteFill style={{ backgroundColor: "#EAF1FF" }}>
      <Audio
        src={staticFile("assets/audio/promo2-music.wav")}
        loop
        volume={(frame) =>
          interpolate(frame, [0, 30, timing.total - 60, timing.total - 1], [0, 1, 1, 0], clamp) *
          MUSIC *
          duck(frame, lines)
        }
      />
      <Voiceover lines={lines} folder={FOLDER} />
      <Sequence name="Introduction" durationInFrames={timing.title.frames}>
        <Title frames={timing.title.frames} />
      </Sequence>
      <Sequence name="New student route" from={timing.mapNew.from} durationInFrames={timing.mapNew.frames}>
        <MapScene title="For new students" steps={NEW} old={false} />
      </Sequence>
      <Sequence name="Old student route" from={timing.mapOld.from} durationInFrames={timing.mapOld.frames}>
        <MapScene title="For old students" steps={OLD} old />
      </Sequence>
      <Sequence name="New student journey" from={timing.newSteps[0].from} durationInFrames={timing.mapOld.from - timing.newSteps[0].from}>
        <Track steps={NEW} timing={timing.newSteps} old={false} />
      </Sequence>
      <Sequence name="Old student journey" from={timing.oldSteps[0].from} durationInFrames={timing.close.from - timing.oldSteps[0].from}>
        <Track steps={OLD} timing={timing.oldSteps} old />
      </Sequence>
      <Sequence name="Enrollment recap" from={timing.close.from} durationInFrames={timing.close.frames}>
        <Closing />
      </Sequence>
    </AbsoluteFill>
  );
};
