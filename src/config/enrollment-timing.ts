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
  const mapNew = scene("steps.mapnew", 72 + (newCount - 1) * 42);
  const newSteps = Array.from({ length: newCount }, (_, i) => scene(`steps.new.${i}`, 135));
  const mapOld = scene("steps.mapold", 72 + (oldCount - 1) * 42);
  const oldSteps = Array.from({ length: oldCount }, (_, i) => scene(`steps.old.${i}`, 135));
  const close = scene("steps.close", 360);
  return { title, mapNew, newSteps, mapOld, oldSteps, close, total: end };
};

export const enrollmentV2Timing = (voice: Record<string, { seconds: number }>) => enrollmentTiming({
  ...voice,
  "steps.title": { seconds: Math.max(voice["steps.title"]?.seconds ?? 0, voice["steps.title.girl"]?.seconds ?? 0) },
  "steps.close": { seconds: Math.max(voice["steps.close"]?.seconds ?? 0, voice["steps.close.girl"]?.seconds ?? 0) },
});

// Leave an entrance beat, 12 frames at each stop, and a final reading hold.
export const enrollmentMapStops = (frames: number, count: number) =>
  Array.from({ length: count }, (_, i) => 24 + i * (frames - 60) / (count - 1));
