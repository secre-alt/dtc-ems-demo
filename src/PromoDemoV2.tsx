// A second look for the promo: bright blue and white, menu pills, floating
// windows and layered cards. It tells the same story as PromoDemo, with the
// same chapters, highlights and timing, so edits to those apply to both.
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Series,
  interpolate,
  staticFile,
} from "remotion";
import { clamp } from "./components/flow/shared";
import { BRAND, ENDING, LINE } from "./components/promo/Ending";
import { OPENING } from "./components/promo/Opening";
import { RESULT } from "./components/promo/Result";
import { HERO, PILLARS, TITLE } from "./components/promo/Sections";
import { Ending2 } from "./components/promo2/Ending";
import { ButtonPick, ChapterPick, Pillars2 } from "./components/promo2/Menu";
import { Opening2 } from "./components/promo2/Opening";
import { Shot2 } from "./components/promo2/Shot";
import { Stack } from "./components/promo2/Stack";
import { iconFor } from "./components/promo2/ui";
import {
  Slot,
  VoiceClips,
  Voiceover,
  duck,
  loadVoice,
  speak,
} from "./components/promo2/Voice";
import { BEAT } from "./components/promo/beat";
import {
  HOOK,
  PromoDemoProps,
  chapterFrames,
  highlightsOf,
  list,
  promoMetadata,
} from "./PromoDemo";
import { theme } from "./config/theme";

const MUSIC = 0.55;

export type PromoV2Props = PromoDemoProps & { voice: VoiceClips };

// Where each line of the voiceover can start, and how long it may take.
const voiceSlots = (chapters: PromoDemoProps["chapters"]): Slot[] => {
  const slots: Slot[] = [
    { keys: ["hook"], from: 8, frames: BEAT * 6 - 8 },
    { keys: ["meet"], from: BEAT * 6 + 12, frames: OPENING - BEAT * 6 - 12 },
  ];
  let at = OPENING + PILLARS;
  chapters.forEach((chapter) => {
    slots.push({
      keys: [`${chapter.word}.intro`],
      from: at + 6,
      frames: TITLE + HERO - 6,
    });
    at += TITLE + HERO;
    highlightsOf(chapter).forEach((highlight) => {
      const name = `${chapter.word}.${highlight.scene.id}`;
      slots.push({
        // A step shown twice has a line for each moment.
        keys: [`${name}.${highlight.moment}`, name],
        from: at + 10,
        frames: highlight.frames - 12,
      });
      at += highlight.frames;
    });
    slots.push({
      keys: [`${chapter.word}.result`],
      from: at + 10,
      frames: RESULT - 10,
    });
    at += RESULT;
  });
  // The ending's closing words, then the name.
  slots.push(
    { keys: ["words"], from: at + LINE, frames: BRAND - LINE },
    {
      keys: ["brand"],
      from: at + BRAND + 8,
      frames: ENDING - BRAND - 8,
    },
  );
  return slots;
};

export const promoV2Metadata: CalculateMetadataFunction<PromoV2Props> = async (
  options,
) => {
  const base = await promoMetadata(options);
  const chapters = base.props!.chapters!;
  const voice = await loadVoice();
  if (!Object.keys(voice).length) {
    console.warn("PromoDemoV2 has no voiceover. See README.md to make one.");
  } else {
    speak(voiceSlots(chapters), voice)
      .filter((line) => line.tooLong)
      .forEach((line) =>
        console.warn(
          `Voiceover "${line.key}" is cut off. Shorten it in src/config/voiceover.json.`,
        ),
      );
  }
  return { ...base, props: { chapters, voice } };
};

export const PromoDemoV2 = ({ chapters, voice }: PromoV2Props) => {
  if (!chapters.length) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: theme.paper,
          alignItems: "center",
          justifyContent: "center",
          fontFamily: theme.font,
          fontSize: 44,
        }}
      >
        No recording yet. Run: npm run record
      </AbsoluteFill>
    );
  }
  const names = chapters.map((chapter) => chapter.name);
  const items = chapters.map((chapter) => ({
    name: chapter.name,
    icon: iconFor(chapter.word),
  }));
  const total = chapters.reduce(
    (sum, chapter) => sum + chapterFrames(chapter),
    OPENING + PILLARS + ENDING,
  );
  const spoken = speak(voiceSlots(chapters), voice);
  const lowered = list(names.map((name) => name.toLowerCase()));
  // The screen that rises in the opening: the first step, as it begins.
  const first = highlightsOf(chapters[0])[0].scene;
  return (
    <AbsoluteFill>
      <Audio
        src={staticFile("assets/audio/promo2-music.wav")}
        loop
        volume={(frame) =>
          interpolate(
            frame,
            [0, 30, total - 60, total - 1],
            [0, 1, 1, 0],
            clamp,
          ) *
          MUSIC *
          duck(frame, spoken)
        }
      />
      <Voiceover lines={spoken} />
      <Series>
        <Series.Sequence durationInFrames={OPENING}>
          <Opening2
            hook={HOOK}
            subtitle={lowered.charAt(0).toUpperCase() + lowered.slice(1)}
            screen={{
              src: `${chapters[0].flow.folder}/${first.file}`,
              time: first.trim + 0.4,
            }}
          />
        </Series.Sequence>
        <Series.Sequence durationInFrames={PILLARS}>
          <Pillars2 items={items} />
        </Series.Sequence>
        {chapters.flatMap((chapter, c) => [
          <Series.Sequence
            key={`${chapter.folder}-title`}
            durationInFrames={TITLE}
          >
            <ChapterPick
              items={items}
              active={c}
              headline={chapter.headline}
              enter={c > 0}
            />
          </Series.Sequence>,
          <Series.Sequence
            key={`${chapter.folder}-button`}
            durationInFrames={HERO}
          >
            <ButtonPick
              item={items[c]}
              headline={chapter.headline}
              label={chapter.button}
            />
          </Series.Sequence>,
          ...highlightsOf(chapter).map((highlight, i) => (
            <Series.Sequence
              key={`${chapter.folder}-${highlight.caption}`}
              durationInFrames={highlight.frames}
            >
              <Shot2
                flow={chapter.flow}
                scene={highlight.scene}
                moment={highlight.moment}
                caption={highlight.caption}
                icon={items[c].icon}
                mirror={i % 2 === 1}
                first={i === 0}
              />
            </Series.Sequence>
          )),
          <Series.Sequence
            key={`${chapter.folder}-result`}
            durationInFrames={RESULT}
          >
            <Stack
              name={chapter.name}
              steps={highlightsOf(chapter).map((h) => h.caption)}
              result={chapter.result}
            />
          </Series.Sequence>,
        ])}
        <Series.Sequence durationInFrames={ENDING}>
          <Ending2
            rows={chapters.map(({ name, detail }) => ({ name, detail }))}
            words={chapters.map((chapter) => chapter.word)}
            icons={items.map((item) => item.icon)}
          />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
