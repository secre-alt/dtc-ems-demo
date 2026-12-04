export const enrollmentMusicMix = (frame: number, journeyAt: number, recapAt: number) => {
  const ramp = (start: number) => Math.max(0, Math.min(1, (frame - start) / 36));
  const journey = ramp(journeyAt - 36);
  const recap = ramp(recapAt);
  return [1 - journey, journey * (1 - recap), recap];
};
