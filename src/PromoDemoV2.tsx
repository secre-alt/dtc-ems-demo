// A second look for the promo: warm orange and peach, menu pills, floating
// windows and layered cards. It tells the same story as PromoDemo, with the
// same chapters, highlights and timing, so edits to those apply to both.
import { Audio } from "@remotion/media";
import { CSSProperties } from "react";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Series,
  interpolate,
  staticFile,
} from "remotion";
import { clamp } from "./components/flow/shared";
import { ENDING } from "./components/promo/Ending";
import { OPENING } from "./components/promo/Opening";
import { HERO, PILLARS, TITLE } from "./components/promo/Sections";
import { RESULT } from "./components/promo/Result";
import { Ending2 } from "./components/promo2/Ending";
import { ButtonPick, ChapterPick, Pillars2 } from "./components/promo2/Menu";
import { Opening2 } from "./components/promo2/Opening";
import { Shot2 } from "./components/promo2/Shot";
import { Stack } from "./components/promo2/Stack";
import { iconFor } from "./components/promo2/ui";
import {
  VoiceClips,
  Voiceover,
  duck,
  loadVoice,
  speak,
} from "./components/promo2/Voice";
import {
  HOOK,
  PromoDemoProps,
  chapterFrames,
  highlightsOf,
  list,
  promoMetadata,
  voiceSlots,
} from "./PromoDemo";
import { theme } from "./config/theme";

const MUSIC = 0.65;

export type PromoV2Props = PromoDemoProps & { voice: VoiceClips };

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
          backgroundColor: "#F4F8FF",
          color: "#0B1A3D",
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
    <AbsoluteFill style={{
      "--promo-ink": "#0B1A3D",
      "--promo-soft-ink": "#4A5F8C",
      "--promo-accent": "#1F5BFF",
      "--promo-success": "#F5B400",
      "--promo-deep": "#1546C8",
      "--promo-paper": "#F4F8FF",
      "--promo-peach": "#DCEBFF",
      "--promo-light": "#BBD5FF",
      "--promo-shadow-rgb": "30,74,160",
      "--promo-paper-shadow-alpha": ".22",
      "--promo-glow-rgb": "255,199,44",
      "--promo-veil": "rgba(226,240,255,.96)",
      "--promo-clouds": "radial-gradient(70% 90% at 90% 10%, #FFE8A3 0%, transparent 100%), radial-gradient(60% 70% at 10% 90%, #C6DCFF 0%, transparent 100%)",
      backgroundColor: "#F4F8FF",
    } as CSSProperties}>
      <Audio
        src={staticFile("assets/audio/promo2-earshot/music.mp3")}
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
      <Voiceover lines={spoken} volume={0.82} />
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
