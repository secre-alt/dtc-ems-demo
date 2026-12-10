// The features as a stack of white pills. Each chapter clicks its own pill: it
// turns blue and rises to the top, then one large button is clicked.
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { clamp, ease, font } from "../flow/shared";
import { Hand } from "../promo/Hand";
import { HERO, PILLARS, TITLE } from "../promo/Sections";
import { BEAT } from "../promo/beat";
import {
  ACCENT,
  IconName,
  Pill,
  PillLabel,
  Sfx,
  Sky,
  Veil,
  Words,
  overshoot,
  tween,
} from "./ui";

export type MenuItem = { name: string; icon: IconName };

const WIDTH = 760;
const HEIGHT = 156;
const GAP = 44;
// Where the chosen pill and the headline settle.
const HEADER_Y = 205;
const HEADLINE_Y = 350;

const slotY = (index: number, count: number) =>
  540 + (index - (count - 1) / 2) * (HEIGHT + GAP);

const StackPill = ({
  item,
  y,
  scale = 1,
  active = 0,
  opacity = 1,
}: {
  item: MenuItem;
  y: number;
  scale?: number;
  active?: number;
  opacity?: number;
}) => (
  <div
    style={{
      position: "absolute",
      left: (1920 - WIDTH) / 2,
      top: y - HEIGHT / 2,
      scale: String(scale),
      opacity,
    }}
  >
    <Pill active={active} style={{ width: WIDTH, height: HEIGHT }}>
      <PillLabel icon={item.icon} label={item.name} active={active} />
    </Pill>
  </div>
);

// One pill for each feature, one beat apart.
export const Pillars2 = ({ items }: { items: MenuItem[] }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Sky />
      {items.map((item, i) => {
        const t = tween(frame, i * BEAT, i * BEAT + 16, overshoot);
        return (
          <StackPill
            key={item.name}
            item={item}
            y={slotY(i, items.length) + (1 - t) * 520}
            opacity={tween(frame, i * BEAT, i * BEAT + 8)}
          />
        );
      })}
      {items.map((item, i) => (
        <Sfx key={item.name} at={i * BEAT + 3} sound="promo2-pop" />
      ))}
      <Sfx at={0} sound="promo2-air" volume={0.5} />
      {/* The stack stays for the first chapter's click. */}
      <Veil length={PILLARS} leave={false} />
    </AbsoluteFill>
  );
};

const PICK = BEAT - 2;

export const ChapterPick = ({
  items,
  active,
  headline,
  enter,
}: {
  items: MenuItem[];
  active: number;
  headline: string;
  // Brings the stack in again, after another part.
  enter: boolean;
}) => {
  const frame = useCurrentFrame();
  const travel = tween(frame, 0, PICK - 2, ease);
  const press = interpolate(
    frame,
    [PICK - 3, PICK, PICK + 7],
    [0, 1, 0],
    clamp,
  );
  const chosen = tween(frame, PICK, PICK + 5, ease);
  const apart = tween(frame, PICK + 6, PICK + 22, ease);
  const from = slotY(active, items.length);
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Sky />
      {items.map((item, i) => {
        const arrive = enter ? tween(frame, i * 2, i * 2 + 12, overshoot) : 1;
        const mine = i === active;
        const slide = mine
          ? from + (HEADER_Y - from) * apart
          : slotY(i, items.length) + (i < active ? -900 : 900) * apart;
        return (
          <StackPill
            key={item.name}
            item={item}
            y={slide + (1 - arrive) * 520}
            opacity={enter ? tween(frame, i * 2, i * 2 + 6) : 1}
            active={mine ? chosen : 0}
            scale={mine ? (1 - 0.06 * press) * (1 - 0.28 * apart) : 1}
          />
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: HEADLINE_Y,
          textAlign: "center",
          fontSize: 100,
          fontWeight: 700,
          letterSpacing: -2,
        }}
      >
        <Words text={headline} start={PICK + 10} accent={1} />
      </div>
      {apart < 1 && (
        <div style={{ opacity: 1 - apart }}>
          <Hand
            x={1520 - 470 * travel}
            y={1060 + (from + 20 - 1060) * travel}
            size={150}
            press={press}
          />
        </div>
      )}
      {enter && <Sfx at={0} sound="promo2-air" volume={0.5} />}
      <Sfx at={PICK - 2} sound="click" volume={1.2} />
      <Sfx at={PICK + 6} sound="promo2-air" />
      {enter && <Veil length={TITLE} leave={false} />}
    </AbsoluteFill>
  );
};

const PRESS = BEAT * 2 - 6;

export const ButtonPick = ({
  item,
  headline,
  label,
}: {
  item: MenuItem;
  headline: string;
  label: string;
}) => {
  const frame = useCurrentFrame();
  const arrive = tween(frame, 0, 14, overshoot);
  const travel = tween(frame, 4, PRESS - 3, ease);
  const press = interpolate(
    frame,
    [PRESS - 3, PRESS, PRESS + 8],
    [0, 1, 0],
    clamp,
  );
  const chosen = tween(frame, PRESS, PRESS + 5, ease);
  const ripple = tween(frame, PRESS, PRESS + 16, (t) => t);
  // The camera runs into the button and on into the next part.
  const dive = tween(frame, HERO - 12, HERO, ease);
  const BUTTON_Y = 700;
  return (
    <AbsoluteFill style={{ fontFamily: font }}>
      <Sky />
      <AbsoluteFill
        style={{
          transformOrigin: `960px ${BUTTON_Y}px`,
          scale: String(1 + 0.04 * tween(frame, 0, HERO) + 0.9 * dive),
          filter: dive > 0 ? `blur(${dive * 14}px)` : "none",
        }}
      >
        <StackPill item={item} y={HEADER_Y} active={1} scale={0.72} />
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: HEADLINE_Y,
            textAlign: "center",
            fontSize: 100,
            fontWeight: 700,
            letterSpacing: -2,
          }}
        >
          <Words text={headline} start={-30} accent={1} />
        </div>
        <div
          style={{
            position: "absolute",
            left: 960 - 700,
            top: BUTTON_Y - 250,
            width: 1400,
            height: 500,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              position: "absolute",
              width: 700 + 800 * ripple,
              height: 190 + 300 * ripple,
              borderRadius: 300,
              border: `5px solid ${ACCENT}`,
              opacity: ripple > 0 ? 1 - ripple : 0,
            }}
          />
          <div
            style={{
              opacity: tween(frame, 0, 8),
              scale: String((0.6 + 0.4 * arrive) * (1 - 0.07 * press)),
            }}
          >
            <Pill active={chosen} style={{ padding: "52px 92px" }}>
              <PillLabel icon="Go" label={label} active={chosen} size={66} />
            </Pill>
          </div>
        </div>
        <Hand
          x={1640 - 560 * travel}
          y={1140 - (1140 - BUTTON_Y - 24) * travel}
          size={170}
          press={press}
        />
      </AbsoluteFill>
      <Sfx at={1} sound="promo2-pop" />
      <Sfx at={PRESS - 2} sound="click" volume={1.4} />
      <Sfx at={PRESS} sound="promo2-thump" volume={0.55} />
      <Sfx at={PRESS + 6} sound="promo2-ding" volume={0.4} />
      <Sfx at={HERO - 12} sound="promo2-air" />
      <Veil length={HERO} enter={false} />
    </AbsoluteFill>
  );
};
