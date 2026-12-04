// Keep narration at its original speed, with time to enter and read the result.
export const enrollmentTiming = (
  voice: Record<string, { seconds: number }>,
  newCount = 6,
  oldCount = 9,
) => {
  let end = 0;
  const scene = (key: string, minimum: number) => {
    const seconds = voice[key]?.seconds ?? 0;
    if (!Number.isFinite(seconds) || seconds < 0) {
      throw new Error(`Invalid voice duration: ${key}`);
    }
    const frames = Math.max(minimum, Math.ceil(seconds * 30) + 48);
    const slot = { key, from: end, frames };
    end += frames;
    return slot;
  };
  const title = scene("steps.title", 150);
  const mapNew = scene("steps.mapnew", 150);
  const newSteps = Array.from({ length: newCount }, (_, i) => scene(`steps.new.${i}`, 135));
  const mapOld = scene("steps.mapold", 150);
  const oldSteps = Array.from({ length: oldCount }, (_, i) => scene(`steps.old.${i}`, 135));
  const close = scene("steps.close", 270);
  return { title, mapNew, newSteps, mapOld, oldSteps, close, total: end };
};
