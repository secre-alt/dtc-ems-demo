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
  interpolate,
  staticFile,
} from "remotion";
import { Seq, TimeScaleContext, useFrame } from "./lib/timescale";
import { enrollmentMusicMix } from "./config/enrollment-music";
import { enrollmentMapStops, enrollmentTiming } from "./config/enrollment-timing";
import { enrollmentHand, enrollmentMove, enrollmentWipe } from "./config/enrollment-motion";
import { clamp, font } from "./components/flow/shared";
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
const MINT = "#F0F8F3";
const TEAL = "#236A59";
const INK = "#0B1020";
const SOFT = "#46546F";
const MUSIC = 0.32;
export const FOLDER = "assets/demos-voiceover";

export type Kind = "verify" | "pay" | "clinic" | "copy" | "submit" | "release" | "advise" | "grades" | "clearance";
export type Step = { title: string; sub?: string; window?: string; icon: IconName; kind: Kind };

// Exactly as posted. Windows are where the step happens.
export const NEW: Step[] = [
  { title: "Verification of results", sub: "Evaluation of requirements", icon: "Check", kind: "verify" },
  { title: "Payment", window: "Window 1", icon: "Pay", kind: "pay" },
  { title: "Clinic · Medical screening", icon: "People", kind: "clinic" },
  { title: "Copying of study loads", icon: "Request", kind: "copy" },
  { title: "Submission & encoding of study loads", window: "Window 2", icon: "Enroll", kind: "submit" },
  { title: "Releasing of official study loads", window: "Window 3", icon: "Check", kind: "release" },
];
export const OLD: Step[] = [
  { title: "Verification of clearance", window: "Window 2", icon: "Check", kind: "clearance" },
  { title: "Releasing of grades", icon: "Check", kind: "release" },
  { title: "Payment", window: "Window 1", icon: "Pay", kind: "pay" },
  { title: "Clinic · Medical screening", icon: "People", kind: "clinic" },
  { title: "Evaluation of grades", icon: "Check", kind: "grades" },
  { title: "Academic advising", icon: "People", kind: "advise" },
  { title: "Copying of study loads", icon: "Request", kind: "copy" },
  { title: "Submission & encoding of study loads", window: "Window 2", icon: "Enroll", kind: "submit" },
  { title: "Releasing of official study loads", window: "Window 3", icon: "Check", kind: "release" },
];

// Everything is timed in 30 fps frames and rendered at 60 fps for smoother motion.
export const STEPS_FPS = 60;
const SCALE = STEPS_FPS / 30;
export const STEPS_TOTAL = enrollmentTiming({}).total * SCALE;

const ease = Easing.bezier(0.2, 0.8, 0.2, 1);
const prog = (f: number, from: number, to: number) =>
  interpolate(f, [from, to], [0, 1], { ...clamp, easing: ease });

const WHITE = "#F4F8FF";
const SKINS = ["#F2C9A0", "#E8B88D", "#DDA878"];
const HAIR = ["#1B1B2F", "#231C19", "#151820"];
const SHIRTS = [GOLD, "#FFFFFF", BLUE, "#FF8A5B"];

const pop = (f: number, at: number) =>
  interpolate(f, [at, at + 14], [0, 1], { ...clamp, easing: Easing.bezier(0.34, 1.56, 0.44, 1) });

// Campus illustrations share a four-head silhouette and a fixed floor at y=0.
// The smaller face, tailored uniform and long legs read as young adults.
const SKIN_SHADE = ["#E5AE82", "#CF986E", "#C58E61"];
const CLOTH_SHADE: Record<string, string> = { [GOLD]: "#E0A300", "#FFFFFF": "#D2DCF4", [BLUE]: "#0A37A8", "#FF8A5B": "#E0623A" };
const EDGE = "rgba(11,16,32,.42)";

const Arm = ({ x, a, b, cloth, shade, skin, short = false, slim = false }: { x: number; a: number; b: number; cloth: string; shade: string; skin: string; short?: boolean; slim?: boolean }) => (
  <g transform={`translate(${x} -225) rotate(${a}) scale(${slim ? 0.82 : 1} 1)`}>
    <rect x={-12} y={-6} width={24} height={48} rx={12} fill={short ? skin : cloth} stroke={EDGE} strokeWidth={3} />
    {short ? <path d="M-14 0 Q0 -16 14 0 L14 23 H-14Z" fill={cloth} stroke={EDGE} strokeWidth={3} strokeLinejoin="round" /> : <rect x={3} y={0} width={7} height={35} rx={3.5} fill={shade} opacity={0.25} />}
    <g transform={`translate(0 34) rotate(${b})`}>
      <rect x={-10} y={-4} width={20} height={43} rx={10} fill={short ? skin : cloth} stroke={EDGE} strokeWidth={3} />
      <path d="M-8 34 Q-12 39 -10 48 Q-8 56 1 55 Q10 54 10 46 L10 40 Q17 38 14 33 Q11 29 6 35 Q-2 30 -8 34Z" fill={skin} stroke={EDGE} strokeWidth={3} strokeLinejoin="round" />
    </g>
  </g>
);

export const Person = ({
  x, y, s = 1, f, gait = f / 5, skin = 0, shirt = 0, walk = false, wave = false, flip = false, headset = false, staff = false, happy = false, hold = false, reach = 0, look = 0, turn = 0, nod = 0, accent = BLUE,
}: {
  x: number; y: number; s?: number; f: number; gait?: number; skin?: number; shirt?: number;
  walk?: boolean | number; wave?: boolean | number; flip?: boolean | number; headset?: boolean; staff?: boolean; happy?: boolean; hold?: boolean; reach?: number; look?: number; turn?: number; nod?: number; accent?: string;
}) => {
  const isStaff = staff || headset;
  const female = isStaff ? shirt === 1 : skin % 3 === 2;
  const id = useId().replace(/\W/g, "");
  const step = Math.sin(gait) * Number(walk);
  const bob = -Math.abs(step) * 4 - Math.sin(f / 28 + skin) * 0.75 * (1 - Number(walk));
  const follow = Math.sin(gait - 0.6) * Number(walk);
  const sk = SKINS[skin % 3];
  const skShade = SKIN_SHADE[skin % 3];
  const cloth = isStaff ? SHIRTS[shirt % 4] : "#D5E8C8";
  const shade = isStaff ? CLOTH_SHADE[cloth] : "#ACC69E";
  const hair = HAIR[skin % 3];
  const blinkFrame = (f + skin * 23) % 113;
  const blink = interpolate(blinkFrame, [0, 104, 107, 109, 112], [1, 1, 0.08, 0.08, 1], clamp);
  const style = isStaff ? (shirt === 1 ? 2 : 0) : skin % 3;
  const wv = Math.sin(f / 7 + skin) * 9 * Number(wave);
  const hairSway = Math.sin(f / 11 + skin) * 1.2 + step * 2.2;
  return (
    <g transform={`translate(${x} ${y}) scale(${Math.cos(Number(flip) * Math.PI) * s} ${s})`}>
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
      <ellipse cy={2} rx={62} ry={8} fill="rgba(11,16,32,.09)" />
      <ellipse cy={2} rx={40} ry={4} fill="rgba(11,16,32,.09)" />
      <g transform={`translate(0 ${bob})`}>
      {/* back arm */}
      <Arm x={female ? -34 : -40} slim={female} a={12 + step * 18} b={12} cloth={cloth} shade={shade} skin={sk} short={!isStaff} />
      {/* legs and shoes */}
      {[-1, 1].map((d) => {
        const angle = step * 6 * d;
        const lift = Math.max(0, Math.cos(gait) * d) * Number(walk) * 7;
        // Compensate hip rotation and body bob so the supporting sole stays grounded.
        const ground = 142 * (1 - Math.cos(angle * Math.PI / 180)) - bob - lift;
        return <g key={d} transform={`translate(${d * 22} ${-142 + ground}) rotate(${angle})`}>
          {female ? <>
            <path d="M-11 -5 H11 L9 126 H-9Z" fill={`url(#skin${id})`} stroke={EDGE} strokeWidth={2.5} />
            {!isStaff && <path d="M-10 84 H10 L9.5 124 H-9.5Z" fill="#F4F7F2" stroke={EDGE} strokeWidth={2} />}
            {!isStaff && <path d="M-10 90 H10" stroke="#9FB89A" strokeWidth={2} />}
          </> : <path d="M-14 -5 H14 L12 126 H-12Z" fill={isStaff ? "#253655" : d < 0 ? "#526C43" : "#627E50"} stroke={EDGE} strokeWidth={2.5} />}
          {!isStaff && !female && [-6, 0, 6].map((px) => <path key={px} d={`M${px} 3 V119`} stroke="#314F34" strokeWidth={1} opacity={0.3} />)}
          <path d={`M-12 125 Q0 121 12 125 L${d > 0 ? 23 : 17} 133 Q26 139 19 142 H-18 Q-23 139 -20 132Z`} fill="#252A34" stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" />
          <path d="M-17 139 H19 M-5 130 H7" stroke="#67707C" strokeWidth={2} strokeLinecap="round" />
        </g>;
      })}
      {female && <g>
        <path d={`M-31 -153 L31 -153 Q41 -112 ${33 + step * 2} -50 Q0 -42 ${-33 + step * 2} -50 Q-41 -112 -31 -153Z`} fill={isStaff ? "#253655" : "#5D7A4C"} stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" />
        <path d={`M0 -88 L0 -46`} stroke="#000" strokeWidth={1.5} opacity={0.2} />
        <path d="M-30 -150 Q0 -143 30 -150" stroke="#000" strokeWidth={4} fill="none" opacity={0.15} />
      </g>}
      {/* torso: base, shade, edge */}
      <g>
        <path d="M-11 -265 V-238 Q0 -229 11 -238 V-265Z" fill={sk} stroke={EDGE} strokeWidth={2.5} />
        <path d={female ? "M-15 -246 L-30 -239 Q-35 -233 -34 -218 L-29 -178 Q-26 -163 -28 -148 Q0 -143 28 -148 Q26 -163 29 -178 L34 -218 Q35 -233 30 -239 L15 -246Z" : "M-17 -246 L-39 -237 Q-45 -232 -43 -215 L-35 -155 L-37 -143 Q0 -136 37 -143 L35 -155 L43 -215 Q45 -232 39 -237 L17 -246Z"} fill={`url(#cloth${id})`} stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" />
        <path d="M28 -213 L25 -157 M-29 -162 L-18 -158" stroke={shade} strokeWidth={2} opacity={0.5} strokeLinecap="round" />
        <path d="M0 -232 V-145" stroke={isStaff ? shade : "#91AF86"} strokeWidth={1.5} />
        {[-216, -199, -157].map((cy) => <circle key={cy} cx={4} cy={cy} r={1.5} fill={isStaff ? shade : "#75936C"} />)}
        {female ? <path d="M-16 -248 Q-25 -233 -8 -226 Q-2 -231 0 -236 Q2 -231 8 -226 Q25 -233 16 -248 Q0 -241 -16 -248Z" fill={isStaff ? "#FFFFFF" : "#E4EFDC"} stroke={EDGE} strokeWidth={2} strokeLinejoin="round" /> : <path d="M-19 -245 L-10 -226 L0 -237 L10 -226 L19 -245 L11 -249 Q0 -241 -11 -249Z" fill={isStaff ? "#FFFFFF" : "#E4EFDC"} stroke={EDGE} strokeWidth={2} strokeLinejoin="round" />}
        <path d="M14 -214 H30 V-198 Q22 -194 14 -198Z" fill="none" stroke={shade} strokeWidth={1.5} />
        {!isStaff && <g transform={`rotate(${follow * -3} 0 -232)`}>
          <path d="M-12 -231 L0 -184 L12 -231" stroke="#244D38" strokeWidth={3.5} fill="none" strokeLinejoin="round" />
          <rect x={-2} y={-187} width={4} height={6} rx={1} fill="#BDA773" />
          <rect x={-9} y={-181} width={18} height={24} rx={2} fill="#F6F6ED" stroke="#536657" strokeWidth={1.5} />
          <circle cy={-174} r={3} fill="#A4ABA4" />
          <path d="M-4 -167 H4 M-4 -164 H2" stroke="#98A498" strokeWidth={1.5} strokeLinecap="round" />
        </g>}
        {female && <path d="M-13 -203 Q-8 -190 -12 -178 M13 -203 Q8 -190 12 -178" stroke={shade} strokeWidth={1.8} fill="none" strokeLinecap="round" opacity={0.45} />}
        {female && <g transform="translate(0 -238)">
          <path d="M0 0 L-14 -8 L-14 8Z M0 0 L14 -8 L14 8Z" fill={GOLD} stroke={EDGE} strokeWidth={2} strokeLinejoin="round" />
          <circle r={4} fill="#C9951A" stroke={EDGE} strokeWidth={1.5} />
        </g>}
        {isStaff ? (
          <g transform="translate(0 -43)">
            <path d="M-20 -196 Q-24 -150 -14 -128" stroke={GOLD} strokeWidth={5} fill="none" strokeLinecap="round" />
            <rect x={-26} y={-136} width={24} height={32} rx={6} fill="#fff" stroke={BLUE} strokeWidth={3} />
            <circle cx={-14} cy={-124} r={5} fill={BLUE} />
          </g>
        ) : null}
      </g>
      {/* front arm */}
      <Arm x={female ? 34 : 40} slim={female} a={hold ? -48 : -12 - step * 18 - reach * 48 + (-108 + step * 18) * Number(wave)} b={hold ? -50 : -12 - reach * 36 - 23 * Number(wave) + wv} cloth={cloth} shade={shade} skin={sk} short={!isStaff} />
      {/* head */}
      <g transform={`rotate(${Math.sin(f / 34 + skin) * 0.8 + Number(wave) * -3 + look * 3 + nod * 5} 0 -292) translate(0 ${female ? -295 : -292}) scale(0.64) translate(0 262)`}>
      {female && <g transform={`rotate(${hairSway * 0.7} 0 -300)`}>
        <path d={`M-74 -268 C-84 -346 -30 -354 0 -354 C40 -354 86 -342 76 -268 L${78 + hairSway} -212 Q${64 + hairSway} -190 ${44 + hairSway} -204 L${-44 + hairSway} -204 Q${-64 + hairSway} -190 ${-78 + hairSway} -212Z`} fill={hair} stroke={EDGE} strokeWidth={3.5} strokeLinejoin="round" />
        <path d={`M${-62 + hairSway} -216 Q${-52 + hairSway} -204 ${-42 + hairSway} -206 M${62 + hairSway} -216 Q${52 + hairSway} -204 ${42 + hairSway} -206`} stroke="#fff" strokeOpacity={0.18} strokeWidth={3} fill="none" strokeLinecap="round" />
      </g>}
      <circle cx={-62} cy={-258} r={13} fill={sk} stroke={EDGE} strokeWidth={4} />
      <circle cx={62} cy={-258} r={13} fill={sk} stroke={EDGE} strokeWidth={4} />
      <path d="M-63 -269 C-66 -309 -37 -325 0 -325 C39 -325 66 -305 63 -269 L60 -241 C57 -213 27 -199 0 -199 C-28 -199 -57 -214 -60 -241Z" fill={`url(#skin${id})`} stroke={EDGE} strokeWidth={3.5} />
      <path d="M-64 -258 Q-58 -263 -56 -252 M64 -258 Q58 -263 56 -252" stroke={skShade} strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* hair: three styles */}
      {style === 0 && !isStaff && !female && <path d="M-64 -268 Q-74 -292 -60 -308 L-68 -315 Q-43 -316 -30 -330 Q6 -350 40 -333 Q62 -323 65 -297 L64 -266 Q52 -287 31 -296 Q4 -276 -27 -281 L-40 -277 L-37 -290 Q-57 -281 -64 -268Z" fill={hair} stroke={EDGE} strokeWidth={4} strokeLinejoin="round" />}
      {isStaff && style === 0 && !female && <g>
        <path d="M-65 -252 L-68 -288 Q-68 -325 -33 -333 Q1 -347 36 -331 Q68 -321 67 -284 L63 -252 L51 -267 L48 -290 Q21 -274 -14 -280 L-31 -288 Q-42 -271 -54 -270 L-56 -252Z" fill={hair} stroke={EDGE} strokeWidth={3.5} strokeLinejoin="round" />
        <path d="M-44 -308 Q-15 -325 16 -315 M28 -310 L43 -301" fill="none" stroke="#645B56" strokeWidth={3} strokeLinecap="round" opacity={0.45} />
      </g>}
      {style === 1 && !isStaff && !female && <path d="M-65 -254 L-67 -288 Q-64 -333 -12 -335 Q40 -339 62 -305 L65 -258 L53 -265 L47 -294 Q19 -275 -12 -282 L-29 -292 Q-39 -272 -53 -266 L-54 -253Z" fill={hair} stroke={EDGE} strokeWidth={3.5} />}
      {female && <g>
        <path d={`M-64 -266 C-67 -320 -30 -341 8 -339 C46 -337 68 -309 64 -264 C50 -299 28 -307 8 -299 C-12 -291 -32 -279 -64 -266Z`} fill={hair} stroke={EDGE} strokeWidth={3.5} strokeLinejoin="round" />
        <path d={`M-63 -262 C-71 -240 -69 -222 ${-60 + hairSway * 0.5} -208 Q-50 -222 -49 -243Z M63 -262 C71 -240 69 -222 ${60 + hairSway * 0.5} -208 Q50 -222 49 -243Z`} fill={hair} stroke={EDGE} strokeWidth={3} strokeLinejoin="round" />
        <path d="M-36 -322 Q-8 -337 28 -325 M-10 -300 Q8 -311 30 -304" stroke="#fff" strokeOpacity={0.3} strokeWidth={4} fill="none" strokeLinecap="round" />
        <path d="M-30 -296 Q-14 -306 2 -300 M12 -330 Q22 -318 18 -304" stroke="#000" strokeOpacity={0.18} strokeWidth={2} fill="none" strokeLinecap="round" />
        {!isStaff && <g transform="translate(52 -300) rotate(-18)"><path d="M0 0 L-17 -10 L-17 10Z M0 0 L17 -10 L17 10Z" fill={GOLD} stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" /><circle r={4.5} fill="#C9951A" /></g>}
      </g>}
      <path d="M-46 -303 Q-29 -318 -12 -317" stroke="rgba(255,255,255,.25)" strokeWidth={3} fill="none" strokeLinecap="round" />
      {/* face: `turn` slides the features sideways so the head looks toward that side */}
      <g transform={`translate(${turn * 12} 0)`}>
      {[-24, 24].map((cx) => (
        <g key={cx} transform={`translate(${look * 3} 0)`}>
          <ellipse cx={cx} cy={-256} rx={6.5} ry={((happy ? 7 : 9) + (female ? 1.5 : 0)) * blink} fill="#35271F" />
          <circle cx={cx - 1.5} cy={-259} r={1.8} fill="#fff" opacity={blink > 0.5 ? 1 : 0} />
          {female && <path d={`M${cx + (cx < 0 ? -6 : 6)} -260 L${cx + (cx < 0 ? -12 : 12)} -265 M${cx + (cx < 0 ? -6 : 6)} -254 L${cx + (cx < 0 ? -12 : 12)} -256`} stroke="#35271F" strokeWidth={2.6} strokeLinecap="round" opacity={blink > 0.5 ? 1 : 0} />}
          <path d={`M${cx - 10} -281 Q${cx} -286 ${cx + 10} -281`} stroke={hair} strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      ))}
      <ellipse cx={-40} cy={-237} rx={9} ry={5} fill="#EF897E" opacity={female ? 0.22 : 0.1} />
      <ellipse cx={40} cy={-237} rx={9} ry={5} fill="#EF897E" opacity={female ? 0.22 : 0.1} />
      <path d="M-2 -243 Q3 -238 6 -242" stroke={skShade} strokeWidth={2.5} fill="none" strokeLinecap="round" />
      {happy ? <path d="M-11 -231 Q0 -227 11 -231 Q6 -217 0 -218 Q-6 -217 -11 -231Z" fill="#683B3B" stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" /> : <path d="M-11 -230 Q0 -220 11 -230" stroke={female ? "#A04E50" : "#0B1020"} strokeWidth={3} fill="none" strokeLinecap="round" />}
      </g>
      {headset && (
        <g>
          <path d="M-66 -262 A66 66 0 0 1 66 -262" stroke={accent} strokeWidth={8} fill="none" strokeLinecap="round" />
          <rect x={-76} y={-276} width={20} height={40} rx={9} fill={accent} stroke="#fff" strokeWidth={3} />
          <path d="M-66 -238 Q-60 -214 -34 -218" stroke={accent} strokeWidth={5} fill="none" strokeLinecap="round" />
          <circle cx={-32} cy={-218} r={6} fill={GOLD} />
        </g>
      )}
      </g>
      {hold && <g transform={`rotate(${follow * 1.5} 40 -225)`}>
        <g transform="translate(150 -185) rotate(-8) scale(0.9)">
          <Doc x={0} y={0} />
          <path d="M-46 -20 Q-41 -25 -36 -21 L-31 -16 Q-29 -11 -33 -8 Q-37 -5 -42 -9 L-47 -13Z" fill={sk} stroke={EDGE} strokeWidth={2.5} strokeLinejoin="round" />
        </g>
      </g>}
      </g>
    </g>
  );
};

export const EnrollmentCharacterSheet = () => {
  const f = useFrame();
  return (
    <AbsoluteFill style={{ background: WHITE, fontFamily: font }}>
      <svg width={1920} height={1080}>
        <text x={100} y={92} fontSize={48} fontWeight={700} fill={INK}>DTC campus characters</text>
        <text x={100} y={136} fontSize={25} fill={SOFT}>Mint uniforms · green trousers or pencil skirt · black shoes · school IDs</text>
        {["Neutral", "Walking", "Waving", "Happy / mirrored"].map((label, i) => (
          <text key={label} x={450 + i * 400} y={206} textAnchor="middle" fontSize={28} fill={BLUE} fontWeight={700}>{label}</text>
        ))}
        {[0, 2].map((skin, row) => (
          <g key={skin}>
            <text x={100} y={380 + row * 430} fontSize={26} fill={INK} fontWeight={700}>{row === 0 ? "Boy · side part" : "Girl · soft bob"}</text>
            <text x={100} y={416 + row * 430} fontSize={22} fill={SOFT}>Mint uniform</text>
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
export const HEAD: Record<string, string> = {
  "Verification of results": "Verification & evaluation",
  Payment: "Pay",
  "Clinic \u00b7 Medical screening": "Medical screening",
  "Copying of study loads": "Copy study loads",
  "Submission & encoding of study loads": "Submit & encode",
  "Releasing of official study loads": "Official study loads",
  "Verification of clearance": "Verify your clearance",
  "Releasing of grades": "Get your grades",
  "Evaluation of grades": "Grades evaluated",
  "Academic advising": "Academic advising",
};

const SceneWipe = ({ frame, frames }: { frame: number; frames: number }) => {
  const x = enrollmentWipe(frame, frames);
  return x === null ? null : <AbsoluteFill style={{ background: BLUE, borderLeft: `12px solid ${GOLD}`, boxSizing: "border-box", transform: `translateX(${x * 100}%)`, pointerEvents: "none" }} />;
};

const CampusSet = ({ step, f, old }: { step: Step; f: number; old: boolean }) => (
  <g opacity={prog(f, 0, 16)} transform={`translate(0 ${(1 - prog(f, 0, 20)) * 16})`}>
    <rect x={20} y={20} width={960} height={610} rx={32} fill={old ? "#E0EFE5" : "#E5EDFC"} />
    <path d="M20 540 H980 V598 Q980 630 948 630 H52 Q20 630 20 598Z" fill={old ? "#C9DFD1" : "#CFDCF3"} />
    <path d="M20 540 H980" stroke={old ? "#ACCDBB" : "#B4C8E9"} strokeWidth={4} />
    {[80, 740].map((x) => <g key={x}>
      <rect x={x} y={60} width={180} height={142} rx={12} fill="#fff" />
      <path d={`M${x + 90} 60 V202 M${x} 131 H${x + 180}`} stroke={old ? "#C4DDCE" : "#D2DFF3"} strokeWidth={7} />
      <path d={`M${x + 14} 74 H${x + 78} L${x + 14} 138Z`} fill="#FFF2C9" />
    </g>)}
    <rect x={80} y={220} width={step.window ? 170 : 240} height={38} rx={8} fill="#fff" />
    <text x={98} y={245} fontSize={18} fontWeight={700} fill={old ? TEAL : BLUE}>{step.window?.toUpperCase() ?? (step.kind === "clinic" ? "DTC CLINIC" : "STUDENT SERVICES")}</text>
    <g transform={`translate(70 605) rotate(${Math.sin(f / 40) * 1.2} 0 -60)`}>
      <path d="M0 -30 C-80 -75 -45 -125 0 -62 C15 -150 70 -115 15 -40 C75 -90 90 -35 0 -25Z" fill="#749C79" />
      <path d="M-30 -38 H30 L22 14 H-22Z" fill="#fff" />
    </g>
  </g>
);

const CampusAction = ({ step, f, old, final }: { step: Step; f: number; old: boolean; final: boolean }) => {
  const t = enrollmentMove(f, 30, 86).progress;
  const arrive = enrollmentMove(f, 8, 30);
  const skin = old ? 2 : 0;
  const shirt = old ? 1 : 0;
  const gesture = prog(f, 32, 48) * (1 - prog(f, 78, 98));
  const receive = enrollmentMove(f, 76, 96).progress;
  const reach = step.kind === "clearance" ? 0 : step.kind === "pay" ? gesture * 0.6 * (1 - receive) + receive * 0.8 : gesture * 0.6;
  const hand = enrollmentHand(reach, old);
  const receipt = enrollmentMove(f, 76, 104).progress;
  const receiptScale = 1.7 - receipt * 0.8;
  const receiptAngle = -8 * receipt * Math.PI / 180;
  const handX = 180 + hand.x * 0.75;
  const handY = 590 + (hand.y - Math.sin(f / 28 + skin) * 0.75) * 0.75;
  const acknowledge = Math.sin(prog(f, 94, 116) * Math.PI);
  const student = (x: number, y: number, scale = 0.75, happy = false) =>
    <g opacity={prog(f, 8, 20)}>
      <Person x={x + (x > 500 ? 1 : -1) * (1 - arrive.progress) * 56} y={y} s={scale} f={f} gait={arrive.progress * 56 / 18} walk={arrive.walk} flip={x > 500} skin={skin} shirt={shirt} look={0.8} reach={reach} nod={acknowledge} happy={happy} wave={happy ? prog(f, 88, 100) * (1 - prog(f, 116, 132)) : false} />
    </g>;
  switch (step.kind) {
    case "pay":
      return <>
        <Person x={760} y={430} s={0.82} f={f} skin={1} shirt={2} headset look={-0.7} nod={Math.sin(prog(f, 34, 54) * Math.PI)} />
        <rect x={580} y={330} width={330} height={250} rx={28} fill={BLUE} />
        <rect x={560} y={310} width={370} height={24} rx={12} fill={GOLD} />
        {student(180, 590)}
        {[0, 1, 2].map((i) => {
          const q = enrollmentMove(f, 30 + i * 9, 54 + i * 9).progress;
          return <g key={i} opacity={1 - prog(f, 76, 88)} transform={`translate(${240 + q * (380 + i * 55)} ${390 - Math.sin(q * Math.PI) * 160 - q * 120}) scale(${pop(f, 20 + i * 8)})`}>
            <circle r={34} fill={GOLD} stroke={INK} strokeWidth={3} /><text y={12} textAnchor="middle" fontSize={36} fontWeight={700} fill={INK}>{"\u20b1"}</text>
          </g>;
        })}
        <g transform={`translate(${660 + receipt * (handX + Math.cos(receiptAngle) * 42 * receiptScale - 660)} ${320 + receipt * (handY + Math.sin(receiptAngle) * 42 * receiptScale - 320)}) rotate(${-8 * receipt})`}>
          <g transform={`scale(${pop(f, 72) * receiptScale})`}><Doc x={0} y={0} /><text y={46} textAnchor="middle" fill={BLUE} fontSize={11} fontWeight={700}>RECEIPT</text></g>
        </g>
      </>;
    case "clinic":
      return <>
        <rect x={260} y={70} width={650} height={340} rx={30} fill="#fff" stroke={BLUE} strokeWidth={4} />
        <path d="M790 105 H830 V145 H870 V185 H830 V225 H790 V185 H750 V145 H790Z" fill={BLUE} />
        <path d="M300 290 H390 L420 250 L460 335 L500 275 L530 290 H690" fill="none" stroke={BLUE} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={550} strokeDashoffset={550 * (1 - t)} />
        <g opacity={prog(f, 20, 36)}>
          <rect x={325} y={482} width={190} height={18} rx={9} fill={BLUE} />
          <path d="M345 500 V600 M495 500 V600 M345 575 H495" stroke="#879FC5" strokeWidth={12} strokeLinecap="round" />
          <circle cx={345} cy={605} r={10} fill={INK} /><circle cx={495} cy={605} r={10} fill={INK} />
          <path d={`M${530 - t * 130} ${450 - Math.sin(t * Math.PI) * 35} Q350 430 ${250 + hand.x * 0.8} ${610 + (hand.y - Math.sin(f / 28 + skin) * 0.75) * 0.8}`} fill="none" stroke={BLUE} strokeWidth={5} opacity={prog(f, 36, 50)} />
        </g>
        {student(250, 610, 0.8)}
        <Person x={760} y={610} s={0.8} f={f} skin={1} shirt={1} staff look={-0.8} nod={acknowledge} flip reach={gesture * 0.7} />
        <g transform={`translate(${530 - t * 130} ${450 - Math.sin(t * Math.PI) * 35})`}><rect x={-45} y={-32} width={90} height={64} rx={18} fill={BLUE} /><circle r={18} fill="#fff" /><path d={`M0 0 L${Math.cos(-2 + t * 3) * 14} ${Math.sin(-2 + t * 3) * 14}`} stroke={BLUE} strokeWidth={4} /></g>
      </>;
    case "copy": {
      // Copied by hand: the student writes the study load onto a blank sheet.
      const rows = [0, 1, 2, 3].map((i) => prog(f, 30 + i * 17, 44 + i * 17));
      const row = Math.min(3, Math.max(0, Math.floor((f - 30) / 17)));
      const penX = 468 + (row % 2 ? 6 : 0) + rows[row] * 250 - row * 10;
      const penY = 484 + row * 15 + Math.sin(f * 1.3) * 1.5 * (rows[row] > 0 && rows[row] < 1 ? 1 : 0);
      const wavy = (n: number) => "q 5 -7 10 0" + " t 10 0".repeat(n - 1);
      const done = prog(f, 104, 128);
      return <>
        <rect x={230} y={545} width={560} height={120} rx={26} fill={BLUE} />
        <rect x={214} y={528} width={592} height={30} rx={15} fill="#2B64F0" />
        <g opacity={1 - done * 0.0}>
          <Doc x={320} y={422} s={1.55} r={-4} />
          <path d="M392 420 L440 480" stroke={GOLD} strokeWidth={4} strokeLinecap="round" strokeDasharray="2 10" opacity={prog(f, 20, 30) * (1 - prog(f, 100, 108))} />
        </g>
        <g opacity={1 - done}>
          <polygon points="452,470 770,470 800,530 424,530" fill="#fff" stroke="#BACBED" strokeWidth={3} strokeLinejoin="round" />
          {rows.map((r, i) => <path key={i} d={`M${470 + (i % 2) * 4 - i * 8} ${487 + i * 15} ${wavy(26)}`} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - r} fill="none" stroke={BLUE} strokeWidth={3} strokeLinecap="round" opacity={r > 0 ? 1 : 0} />)}
        </g>
        <g opacity={prog(f, 26, 34) * (1 - prog(f, 96, 104))} transform={`translate(${penX} ${penY}) rotate(-52)`}>
          <rect x={-5} y={-62} width={10} height={54} rx={4} fill={GOLD} stroke={INK} strokeWidth={2} />
          <path d="M-5 -8 L0 6 L5 -8Z" fill="#F3D7B5" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          <path d="M-1.5 0 L0 6 L1.5 0Z" fill={INK} />
        </g>
        <g opacity={done} transform={`translate(${(1 - done) * -190} ${(1 - done) * 100})`}><Doc x={790} y={400} s={1.35} r={6} /></g>
        {student(900, 620, 0.65, f > 94)}
      </>;
    }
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
        <Person x={190} y={615} s={0.82} f={f} skin={skin} shirt={shirt} look={0.8} nod={acknowledge} reach={gesture * 0.4} />
        <Person x={820} y={615} s={0.82} f={f} skin={1} shirt={2} staff look={-0.8} nod={Math.sin(prog(f, 54, 80) * Math.PI)} flip reach={gesture * 0.5} />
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
    case "clearance":
      return <>
        <Person x={800} y={550} s={0.82} f={f} skin={1} shirt={2} staff flip look={0.8} reach={gesture * 0.35} nod={acknowledge} />
        <rect x={390} y={466} width={530} height={154} rx={24} fill={BLUE} />
        <rect x={370} y={452} width={570} height={20} rx={10} fill={GOLD} />
        <text x={430} y={138} fontSize={18} fontWeight={700} fill={TEAL}>STAFF RECORDS</text>
        <rect x={430} y={170} width={260} height={282} rx={18} fill="#fff" stroke={BLUE} strokeWidth={4} />
        <rect x={450} y={155} width={130} height={28} rx={8} fill={GOLD} />
        <text x={455} y={220} fontSize={23} fontWeight={700} fill={BLUE}>CLEARANCE</text>
        <path d="M455 260 H650 M455 290 H590" stroke="#D5E1FC" strokeWidth={12} strokeLinecap="round" />
        <path d={`M450 ${250 + enrollmentMove(f, 32, 62).progress * 70} H670`} stroke={TEAL} strokeWidth={4} opacity={prog(f, 30, 36) * (1 - prog(f, 62, 70))} />
        <Check x={560} y={350} p={pop(f, 62) * 0.7} />
        <text x={560} y={414} textAnchor="middle" fontSize={26} fontWeight={700} fill={TEAL} opacity={prog(f, 76, 86)}>VERIFIED</text>
        {student(170, 620, 0.72)}
      </>;
    case "verify":
    case "grades":
      return <>
        <g transform={`translate(540 310) rotate(${-7 + t * 7})`}>
          <rect x={-190} y={-230} width={380} height={470} rx={28} fill="#fff" stroke={BLUE} strokeWidth={5} />
          <rect x={-70} y={-250} width={140} height={50} rx={16} fill={GOLD} />
          <text x={-145} y={-145} fontSize={28} fontWeight={700} fill={BLUE}>{step.kind === "grades" ? "GRADES" : "REQUIREMENTS"}</text>
          {[0, 1, 2].map((i) => <g key={i}><rect x={-140} y={-80 + i * 90} width={200} height={16} rx={8} fill="#D5E1FC" /><Check x={120} y={-70 + i * 90} p={pop(f, 30 + i * 18) * 0.55} /></g>)}
        </g>
        {student(170, 620, 0.72)}
        <g opacity={1 - prog(f, 54, 66)}><Doc x={240 + enrollmentMove(f, 30, 54).progress * 220} y={420 - enrollmentMove(f, 30, 54).progress * 80} s={1.3} /></g>
      </>;
  }
};

// The action is timed in scene frames; `k` stretches it so its beats land
// while the narration is still speaking (see stepStretch).
export const StepSounds = ({ kind, final, frames, k }: { kind: Kind; final: boolean; frames: number; k: number }) => {
  const w = (at: number) => (at < 24 ? at : Math.round(24 + (at - 24) * k));
  return <>
    {kind === "pay" && <>
      {[54, 63, 72].map((at) => <Sfx key={at} at={w(at)} sound="promo2-pop" volume={0.13} />)}
      <Sfx at={w(88)} sound="promo2-air" volume={0.1} />
    </>}
    {kind === "copy" && [0, 1, 2, 3].map((i) => <Seq key={i} from={w(32 + i * 17)} durationInFrames={14} layout="none"><Audio src={staticFile(`assets/audio/key-${i % 4 + 1}.wav`)} volume={0.12} /></Seq>)}
    {kind === "submit" && Array.from({ length: 8 }, (_, i) => <Seq key={i} from={w(38 + i * 6)} durationInFrames={4} layout="none"><Audio src={staticFile(`assets/audio/key-${i % 4 + 1}.wav`)} volume={0.1} /></Seq>)}
    {(kind === "verify" || kind === "grades") && [43, 61, 79].map((at) => <Sfx key={at} at={w(at)} sound="click" volume={0.11} />)}
    {kind === "clearance" && <Sfx at={w(76)} sound="click" volume={0.11} />}
    {kind === "advise" && [30, 58].map((at) => <Sfx key={at} at={w(at)} sound="promo2-pop" volume={0.1} />)}
    {kind === "clinic" && <Sfx at={w(58)} sound="click" volume={0.1} />}
    <Sfx at={w(kind === "pay" ? 104 : 94)} sound={final ? "promo2-chime" : "promo2-pop"} volume={final ? 0.26 : 0.1} />
    <Sfx at={frames - 18} sound="promo2-air" volume={0.08} />
  </>;
};

// The action lasts about 130 frames. When the narration runs longer, slow the
// action (up to 1.5x) so it keeps pace with the voice instead of finishing
// early and idling.
export const stepStretch = (talk: number) => Math.min(1.5, Math.max(1, (18 + talk - 24) / 112));

const StepScene = ({ step, n, of, per, talk, old }: { step: Step; n: number; of: number; per: number; talk: number; old: boolean }) => {
  const now = useFrame();
  const k = stepStretch(talk);
  const f = now < 24 ? now : 24 + (now - 24) / k;
  const final = n === of;
  const camera = enrollmentMove(now, 24, per - 24).progress;
  const accent = old ? TEAL : BLUE;
  return <AbsoluteFill style={{ fontFamily: font, background: old ? MINT : WHITE, color: INK }}>
    <svg width={1920} height={1080} style={{ position: "absolute" }}>
      <text x={112} y={102} fontSize={24} fontWeight={700} letterSpacing={3} fill={accent}>{old ? "OLD STUDENTS" : "NEW STUDENTS"}</text>
      <text x={110} y={250} fontSize={120} fontWeight={800} fill={accent} fillOpacity={0.14}>{String(n).padStart(2, "0")}</text>
      <path d="M112 282 H680" stroke={accent} strokeOpacity={0.14} strokeWidth={3} />
    </svg>
    <div style={{ position: "absolute", left: 112, top: 330, width: 640, opacity: prog(f, 10, 26), translate: `0 ${(1 - prog(f, 10, 28)) * 24}px` }}>
      <div style={{ fontSize: 88, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{HEAD[step.title] ?? step.title}</div>
      {step.window && <div style={{ display: "inline-block", marginTop: 34, padding: "12px 28px", background: GOLD, color: INK, borderRadius: 999, fontSize: 34, fontWeight: 700, boxShadow: "0 12px 28px rgba(255,199,44,.4)", scale: String(0.9 + 0.1 * pop(f, 14)) }}>{step.window}</div>}
    </div>
    <svg viewBox="0 0 1000 650" style={{ position: "absolute", left: 800, top: 220, width: 1010, height: 656, overflow: "visible" }}>
      <g transform={`translate(500 620) scale(${1 + camera * 0.025}) translate(-500 -620)`}>
        <CampusSet step={step} f={f} old={old} />
        <CampusAction step={step} f={f} old={old} final={final} />
      </g>
    </svg>
    <StepSounds kind={step.kind} final={final} frames={per} k={k} />
  </AbsoluteFill>;
};

// A top-down campus map: the path through the posted steps, drawn as a
// student walks it.
const MapScene = ({ title, steps, old, frames }: { title: string; steps: Step[]; old: boolean; frames: number }) => {
  const f = useFrame();
  const accent = old ? TEAL : BLUE;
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
  const stops = enrollmentMapStops(frames, steps.length);
  let dist = 0;
  let walk = 0;
  let flip = 0;
  let direction = 0;
  let active = 0;
  for (let k = 1; k < pts.length; k++) {
    const move = enrollmentMove(f, stops[k - 1] + 12, stops[k]);
    dist += lens[k] * move.progress;
    const nextDirection = pts[k].x === pts[k - 1].x ? direction : Number(pts[k].x < pts[k - 1].x);
    if (f >= stops[k - 1]) {
      flip = direction + (nextDirection - direction) * enrollmentMove(f, stops[k - 1] + 2, stops[k - 1] + 10).progress;
    }
    direction = nextDirection;
    if (f >= stops[k - 1] + 12) {
      walk = move.walk * Math.min(1, lens[k] / 600);
    }
    if (f >= stops[k]) active = k;
  }
  let acc = 0;
  let pos = pts[0];
  for (let k = 1; k < pts.length; k++) {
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
    <AbsoluteFill style={{ fontFamily: font, background: old ? MINT : WHITE, transformOrigin: "50% 50%", transform: `scale(${1.025 - enter * 0.025})` }}>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {Array.from({ length: 14 }).map((_, k) => (
          <line key={k} x1={k * 150} x2={k * 150} y1={0} y2={1080} stroke={accent} strokeOpacity={0.07} strokeWidth={2} />
        ))}
        {Array.from({ length: 8 }).map((_, k) => (
          <line key={k} y1={k * 150} y2={k * 150} x1={0} x2={1920} stroke={accent} strokeOpacity={0.07} strokeWidth={2} />
        ))}
        <g transform="translate(1000 -40) scale(0.7)" opacity={0.28}><CampusLine c={accent} w={4} /></g>
        <path d={d} fill="none" stroke="#C9D8FF" strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 28" />
        <path d={d} fill="none" stroke={accent} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={total} strokeDashoffset={total - dist} />
      </svg>
      {steps.map((step, k) => {
        const p = pop(f, Math.max(10, stops[k] - 32));
        return (
          <div key={k} style={{ position: "absolute", left: pts[k].x - 210, top: pts[k].y - 62, width: 420, height: 124, borderRadius: 20, background: "#fff", border: `2px solid ${k === active ? accent : old ? "#BBD6C6" : "#B9CCF4"}`, boxShadow: "0 6px 20px rgba(15,76,219,.08)", display: "flex", alignItems: "center", gap: 18, padding: "0 22px", transform: `scale(${p})`, opacity: Math.min(1, p) }}>
            <div style={{ flex: "none", width: 54, height: 54, borderRadius: "50%", background: GOLD, fontSize: 28, fontWeight: 700, color: INK, display: "flex", alignItems: "center", justifyContent: "center" }}>{k + 1}</div>
            <div style={{ fontSize: 26, fontWeight: 700, lineHeight: 1.25, color: INK }}>
              {HEAD[step.title] ?? step.title}
              {step.window && <div style={{ fontSize: 22, color: accent }}>{step.window}</div>}
            </div>
          </div>
        );
      })}
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <Person x={pos.x} y={pos.y + 156} s={0.28} f={f} gait={dist / 36} walk={walk} flip={flip} skin={old ? 2 : 0} shirt={old ? 1 : 0} />
      </svg>
      <div style={{ position: "absolute", left: 120, top: 70, opacity: enter, translate: `0 ${(1 - enter) * 20}px` }}>
        <div style={{ fontSize: 84, fontWeight: 700, color: INK, letterSpacing: -1 }}>{title}</div>
      </div>
      <Sfx at={30} sound="promo2-rise" volume={0.25} />
      <SceneWipe frame={f} frames={frames} />
    </AbsoluteFill>
  );
};

const Track = ({ steps, timing, old, voice }: { steps: Step[]; timing: ReturnType<typeof enrollmentTiming>["newSteps"]; old: boolean; voice: VoiceClips }) => {
  const f = useFrame();
  const accent = old ? TEAL : BLUE;
  const start = timing[0].from;
  const found = timing.findIndex((slot) => f < slot.from - start + slot.frames);
  const active = found < 0 ? steps.length - 1 : found;
  const local = f - (timing[active].from - start);
  const pos = active > 0 ? active - 1 + prog(local, 0, 20) : 0;
  const x0 = 450;
  const x1 = 1740;
  const at = (k: number) => x0 + (k * (x1 - x0)) / (steps.length - 1);
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      {steps.map((step, i) => (
        <Seq key={i} from={timing[i].from - start} durationInFrames={timing[i].frames} layout="none">
          <StepScene step={step} n={i + 1} of={steps.length} per={timing[i].frames} talk={Math.ceil((voice[timing[i].key]?.seconds ?? 0) * 30)} old={old} />
        </Seq>
      ))}
      <div style={{ position: "absolute", left: 112, right: 112, bottom: 48, height: 80, background: "#fff", border: "1px solid #DFE7F5", borderRadius: 20, boxShadow: "0 6px 18px rgba(11,16,32,.07)", display: "flex", alignItems: "center", paddingLeft: 28 }} />
      <svg width={1920} height={1080} style={{ position: "absolute", pointerEvents: "none" }}>
        <line x1={x0} x2={x1} y1={992} y2={992} stroke="#DCE5F5" strokeWidth={5} strokeLinecap="round" />
        <line x1={x0} x2={at(pos)} y1={992} y2={992} stroke={accent} strokeWidth={5} strokeLinecap="round" />
        {steps.map((_, k) => <g key={k}>
          {k === active && <circle cx={at(k)} cy={992} r={29} fill={accent} opacity={0.08} />}
          <circle cx={at(k)} cy={992} r={20} fill={k === active ? accent : k < active ? GOLD : "#fff"} stroke={k <= active ? "none" : "#BACBED"} strokeWidth={2} />
          <text x={at(k)} y={1000} textAnchor="middle" fontSize={22} fontWeight={700} fill={k === active ? "#fff" : k < active ? INK : SOFT}>{k + 1}</text>
        </g>)}
      </svg>
      <SceneWipe frame={local} frames={timing[active].frames} />
    </AbsoluteFill>
  );
};

// The blue background: a deep-to-bright gradient, soft light, faint rings and
// a dot grid that fades out, all drifting slowly. Quiet, so the scene reads.
const BlueBackdrop = ({ floor = true }: { floor?: boolean }) => {
  const f = useFrame();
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

const Title = ({ frames }: { frames: number }) => {
  const f = useFrame();
  const move = enrollmentMove(f, 0, 42);
  const girl = enrollmentMove(f, 6, 48);
  const reveal = prog(f, 72, 96);
  return <AbsoluteFill style={{ fontFamily: font, background: BLUE, color: "#fff" }}>
    <svg width={1920} height={1080} style={{ position: "absolute" }}>
      <circle cx={1490} cy={470} r={550} fill="#245FE2" />
      <g transform="translate(1010 120) scale(0.74)" opacity={0.9}><CampusLine c="#80A4F4" w={6} /></g>
      <path d="M100 900 H1820" stroke={GOLD} strokeWidth={5} />
      <Person x={1250 + (1 - move.progress) * 250} y={925} s={1.22} f={f} gait={move.progress * 250 / 24} skin={0} shirt={0} walk={move.walk} flip turn={1} />
      <Person x={1520 + (1 - girl.progress) * 250} y={925} s={1.16} f={f + 9} gait={girl.progress * 250 / 24} skin={2} shirt={0} walk={girl.walk} flip turn={1} />
    </svg>
    <div style={{ position: "absolute", left: 110, top: 80, display: "flex", alignItems: "center", gap: 22 }}>
      <Img src={staticFile(LOGO)} style={{ width: 72, height: 72, background: "#fff", borderRadius: "50%", padding: 5 }} />
      <div style={{ fontSize: 26, letterSpacing: 2, fontWeight: 700 }}>DANAO TECHNOLOGICAL COLLEGE</div>
    </div>
    <div style={{ position: "absolute", left: 110, top: 260, width: 920, opacity: 1 - reveal, translate: `0 ${-reveal * 30}px` }}>
      <div style={{ color: GOLD, fontSize: 27, fontWeight: 700, letterSpacing: 3 }}>ENROLLMENT DAY</div>
      <div style={{ fontSize: 120, lineHeight: 1.08, fontWeight: 700, letterSpacing: -3, marginTop: 24 }}>Where do<br />I start?</div>
    </div>
    <div style={{ position: "absolute", left: 110, top: 285, width: 900, opacity: reveal, translate: `0 ${(1 - reveal) * 40}px` }}>
      <div style={{ fontSize: 96, lineHeight: 1.1, fontWeight: 700, letterSpacing: -2 }}>Follow your<br />enrollment path.</div>
      <div style={{ marginTop: 48, display: "grid", gap: 18, width: 640 }}>
        {([["New students", 6], ["Old students", 9]] as const).map(([text, count], i) => {
          const t = prog(f, 94 + i * 12, 112 + i * 12);
          return <div key={text} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 28px", borderRadius: 20, background: "#fff", border: "1px solid #D8E3F8", boxShadow: "0 12px 32px rgba(5,25,75,.18)", opacity: t, translate: `0 ${(1 - t) * 22}px` }}>
            <div style={{ fontSize: 36, fontWeight: 700, color: BLUE, lineHeight: 1.2 }}>{text}</div>
            <div style={{ flex: "none", padding: "8px 14px", borderRadius: 10, background: "#FFF3C9", color: INK, fontSize: 22, fontWeight: 700 }}>{count} STEPS</div>
          </div>;
        })}
      </div>
    </div>
    <SceneWipe frame={f} frames={frames} />
  </AbsoluteFill>;
};

// Line-art version of the school building (outline only, stroke colour set by caller).
export const CampusLine = ({ c = "#fff", w = 5 }: { c?: string; w?: number }) => (
  <g fill="none" stroke={c} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round">
    <path d="M140 383 V255 H888 M888 255 V122 L150 176 V255" />
    <path d="M170 152 L532 92 L546 106 L196 168 Z" />
    <path d="M128 254 H888" />
    {[170, 290, 410, 530].map((x) => <rect key={x} x={x} y={188} width={104} height={58} />)}
    {[160, 290, 420].map((x) => <rect key={x} x={x} y={270} width={112} height={96} />)}
    <rect x={545} y={262} width={68} height={116} />
    <rect x={625} y={120} width={66} height={263} />
    {[640, 655, 670].map((x) => <path key={x} d={`M${x} 120 V383`} strokeWidth={w * 0.4} />)}
    <path d="M520 170 L540 170 L565 382 L546 382 Z" />
    <circle cx={786} cy={196} r={62} />
    <circle cx={786} cy={196} r={46} />
    <path d="M744 206 Q766 168 790 200 Q808 176 828 206" />
    {[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${700 + k * 14} ${386 - k * 14} H810 M${700 + k * 14} ${372 - k * 14} H810`} strokeWidth={w * 0.6} />)}
    <path d="M110 372 H640" />
    {Array.from({ length: 22 }).map((_, k) => <path key={k} d={`M${116 + k * 24} 372 V386`} strokeWidth={w * 0.5} />)}
    <path d="M60 396 H1060" />
  </g>
);

// The recap cards arrive as the narration says "six steps for new students"
// and "nine for old students", placed by where those words fall in the line.
const CLOSE_LINE = "And that's it! Six steps for new students, nine for old students. Easy, right?";

const Closing = ({ frames, talk }: { frames: number; talk: number }) => {
  const f = useFrame();
  const spoken = talk > 0 ? talk : 130;
  const at = (phrase: string) => 18 + spoken * (CLOSE_LINE.indexOf(phrase) / CLOSE_LINE.length) - 8;
  const newAt = at("Six steps");
  const oldAt = at("nine for old");
  const col = (title: string, steps: Step[], from: number) => {
    const t = prog(f, from, from + 22);
    return <div style={{ flex: 1, minWidth: 0, padding: 32, background: "#fff", borderRadius: 24, border: "1px solid #D8E3F8", boxShadow: "0 12px 32px rgba(5,25,75,.14)", opacity: t, translate: `0 ${(1 - t) * 22}px` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, paddingBottom: 24, borderBottom: "1px solid #E1E8F4" }}>
        <div style={{ fontSize: 36, fontWeight: 700, color: BLUE, lineHeight: 1.2 }}>{title}</div>
        <div style={{ flex: "none", padding: "8px 12px", borderRadius: 10, background: "#FFF3C9", color: INK, fontSize: 20, fontWeight: 700 }}>{steps.length} STEPS</div>
      </div>
      <div style={{ marginTop: 28, display: "flex", flexWrap: "wrap", gap: 12 }}>
        {steps.map((step, i) => <span key={i} style={{ width: 62, height: 62, borderRadius: "50%", background: step.window ? GOLD : "#EAF0FD", color: step.window ? INK : BLUE, display: "grid", placeItems: "center", fontSize: 28, fontWeight: 700, scale: String(pop(f, from + 10 + i * 4)) }}>{i + 1}</span>)}
      </div>
    </div>;
  };
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <BlueBackdrop />
      <svg viewBox="0 0 1120 440" style={{ position: "absolute", left: 360, top: 462, width: 1200, height: 471, opacity: prog(f, newAt, newAt + 36), translate: `0 ${(1 - prog(f, newAt, newAt + 44)) * 60}px` }}><CampusLine c="#BFD2FF" w={4} /></svg>
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <Person x={300} y={1028} s={0.5} f={f} skin={0} shirt={0} wave={prog(f, 0, 16) * (1 - prog(f, newAt - 30, newAt))} happy />
        <Person x={1620} y={1028} s={0.44} f={f} skin={2} shirt={1} wave={prog(f, 6, 22) * (1 - prog(f, newAt - 24, newAt + 6))} happy flip />
      </svg>
      <div style={{ position: "absolute", left: 120, top: 150, width: 900, opacity: 1 - prog(f, newAt - 14, newAt + 4) }}>
        <div style={{ fontSize: 110, fontWeight: 700, lineHeight: 1.08, color: "#fff" }}>Study loads<br />in hand.</div>
      </div>
      <svg width={1920} height={1080} style={{ position: "absolute", opacity: 1 - prog(f, newAt - 14, newAt + 4) }}><Doc x={1370} y={430} s={3.3 * pop(f, 8)} r={-5} /><Check x={1490} y={600} p={pop(f, 30) * 1.5} /></svg>
      <div style={{ position: "absolute", left: 120, top: 80, opacity: prog(f, newAt - 4, newAt + 14) }}>
        <div style={{ fontSize: 76, fontWeight: 700, color: "#fff", letterSpacing: -1 }}>Two paths, one goal</div>
      </div>
      <div style={{ position: "absolute", left: 112, right: 112, top: 256, display: "flex", alignItems: "flex-start", gap: 32 }}>
        {col("New students", NEW, newAt)}
        {col("Old students", OLD, oldAt)}
      </div>
      <SceneWipe frame={f} frames={frames} />
    </AbsoluteFill>
  );
};

export const stepsMetadata: CalculateMetadataFunction<{ voice: VoiceClips }> = async () => {
  const voice = await loadVoice(FOLDER);
  return { props: { voice }, fps: STEPS_FPS, durationInFrames: enrollmentTiming(voice, NEW.length, OLD.length).total * SCALE };
};

export const EnrollmentStepsDemo = ({ voice }: { voice: VoiceClips }) => {
  const timing = enrollmentTiming(voice, NEW.length, OLD.length);
  const slots = [timing.title, timing.mapNew, ...timing.newSteps, timing.mapOld, ...timing.oldSteps, timing.close];
  const lines = speak(slots.map(({ key, from, frames }) => ({ keys: [key], from: from + 18, frames: frames - 36 })), voice);
  lines.filter((l) => l.tooLong).forEach((l) => console.warn(`Voiceover ${l.key} is too long for its scene.`));
  return (
    <TimeScaleContext.Provider value={SCALE}>
    <AbsoluteFill style={{ backgroundColor: "#EAF1FF" }}>
      {["enrollment-music-sparse", "promo2-music", "enrollment-music-recap"].map((track, i) => <Audio
        key={track}
        src={staticFile(`assets/audio/${track}.wav`)}
        loop
        volume={(real) => {
          const frame = real / SCALE;
          return interpolate(frame, [0, 30, timing.total - 60, timing.total - 1], [0, 1, 1, 0], clamp) * MUSIC * duck(frame, lines) *
          enrollmentMusicMix(frame, timing.newSteps[0].from, timing.close.from + 76)[i] *
          interpolate(frame, [timing.mapOld.from - 18, timing.mapOld.from + 18, timing.oldSteps[0].from, timing.oldSteps[0].from + 24], [1, 0.78, 0.78, 1], clamp);
        }}
      />)}
      <Voiceover lines={lines} folder={FOLDER} />
      <Seq name="Introduction" durationInFrames={timing.title.frames}>
        <Title frames={timing.title.frames} />
      </Seq>
      <Seq name="New student route" from={timing.mapNew.from} durationInFrames={timing.mapNew.frames}>
        <MapScene title="For new students" steps={NEW} old={false} frames={timing.mapNew.frames} />
      </Seq>
      <Seq name="Old student route" from={timing.mapOld.from} durationInFrames={timing.mapOld.frames}>
        <MapScene title="For old students" steps={OLD} old frames={timing.mapOld.frames} />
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
