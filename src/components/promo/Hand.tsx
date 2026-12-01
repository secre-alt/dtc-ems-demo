// A large pointing hand. Its fingertip sits exactly at x, y.
const TIP = { x: 22, y: 3 };

export const Hand = ({
  x,
  y,
  size = 140,
  press = 0,
}: {
  x: number;
  y: number;
  // Height in pixels.
  size?: number;
  // From 0 to 1 while clicking.
  press?: number;
}) => {
  const unit = size / 72;
  return (
    <svg
      width={64 * unit}
      height={size}
      viewBox="0 0 64 72"
      style={{
        position: "absolute",
        left: x - TIP.x * unit,
        top: y - TIP.y * unit,
        overflow: "visible",
        transformOrigin: `${TIP.x * unit}px ${TIP.y * unit}px`,
        scale: String(1 - 0.16 * press),
        filter: "drop-shadow(0 10px 14px rgba(0,0,0,.45))",
      }}
    >
      <path
        d="M17 8C17 1 27 1 27 8V33C27 28 36 28 36 34V37C36 32 45 32 45 38V41C45 36 54 36 54 42V52C54 63 47 70 36 70H29C21 70 17 66 13 60L5 48C1 41 9 36 14 42L17 46Z"
        fill="#fff"
        stroke="#0B1020"
        strokeWidth={3.6}
        strokeLinejoin="round"
      />
      <path
        d="M27 33V45M36 37V46M45 41V47"
        stroke="#0B1020"
        strokeWidth={3}
        strokeLinecap="round"
      />
    </svg>
  );
};
