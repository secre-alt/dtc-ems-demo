import {
  loadVoice,
  speak,
  VoiceClips,
  Voiceover,
} from "./components/promo2/Voice";
import type { CalculateMetadataFunction } from "remotion";
import { loadFlow, Flow, Scene } from "./components/flow/recording";
import {
  AbsoluteFill,
  Sequence,
  OffthreadVideo,
  staticFile,
  interpolate,
  useCurrentFrame,
} from "remotion";

const steps = [
  {
    role: "THE COMPLETE FLOW",
    title: "Assigning sections",
    detail: "When a student enrolls while the timetable is still a draft",
    note: "A guided walkthrough of the DTC enrollment process.",
  },
  {
    role: "STUDENT",
    title: "Submit enrollment",
    detail:
      "Choose the subjects and submit the enrollment for the current term.",
    note: "If no eligible published group fits the complete load, the enrollment waits for section assignment.",
  },
  {
    role: "ADMINISTRATOR",
    title: "Prepare the timetable",
    detail:
      "Open Programs → Draft timetables. Create a normal draft for the program, year, group and capacity.",
    note: "Configure rooms and instructors. A draft does not create offerings or reserve seats.",
  },
  {
    role: "ADMINISTRATOR",
    title: "Review every subject",
    detail:
      "Enter teaching requirements, generate suggestions or set the schedule manually, then save the draft.",
    note: "Resolve all missing assignments and conflicts. Check rooms, instructors, days and times.",
  },
  {
    role: "ADMINISTRATOR",
    title: "Publish the saved timetable",
    detail: "Confirm the review and select Publish saved timetable.",
    note: "Only a normal draft can be published. Demonstration-mode timetables cannot create live offerings.",
  },
  {
    role: "REGISTRAR",
    title: "Assign the waiting student",
    detail:
      "Open Enrollments, review the pending student, and choose an available section for every subject.",
    note: "Select Assign sections. Publishing does not automatically assign students already waiting.",
  },
  {
    role: "CASHIER",
    title: "Verify payment",
    detail:
      "After the complete section load is recorded, the student pays and the Cashier verifies the payment.",
    note: "The enrollment remains pending until the Registrar completes the review.",
  },
  {
    role: "REGISTRAR & STUDENT",
    title: "Complete enrollment",
    detail:
      "The Registrar reviews and approves the paid enrollment. The student can then access the Certificate of Registration.",
    note: "New eligible enrollments may be assigned automatically to a published group when the full load fits.",
  },
];

const Slide: React.FC<{
  step: (typeof steps)[number];
  index: number;
  scene?: Scene;
}> = ({ step, index, scene, folder }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#f5f7fa",
        fontFamily: "Arial, sans-serif",
        color: "#101c35",
        padding: "80px 120px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 3,
          color: "#0f4cdb",
        }}
      >
        <span>DTC EMS / WALKTHROUGH</span>
        <span>{String(index + 1).padStart(2, "0")} / 08</span>
      </div>
      <div style={{ height: 5, background: "#dbe5f5", marginTop: 32 }}>
        <div
          style={{
            height: "100%",
            width: `${((index + 1) / steps.length) * 100}%`,
            background: "#0f4cdb",
          }}
        />
      </div>
      <div
        style={{
          display: "flex",
          flex: 1,
          alignItems: "center",
          gap: 90,
          opacity: interpolate(frame, [0, 12], [0, 1], {
            extrapolateRight: "clamp",
          }),
          translate: `0px ${interpolate(frame, [0, 18], [28, 0], { extrapolateRight: "clamp" })}px`,
        }}
      >
        <div style={{ flex: 1 }}>
          <div
            style={{
              fontSize: 23,
              fontWeight: 700,
              letterSpacing: 3,
              color: "#0f4cdb",
              marginBottom: 30,
            }}
          >
            {step.role}
          </div>
          <div
            style={{
              fontSize: 82,
              lineHeight: 1.06,
              fontWeight: 700,
              letterSpacing: -3,
            }}
          >
            {step.title}
          </div>
          <div
            style={{
              fontSize: 36,
              lineHeight: 1.4,
              color: "#42516a",
              marginTop: 35,
            }}
          >
            {step.detail}
          </div>
        </div>
        {scene ? (
          <div style={{ width: 980 }}>
            <div
              style={{
                fontSize: 20,
                fontWeight: 700,
                color: "#0f4cdb",
                marginBottom: 15,
              }}
            >
              REAL APP RECORDING ? FICTIONAL DEMO DATA
            </div>
            <OffthreadVideo
              src={staticFile(`${folder}/${scene.file}`)}
              trimBefore={Math.round(scene.trim * 30)}
              muted
              style={{
                width: "100%",
                borderRadius: 16,
                boxShadow: "0 20px 65px rgba(17,42,82,.15)",
              }}
            />
            <div
              style={{
                fontSize: 22,
                lineHeight: 1.4,
                color: "#42516a",
                marginTop: 18,
              }}
            >
              {step.note}
            </div>
          </div>
        ) : (
          <div
            style={{
              width: 560,
              background: "white",
              borderRadius: 24,
              padding: "48px 52px",
              boxShadow: "0 20px 65px rgba(17,42,82,.1)",
              borderTop: "8px solid #ffc72c",
            }}
          >
            <div
              style={{
                fontSize: 22,
                letterSpacing: 2,
                color: "#0f4cdb",
                fontWeight: 700,
                marginBottom: 24,
              }}
            >
              WHAT TO KNOW
            </div>
            <div style={{ fontSize: 31, lineHeight: 1.45 }}>{step.note}</div>
          </div>
        )}
      </div>
      <div style={{ fontSize: 22, color: "#728096" }}>
        DANAO TECHNOLOGICAL COLLEGE{" "}
        <span style={{ float: "right" }}>
          Illustrated workflow · fictional example
        </span>
      </div>
    </AbsoluteFill>
  );
};

export const sectionVoiceMetadata: CalculateMetadataFunction<{
  voice: VoiceClips;
  flow: Flow | null;
}> = async () => ({
  props: {
    voice: await loadVoice("assets/demos-voiceover"),
    flow:
      (await loadFlow("assets/recordings/section-flow")) ??
      (await loadFlow("assets/recordings/flow")),
  },
});
export const SectionAssignmentDemo: React.FC<{
  voice: VoiceClips;
  flow: Flow | null;
}> = ({ voice, flow }) => {
  const lines = speak(
    steps.map((_, index) => ({
      keys: [`section.${index}`],
      from: index * 270 + 15,
      frames: 245,
    })),
    voice,
  );
  for (const line of lines)
    if (line.tooLong)
      console.warn(`Voiceover ${line.key} is too long for its scene.`);
  return (
    <AbsoluteFill>
      <Voiceover lines={lines} folder="assets/demos-voiceover" />
      {steps.map((step, index) => (
        <Sequence
          key={step.title}
          name={step.title}
          from={index * 270}
          durationInFrames={270}
        >
          <Slide
            step={step}
            index={index}
            folder={flow?.folder}
            scene={flow?.scenes.find(
              (scene) =>
                scene.id ===
                (
                  {
                    1: "enrollment",
                    5: "sections",
                    6: "payment",
                    7: "certificate",
                  } as Record<number, string>
                )[index],
            )}
          />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
