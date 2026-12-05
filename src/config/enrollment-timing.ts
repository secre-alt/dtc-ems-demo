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

const narrationSequence = (voice: Record<string, { seconds: number }>, sections: { keys: string[]; minimum: number }[]) => {
  let from = 18;
  return sections.map(({ keys, minimum }) => {
    const lengths = keys.map((key) => voice[key]?.seconds ?? 0);
    if (lengths.some((seconds) => !Number.isFinite(seconds) || seconds < 0)) throw new Error("Invalid narration voice duration");
    const frames = Math.max(minimum, Math.ceil(Math.max(...lengths) * 30));
    const slot = { keys, from, frames };
    from += frames + 6;
    return slot;
  });
};

export const enrollmentV2Intro = (voice: Record<string, { seconds: number }>) => narrationSequence(voice, [
  { keys: ["steps.title", "steps.title.girl"], minimum: 30 },
  { keys: ["steps.title.enrolled"], minimum: 66 },
  { keys: ["steps.title.onestep"], minimum: 45 },
]);

export const enrollmentV2Outro = (voice: Record<string, { seconds: number }>) => narrationSequence(voice, [
  { keys: ["steps.close", "steps.close.girl"], minimum: 60 },
  { keys: ["steps.close.new"], minimum: 66 },
  { keys: ["steps.close.old"], minimum: 66 },
  { keys: ["steps.close.bye", "steps.close.bye.girl"], minimum: 60 },
]);

export const enrollmentV2Timing = (voice: Record<string, { seconds: number }>) => enrollmentTiming({
  ...voice,
  "steps.title": { seconds: enrollmentV2Intro(voice).reduce((sum, slot) => sum + slot.frames + 6, 0) / 30 },
  "steps.close": { seconds: enrollmentV2Outro(voice).reduce((sum, slot) => sum + slot.frames + 6, 0) / 30 },
});

// Leave an entrance beat, 12 frames at each stop, and a final reading hold.
export const enrollmentMapStops = (frames: number, count: number) =>
  Array.from({ length: count }, (_, i) => 24 + i * (frames - 60) / (count - 1));
