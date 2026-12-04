// Position and walking intensity share the same acceleration and stop.
export const enrollmentMove = (frame: number, from: number, to: number) => {
  const u = Math.max(0, Math.min(1, (frame - from) / (to - from)));
  return { progress: u * u * (3 - 2 * u), walk: 4 * u * (1 - u) };
};

// The outgoing panel covers the cut; the incoming panel continues offscreen.
export const enrollmentWipe = (frame: number, frames: number) => {
  if (frame < 14) return enrollmentMove(frame, 0, 14).progress;
  if (frame >= frames - 14) return enrollmentMove(frame, frames - 14, frames - 1).progress - 1;
  return null;
};

// Match the front arm's shoulder, elbow, and palm in Person's local coordinates.
export const enrollmentHand = (reach: number, female: boolean) => {
  const a = (-12 - reach * 48) * Math.PI / 180;
  const b = (-12 - reach * 36) * Math.PI / 180;
  const forearmX = -Math.sin(b) * 46 * (female ? 0.82 : 1);
  const forearmY = 34 + Math.cos(b) * 46;
  return {
    x: (female ? 34 : 40) + Math.cos(a) * forearmX - Math.sin(a) * forearmY,
    y: -225 + Math.sin(a) * forearmX + Math.cos(a) * forearmY,
  };
};
