// The opening: the question, "Meet", then the DTC logo and name close in from
// both sides, the headline comes into focus and a real recorded screen rises
// from below.
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from "remotion";
import { theme } from "../../config/theme";
import { ease, font } from "../flow/shared";
import { Still } from "../promo/Footage";
import { OPENING, PAPERS, Paper } from "../promo/Opening";
import { BEAT } from "../promo/beat";
import { INK, LOGO, Sfx, Sky, Veil, Words, tween } from "./ui";

// The same beats as PromoDemo's opening.
const HOOK = BEAT * 6;
const MEET = BEAT * 8;
// When the headline starts and the screen rises.
const LINE = MEET + 24;
const RISE = MEET + 48;

// The headline in two lines, the second in blue.
const twoLines = (text: string): [string, string] => {
  const at = text.lastIndexOf(" and ");
  return at < 0 ? [text, ""] : [text.slice(0, at), text.slice(at + 1)];
};

export const Opening2 = ({
  hook,
  subtitle,
  screen,
}: {
  hook: string;
  subtitle: string;
  // A moment of a real recording to show.
  screen: { src: string; time: number };
}) => {
  const frame = useCurrentFrame();
  const words = hook.split(" ");
  const first = words.slice(0, -2).join(" ");
  const last = words.slice(-2).join(" ");
  const [top, bottom] = twoLines(subtitle);
  const hookGone = tween(frame, HOOK - 10, HOOK, ease);
  const meetGone = tween(frame, MEET - 8, MEET, ease);
  const join = tween(frame, MEET, MEET + 18);
  const lift = tween(frame, LINE - 6, LINE + 14, ease);
  const rise = tween(frame, RISE, RISE + 24);
  const drift = tween(frame, RISE + 24, OPENING, (t) => t);
  const through = tween(frame, OPENING - 14, OPENING, ease);
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Sky kind="wash" />
      <Sfx at={HOOK - 10} sound="promo2-air" />
      <Sfx at={HOOK + 2} sound="promo2-pop" volume={0.8} />
      <Sfx at={MEET - 24} sound="promo2-rise" volume={0.5} />
      <Sfx at={MEET + 10} sound="promo2-thump" volume={0.9} />
      <Sfx at={RISE} sound="promo2-air" volume={0.9} />
      <Sfx at={OPENING - 14} sound="promo2-air" />
      {/* Paperwork drifts in, one sheet at a time. */}
      {PAPERS.map((paper, i) => (
        <Sfx key={`${paper.title}-in`} at={14 + i * 4} sound="promo2-whoosh" volume={0.22} />
      ))}
      {PAPERS.map((paper, i) => (
        <Sfx key={`${paper.title}-land`} at={32 + i * 4} sound="promo2-pop" volume={0.2} />
      ))}
      {/* The question types in, word by word. */}
      {first.split(" ").map((word, i) => (
        <Sfx key={`first-${i}`} at={6 + i * 6} sound="click" volume={0.55} />
      ))}
      {last.split(" ").map((word, i) => (
        <Sfx key={`last-${i}`} at={34 + i * 8} sound="promo2-pop" volume={0.6} />
      ))}
      {/* The sheets are pulled into the middle. */}
      <Sfx at={HOOK - 12} sound="promo2-whoosh" volume={0.6} />
      {/* The logo and name close in, then settle. */}
      <Sfx at={MEET} sound="promo2-whoosh" volume={0.5} />
      <Sfx at={MEET + 16} sound="promo2-ding" volume={0.35} />
      <Sfx at={LINE} sound="promo2-whoosh" volume={0.35} />
      {frame < HOOK && (
        <>
        {PAPERS.map((paper, i) => <Paper key={paper.title} paper={paper} index={i} />)}
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            fontSize: 110,
            fontWeight: 700,
            lineHeight: 1.3,
            letterSpacing: -2,
            opacity: 1 - hookGone,
            filter: hookGone > 0 ? `blur(${hookGone * 16}px)` : "none",
            translate: `0px ${-70 * hookGone}px`,
            scale: String(1 + 0.05 * (frame / HOOK)),
          }}
        >
          <div>
            <Words text={first} start={6} gap={6} />
          </div>
          <div>
            <Words text={last} start={34} gap={8} accent={2} />
          </div>
        </AbsoluteFill>
        </>
      )}
      {frame >= HOOK && frame < MEET && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            fontSize: 150,
            fontWeight: 700,
            opacity: 1 - meetGone,
            filter: meetGone > 0 ? `blur(${meetGone * 16}px)` : "none",
            scale: String(1 + 0.12 * meetGone),
          }}
        >
          <div>
            <Words text="Meet" start={HOOK + 2} />
          </div>
        </AbsoluteFill>
      )}
      {frame >= MEET && (
        <AbsoluteFill
          style={{
            opacity: 1 - through,
            scale: String(1 + 0.14 * through),
            filter: through > 0 ? `blur(${through * 12}px)` : "none",
          }}
        >
          {/* The app rises from below, leaning back. */}
          {frame >= RISE && (
            <AbsoluteFill style={{ perspective: 1500 }}>
              <div
                style={{
                  position: "absolute",
                  left: (1920 - 1560) / 2,
                  top: 590,
                  width: 1560,
                  height: (1560 * 9) / 16,
                  borderRadius: 28,
                  overflow: "hidden",
                  backgroundColor: "#FFFFFF",
                  boxShadow: "0 40px 100px rgba(var(--promo-shadow-rgb, 18,48,120),.35)",
                  transformOrigin: "50% 0%",
                  transform: `translateY(${(1 - rise) * 520 - 26 * drift}px) rotateX(${48 - 14 * rise - 4 * drift}deg)`,
                }}
              >
                <Still src={screen.src} time={screen.time} />
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background:
                      "linear-gradient(transparent 38%, var(--promo-veil, rgba(226,240,255,.96)) 82%)",
                  }}
                />
              </div>
            </AbsoluteFill>
          )}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 540 - 230 * lift - 70 * rise,
              translate: "0px -50%",
              scale: String(1 - 0.28 * lift - 0.06 * rise),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 36,
              opacity: join,
              filter: join < 1 ? `blur(${(1 - join) * 18}px)` : "none",
            }}
          >
            <Img
              src={staticFile(LOGO)}
              style={{ height: 190, translate: `${-300 * (1 - join)}px 0px` }}
            />
            <span
              style={{
                fontSize: 150,
                fontWeight: 700,
                color: INK,
                whiteSpace: "nowrap",
                translate: `${300 * (1 - join)}px 0px`,
              }}
            >
              DTC <span style={{ color: `var(--promo-accent, ${theme.blue})` }}>EMS</span>
            </span>
          </div>
          {frame >= LINE && (
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: 500 - 120 * rise,
                scale: String(1 - 0.2 * rise),
                transformOrigin: "50% 0%",
                textAlign: "center",
                fontSize: 100,
                fontWeight: 700,
                lineHeight: 1.22,
                letterSpacing: -2,
              }}
            >
              <div>
                <Words text={top} start={LINE} gap={5} />
              </div>
              {bottom && (
                <div>
                  <Words text={bottom} start={LINE + 14} gap={5} accent={2} />
                </div>
              )}
            </div>
          )}
        </AbsoluteFill>
      )}
      <Veil length={OPENING} enter={false} leave={false} />
    </AbsoluteFill>
  );
};
