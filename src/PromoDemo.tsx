// A promotional video made from the three real recordings: enrollment,
// documents and appointments. Each gets a short chapter of highlights.
import { Audio } from "@remotion/media";
import {
  AbsoluteFill,
  CalculateMetadataFunction,
  Series,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import { Flow, loadFlow } from "./components/flow/recording";
import { clamp } from "./components/flow/shared";
import { Backdrop } from "./components/promo/Backdrop";
import { BRAND, ENDING, Ending, LINE } from "./components/promo/Ending";
import { OPENING, Opening } from "./components/promo/Opening";
import { RESULT, Result } from "./components/promo/Result";
import {
  ChapterTitle,
  HERO,
  HeroButton,
  PILLARS,
  Pillars,
  TITLE,
} from "./components/promo/Sections";
import { Shot } from "./components/promo/Shot";
import { BEAT } from "./components/promo/beat";
import {
  Slot,
  VoiceClips,
  Voiceover,
  duck,
  loadVoice,
  speak,
} from "./components/promo2/Voice";
import { Moment, plan } from "./components/promo/focus";
import { theme } from "./config/theme";

export const HOOK = "Still lining up for school paperwork?";
const MUSIC = 0.5;

type Highlight = { scene: string; moment: Moment; caption: string };

// The words and the highlights of each chapter. A highlight names a step in
// the recording and the moment of it to show. Change them here.
const CHAPTERS: {
  folder: string;
  name: string;
  headline: string;
  button: string;
  result: string;
  detail: string;
  word: string;
  highlights: Highlight[];
}[] = [
  {
    folder: "assets/recordings/flow",
    name: "Enrollment",
    headline: "Enroll online",
    button: "Submit application",
    result: "From applicant to enrolled",
    detail: "From application to Certificate of Registration",
    word: "Enroll",
    highlights: [
      {
        scene: "admission",
        moment: "application",
        caption: "Apply online and submit your application",
      },
      {
        scene: "application-review",
        moment: "result",
        caption: "The Registrar approves",
      },
      {
        scene: "enrollment",
        moment: "result",
        caption: "Submit your enrollment",
      },
      {
        scene: "certificate",
        moment: "result",
        caption: "Get your Certificate of Registration",
      },
    ],
  },
  {
    folder: "assets/recordings/document-flow",
    name: "Documents",
    headline: "Request documents",
    button: "Submit request",
    result: "Tracked to release",
    detail: "From request to release",
    word: "Request",
    highlights: [
      { scene: "request", moment: "typing", caption: "Ask from your account" },
      {
        scene: "request",
        moment: "result",
        caption: "Submit your request",
      },
      {
        scene: "assessment",
        moment: "result",
        caption: "Requirements are checked",
      },
      { scene: "payment", moment: "result", caption: "Payment is recorded" },
      { scene: "released", moment: "result", caption: "Follow every status" },
    ],
  },
  {
    folder: "assets/recordings/appointment-flow",
    name: "Appointments",
    headline: "Book the Registrar",
    button: "Request appointment",
    result: "Consultation completed",
    detail: "From booking to a completed visit",
    word: "Book",
    highlights: [
      // The fourth click picks the time.
      { scene: "booking", moment: 3, caption: "Pick a date and time" },
      {
        scene: "booking",
        moment: "result",
        caption: "Submit your appointment",
      },
      {
        scene: "confirmation",
        moment: "result",
        caption: "The Registrar confirms",
      },
      {
        scene: "completed",
        moment: "result",
        caption: "Every visit on record",
      },
    ],
  },
];

type Chapter = (typeof CHAPTERS)[number] & { flow: Flow };

export type PromoDemoProps = { chapters: Chapter[] };

// The highlights whose step is in the recording.
export const highlightsOf = (chapter: Chapter) =>
  chapter.highlights.flatMap((highlight) => {
    const scene = chapter.flow.scenes.find((s) => s.id === highlight.scene);
    return scene
      ? [
          {
            ...highlight,
            scene,
            frames: plan(scene, highlight.moment).parts.reduce(
              (sum, part) => sum + part.frames,
              0,
            ),
          },
        ]
      : [];
  });

export const chapterFrames = (chapter: Chapter) =>
  TITLE +
  HERO +
  highlightsOf(chapter).reduce((sum, highlight) => sum + highlight.frames, 0) +
  RESULT;

// Uses every flow that has been recorded. One that has not is left out.
export const promoMetadata: CalculateMetadataFunction<
  PromoDemoProps
> = async () => {
  const loaded = await Promise.all(
    CHAPTERS.map(async (chapter) => {
      const flow = await loadFlow(chapter.folder);
      return flow ? { ...chapter, flow } : null;
    }),
  );
  const chapters = loaded.filter(
    (chapter): chapter is Chapter =>
      chapter !== null && highlightsOf(chapter).length > 0,
  );
  CHAPTERS.filter(
    (chapter) => !chapters.some((c) => c.folder === chapter.folder),
  ).forEach((chapter) =>
    console.warn(
      `PromoDemo leaves out "${chapter.name}": no recording in public/${chapter.folder}.`,
    ),
  );
  return {
    props: { chapters },
    durationInFrames: chapters.length
      ? chapters.reduce(
          (sum, chapter) => sum + chapterFrames(chapter),
          OPENING + PILLARS + ENDING,
        )
      : 90,
  };
};

// Where each line of the voiceover can start, and how long it may take.
export const voiceSlots = (chapters: PromoDemoProps["chapters"]): Slot[] => {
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

export type PromoV1Props = PromoDemoProps & { voice: VoiceClips };

// PromoDemo with the same voiceover as PromoDemoV2 (src/config/voiceover.json).
export const promoV1Metadata: CalculateMetadataFunction<PromoV1Props> = async (
  options,
) => {
  const base = await promoMetadata(options);
  const chapters = base.props!.chapters!;
  const voice = await loadVoice();
  if (!Object.keys(voice).length) {
    console.warn("PromoDemo has no voiceover. See README.md to make one.");
  }
  return { ...base, props: { chapters, voice } };
};

const ResultScreen = ({ text }: { text: string }) => (
  <AbsoluteFill>
    <Backdrop />
    <Result frame={useCurrentFrame()} text={text} />
  </AbsoluteFill>
);

export const list = (names: string[]) =>
  names.length < 2
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

export const PromoDemo = ({ chapters, voice = {} }: PromoV1Props) => {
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
  const total = chapters.reduce(
    (sum, chapter) => sum + chapterFrames(chapter),
    OPENING + PILLARS + ENDING,
  );
  const lowered = list(names.map((name) => name.toLowerCase()));
  const spoken = speak(voiceSlots(chapters), voice);
  return (
    <AbsoluteFill>
      <Audio
        src={staticFile("assets/audio/promo-music.wav")}
        loop
        volume={(frame) =>
          interpolate(
            frame,
            [0, 20, total - 45, total - 1],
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
          <Opening
            hook={HOOK}
            subtitle={lowered.charAt(0).toUpperCase() + lowered.slice(1)}
          />
        </Series.Sequence>
        <Series.Sequence durationInFrames={PILLARS}>
          <Pillars names={names} />
        </Series.Sequence>
        {chapters.flatMap((chapter, c) => [
          <Series.Sequence
            key={`${chapter.folder}-title`}
            durationInFrames={TITLE}
          >
            <ChapterTitle
              number={c + 1}
              name={chapter.name}
              headline={chapter.headline}
            />
          </Series.Sequence>,
          <Series.Sequence
            key={`${chapter.folder}-button`}
            durationInFrames={HERO}
          >
            <HeroButton label={chapter.button} />
          </Series.Sequence>,
          ...highlightsOf(chapter).map((highlight, i) => (
            <Series.Sequence
              key={`${chapter.folder}-${highlight.caption}`}
              durationInFrames={highlight.frames}
            >
              <Shot
                flow={chapter.flow}
                scene={highlight.scene}
                moment={highlight.moment}
                caption={highlight.caption}
                mirror={i % 2 === 1}
              />
            </Series.Sequence>
          )),
          <Series.Sequence
            key={`${chapter.folder}-result`}
            durationInFrames={RESULT}
          >
            <ResultScreen text={chapter.result} />
          </Series.Sequence>,
        ])}
        <Series.Sequence durationInFrames={ENDING}>
          <Ending
            rows={chapters.map(({ name, detail }) => ({ name, detail }))}
            words={chapters.map((chapter) => chapter.word)}
          />
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
