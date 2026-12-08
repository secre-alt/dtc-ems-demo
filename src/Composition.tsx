import { Composition } from "remotion";
import {
  SectionAssignmentDemo,
  sectionVoiceMetadata,
} from "./SectionAssignmentDemo";
import {
  EnrollmentCharacterSheet,
  EnrollmentStepsDemo,
  STEPS_FPS,
  STEPS_TOTAL,
  stepsMetadata,
} from "./EnrollmentStepsDemo";
import { EnrollmentStepsV2, STEPS_V2_TOTAL, V2_HEIGHT, V2_WIDTH, stepsV2Metadata } from "./EnrollmentStepsV2";
import { CCS_FPS, CCS_HEIGHT, CCS_TOTAL, CCS_WIDTH, CcsLogoReveal } from "./CcsLogoReveal";
import { FlowDemo, flowMetadata } from "./FlowDemo";
import { DefenseHighlights, defenseMetadata } from "./DefenseHighlights";
import { DefenseHighlightsV2, defenseV2Metadata } from "./DefenseHighlightsV2";
import { PromoDemo, promoV1Metadata } from "./PromoDemo";
import { PromoDemoV2, promoV2Metadata } from "./PromoDemoV2";

export const MyComposition = () => {
  return (
    <>
      <Composition
        id="EnrollmentCharacterSheet"
        component={EnrollmentCharacterSheet}
        durationInFrames={120}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="SectionAssignmentDemo"
        component={SectionAssignmentDemo}
        defaultProps={{ voice: {}, flow: null }}
        calculateMetadata={sectionVoiceMetadata}
        durationInFrames={2160}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="EnrollmentStepsDemo"
        component={EnrollmentStepsDemo}
        defaultProps={{ voice: {} }}
        calculateMetadata={stepsMetadata}
        durationInFrames={STEPS_TOTAL}
        fps={STEPS_FPS}
        width={1920}
        height={1080}
      />
      <Composition
        id="EnrollmentStepsV2"
        component={EnrollmentStepsV2}
        defaultProps={{ voice: {} }}
        calculateMetadata={stepsV2Metadata}
        durationInFrames={STEPS_V2_TOTAL}
        fps={STEPS_FPS}
        width={V2_WIDTH}
        height={V2_HEIGHT}
      />
      <Composition
        id="CcsLogoReveal"
        component={CcsLogoReveal}
        durationInFrames={CCS_TOTAL}
        fps={CCS_FPS}
        width={CCS_WIDTH}
        height={CCS_HEIGHT}
      />
      <Composition
        id="FullFlowDemo"
        component={FlowDemo}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          flow: null,
          voice: {},
          command: "npm run record:flow",
          subtitle: "From application to Certificate of Registration",
          signoff: "From application to enrolled student.",
        }}
        calculateMetadata={flowMetadata("assets/recordings/flow")}
      />
      <Composition
        id="LiveDemoPilot"
        component={FlowDemo}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          flow: null,
          voice: {},
          command: "npm run record",
          subtitle: "Document requests, from submission to release",
          signoff: "Every request, tracked to release.",
        }}
        calculateMetadata={flowMetadata("assets/recordings/document-flow")}
      />
      <Composition
        id="AppointmentDemo"
        component={FlowDemo}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{
          flow: null,
          voice: {},
          command: "npm run record:appointments",
          subtitle: "Registrar consultations, from booking to completion",
          signoff: "Every consultation, booked and tracked.",
        }}
        calculateMetadata={flowMetadata("assets/recordings/appointment-flow")}
      />
      <Composition
        id="PromoDemo"
        component={PromoDemo}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ chapters: [], voice: {} }}
        calculateMetadata={promoV1Metadata}
      />
      <Composition
        id="PromoDemoV2"
        component={PromoDemoV2}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ chapters: [], voice: {} }}
        calculateMetadata={promoV2Metadata}
      />
      <Composition
        id="DefenseHighlights"
        component={DefenseHighlights}
        durationInFrames={3960}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ voice: {}, frames: [] }}
        calculateMetadata={defenseMetadata}
      />
      <Composition
        id="DefenseHighlightsV2"
        component={DefenseHighlightsV2}
        durationInFrames={3960}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ voice: {}, frames: [] }}
        calculateMetadata={defenseV2Metadata}
      />
    </>
  );
};
