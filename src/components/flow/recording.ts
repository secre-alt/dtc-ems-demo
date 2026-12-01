// What every video that plays a real recording needs: the recording's data,
// the camera, the sounds and the step names.
import { Easing, interpolate, staticFile } from "remotion";
import type { SoundEvent } from "../Interaction";
import { FPS, clamp, ease } from "./shared";

export type Event = {
  type: "click" | "key" | "wide" | "look";
  time: number;
  x?: number;
  y?: number;
  space?: boolean;
  // Where the clicked or shown element is. Older recordings do not have it.
  box?: { x: number; y: number; width: number; height: number };
};
export type Scene = {
  id: string;
  title: string;
  role: string;
  file: string;
  trim: number;
  end: number;
  events: Event[];
};
export type Flow = {
  width: number;
  height: number;
  scenes: Scene[];
  // Where the clips are, inside public/.
  folder: string;
};
// The recordings are private and ignored by Git, so they load at run time.
export const loadFlow = async (folder: string): Promise<Flow | null> => {
  const response = await fetch(staticFile(`${folder}/flow.json`));
  return response.ok ? { ...(await response.json()), folder } : null;
};

// Stops just short of the last frame, so a clip never runs past its video.
export const clipFrames = (scene: Scene) =>
  Math.floor((scene.end - scene.trim - 0.5) * FPS);

// Glides in shortly before each click or look, and pulls back to show each result.
export const camera = (
  time: number,
  events: Event[],
  flow: Flow,
  maxZoom: number,
) => {
  let state = { x: 0.5, y: 0.5, zoom: 1 };
  for (const event of events) {
    if (event.type === "key") continue;
    // A "look" moves in like a click does.
    const click = event.type === "click" || event.type === "look";
    const p = interpolate(
      time,
      click
        ? [event.time - 0.9, event.time - 0.1]
        : [event.time, event.time + 0.8],
      [0, 1],
      { ...clamp, easing: ease },
    );
    const mix = (a: number, b: number) => a + (b - a) * p;
    state = {
      x: click ? mix(state.x, event.x! / flow.width) : state.x,
      y: click ? mix(state.y, event.y! / flow.height) : state.y,
      zoom: mix(state.zoom, click ? maxZoom : 1),
    };
  }
  return state;
};

// A page change gets a whoosh. The last one is the step's result, so it gets
// the success sound instead.
export const soundsFor = (events: Event[]) => {
  const done = events.filter((event) => event.type === "wide").at(-1);
  // A "look" is only a camera move, so it makes no sound.
  const heard = events.filter(
    (event): event is Event & { type: SoundEvent["type"] } =>
      event.type !== "look",
  );
  const sounds: SoundEvent[] = heard.map((event) => ({
    // A whoosh is loudest in its middle. This puts that on the fastest part of
    // the camera's pull back.
    time:
      event.type === "wide" && event !== done ? event.time + 0.08 : event.time,
    space: event.space,
    type:
      event.type !== "wide"
        ? event.type
        : event === done
          ? "success"
          : "whoosh",
  }));
  return { sounds, done: done?.time ?? null };
};

// Short names for the header. Other recordings fall back to their full title.
export const LABELS: Record<string, string> = {
  request: "Submit request",
  assessment: "Check requirements",
  payment: "Record payment",
  release: "Release document",
  released: "Track status",
  admission: "Apply online",
  "application-review": "Approve application",
  activation: "Activate account",
  enrollment: "Enroll",
  sections: "Assign sections",
  approval: "Approve enrollment",
  certificate: "Get certificate",
  booking: "Book consultation",
  confirmation: "Confirm request",
  confirmed: "See confirmation",
  visit: "Record the visit",
  completed: "Visit completed",
};
export const labelOf = (scene: Scene) => LABELS[scene.id] ?? scene.title;
