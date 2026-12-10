// The ending: the features ticked off, the closing words one beat apart, then
// the DTC name.
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { theme } from "../../config/theme";
import { clamp, ease, font } from "../flow/shared";
import { BRAND, ENDING, LINE, Recap } from "../promo/Ending";
import { BEAT } from "../promo/beat";
import {
  GREEN,
  INK,
  Icon,
  IconName,
  LOGO,
  Pill,
  SOFT_INK,
  Sfx,
  Sky,
  Veil,
  Words,
  overshoot,
  tween,
} from "./ui";

// Where the list gives way to the closing words, and those to the name. These
// are the same beats as PromoDemo's ending.
const WIDTH = 1180;
const ROW = 166;
const GAP = 40;

export const Ending2 = ({
  rows,
  words,
  icons,
}: {
  rows: Recap[];
  // One short word for each feature.
  words: string[];
  icons: IconName[];
}) => {
  const frame = useCurrentFrame();
  const top = (1080 - rows.length * (ROW + GAP) + GAP) / 2;
  const listGone = tween(frame, LINE - 10, LINE, ease);
  const lineGone = tween(frame, BRAND - 9, BRAND, ease);
  const brand = tween(frame, BRAND, BRAND + 18);
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Sky />
      {frame < LINE && (
        <AbsoluteFill
          style={{
            opacity: 1 - listGone,
            scale: String(1 + 0.12 * listGone),
            filter: listGone > 0 ? `blur(${listGone * 12}px)` : "none",
          }}
        >
          {rows.map((row, i) => {
            const t = tween(frame, i * BEAT, i * BEAT + 16, overshoot);
            const tick = tween(frame, i * BEAT + 18, i * BEAT + 28, overshoot);
            return (
              <div
                key={row.name}
                style={{
                  position: "absolute",
                  left: (1920 - WIDTH) / 2,
                  top: top + i * (ROW + GAP),
                  opacity: tween(frame, i * BEAT, i * BEAT + 8),
                  translate: `0px ${(1 - t) * 300}px`,
                }}
              >
                <Pill
                  style={{
                    width: WIDTH,
                    height: ROW,
                    boxSizing: "border-box",
                    padding: "0 52px",
                    justifyContent: "flex-start",
                    gap: 40,
                  }}
                >
                  <Icon name={icons[i]} size={72} color={`var(--promo-accent, ${theme.blue})`} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 48, fontWeight: 700, color: INK }}>
                      {row.name}
                    </div>
                    <div
                      style={{ fontSize: 30, fontWeight: 500, color: SOFT_INK }}
                    >
                      {row.detail}
                    </div>
                  </div>
                  <div
                    style={{
                      width: 74,
                      height: 74,
                      borderRadius: 74,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: GREEN,
                      color: "#FFFFFF",
                      fontSize: 46,
                      fontWeight: 700,
                      scale: String(tick),
                    }}
                  >
                    ✓
                  </div>
                </Pill>
              </div>
            );
          })}
        </AbsoluteFill>
      )}
      {frame >= LINE && frame < BRAND && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            opacity: 1 - lineGone,
            filter: lineGone > 0 ? `blur(${lineGone * 12}px)` : "none",
            scale: String(
              1 + 0.05 * interpolate(frame, [LINE, BRAND], [0, 1], clamp),
            ),
          }}
        >
          <div style={{ fontSize: 144, fontWeight: 700, letterSpacing: -3 }}>
            <Words
              text={words.map((word) => `${word}.`).join(" ")}
              start={LINE}
              gap={BEAT}
              accent={1}
            />
          </div>
          <div style={{ marginTop: 26, fontSize: 60, fontWeight: 500 }}>
            <Words
              text="All in one system."
              start={LINE + BEAT * words.length}
              gap={3}
              color={SOFT_INK}
            />
          </div>
        </AbsoluteFill>
      )}
      {frame >= BRAND && (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            scale: String(
              1 + 0.05 * interpolate(frame, [BRAND, ENDING], [0, 1], clamp),
            ),
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 40,
              opacity: brand,
              filter: brand < 1 ? `blur(${(1 - brand) * 20}px)` : "none",
            }}
          >
            <Img
              src={staticFile(LOGO)}
              style={{ height: 200, translate: `${-220 * (1 - brand)}px 0px` }}
            />
            <span
              style={{
                fontSize: 156,
                fontWeight: 700,
                color: INK,
                whiteSpace: "nowrap",
                translate: `${220 * (1 - brand)}px 0px`,
              }}
            >
              DTC <span style={{ color: `var(--promo-accent, ${theme.blue})` }}>EMS</span>
            </span>
          </div>
          <div style={{ marginTop: 30, fontSize: 62, fontWeight: 500 }}>
            <Words
              text="Danao Technological College"
              start={BRAND + BEAT}
              accent={3}
            />
          </div>
        </AbsoluteFill>
      )}
      {rows.map((row, i) => (
        <Sfx key={row.name} at={i * BEAT + 3} sound="promo2-pop" />
      ))}
      {rows.map((row, i) => (
        <Sfx key={`${row.name}-whoosh`} at={i * BEAT - 1} sound="promo2-whoosh" volume={0.45} />
      ))}
      {rows.map((row, i) => (
        <Sfx key={`${row.name}-tick`} at={i * BEAT + 19} sound="click" volume={0.6} />
      ))}
      {rows.map((row, i) => (
        <Sfx key={`${row.name}-ding`} at={i * BEAT + 19} sound="promo2-ding" volume={0.6} />
      ))}
      <Sfx at={(rows.length - 1) * BEAT + 26} sound="promo2-success" volume={0.55} />
      <Sfx at={LINE - 10} sound="promo2-air" />
      {words.map((word, i) => (
        <Sfx
          key={word}
          at={LINE + i * BEAT + 2}
          sound="promo2-thump"
          volume={0.5}
        />
      ))}
      <Sfx at={BRAND - 36} sound="promo2-rise" volume={0.55} />
      <Sfx at={BRAND + 4} sound="promo2-thump" volume={0.85} />
      <Sfx at={BRAND + 8} sound="promo2-chime" volume={0.75} />
      <Veil length={ENDING} leave={false} />
      <AbsoluteFill
        style={{
          backgroundColor: "var(--promo-paper, #FAFCFF)",
          opacity: interpolate(frame, [ENDING - 14, ENDING - 1], [0, 1], clamp),
        }}
      />
    </AbsoluteFill>
  );
};
