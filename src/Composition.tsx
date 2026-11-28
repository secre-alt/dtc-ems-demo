import { Composition } from "remotion";
import { DTCEMSDemo } from "./DTCEMSDemo";
import { video } from "./config/timeline";
import { FlowDemo, flowMetadata } from "./FlowDemo";

export const MyComposition = () => {
  return (
    <>
      <Composition
        id="DTCEMSDemo"
        component={DTCEMSDemo}
        durationInFrames={video.seconds * video.fps}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="FullFlowDemo"
        component={FlowDemo}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ flow: null, command: "npm run record:flow" }}
        calculateMetadata={flowMetadata("assets/recordings/flow")}
      />
      <Composition
        id="LiveDemoPilot"
        component={FlowDemo}
        durationInFrames={90}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={{ flow: null, command: "npm run record" }}
        calculateMetadata={flowMetadata("assets/recordings/document-flow")}
      />
    </>
  );
};
