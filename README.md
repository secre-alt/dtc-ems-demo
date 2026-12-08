# DTC EMS — System Demonstration

Editable Remotion 4.0.547 project for Danao Technological College, 1920 × 1080, 30 fps. The videos play real recordings of the app, made with fictional data in a separate demo database.

| Video | What it shows | Record it with |
| --- | --- | --- |
| `PromoDemo` | A promo of about 79 seconds covering all three flows | uses the three recordings below |
| `PromoDemoV2` | The same promo story with a bright blue-and-white look | uses the same three recordings |
| `FullFlowDemo` | Application to Certificate of Registration | `npm run record:flow` |
| `LiveDemoPilot` | A document request, to release | `npm run record` |
| `AppointmentDemo` | A Registrar consultation, to completion | `npm run record:appointments` |

```text
npm run dev                          preview in Remotion Studio
npm run render                       render the promo to out/PromoDemo.mp4
npm run render -- FullFlowDemo       render another video by name
npm run render:draft                 half size, for a quick look
```

On PowerShell systems that block npm.ps1/npx.ps1, use npm.cmd and npx.cmd.

## Docker

Install Docker with Linux container support (Docker Desktop on Windows), then run:

```sh
docker compose up --build
```

Open http://localhost:3000 for Remotion Studio. Stop it with `docker compose down`.
The image includes Node, project dependencies, and Chrome for rendering.

Render with the existing scripts; output is saved in your local `out/` folder:

```sh
docker compose run --rm studio npm run render -- PromoDemoV2
docker compose run --rm studio npm run render:draft -- EnrollmentStepsDemo
```

Run `docker compose build` after changing source files or assets. The image includes
the contents of `public/`, including any local recordings and generated voiceovers;
only share the image if those assets are suitable for sharing. Local credential
files (`*.local.json` and `.env*`) are excluded. Missing recordings or voiceovers
behave as they do when running locally.

This container previews and renders existing assets. Recording the separate Laravel
app and generating voiceovers still use the host setup described below.

The Laravel application is a read-only source. Keep capture.local.json and demo.local.json private. The sections about shots below, and the files in `docs/`, belong to the earlier screenshot video, which is no longer one of the compositions.

## Editing shots and sound

- `src/config/shots.json`: captions, step labels and zoom focus. `focus.x` and `focus.y` (0 to 1) set the zoom anchor; `focus.zoom` is the final scale. The values are untuned starting points: check every shot against its real capture.
- `src/config/timeline.json`: scene timing. The intro, administration and closing cues have fixed offsets in the scene files and `scripts/generate-sfx.mjs`; change both together.
- Run `npm run sfx` after changing shots or timing.
- Captures are taken at 2x (3840 x 2160). Older 1x captures still validate, with a warning.

## Video style: the three simple demos

`LiveDemoPilot`, `FullFlowDemo` and `AppointmentDemo` share a brand opening, step titles that shrink into a header above a flat recording screen, and a closing group of real frames. These are adapted from three shot recipes in [video-shotcraft](https://github.com/Vincentwei1021/video-shotcraft) (Apache-2.0): `brand-ink-open`, `title-demote-to-label` and `outro-group-photo-launch`. Opening and closing lines are in `src/Composition.tsx`, header names are in `src/components/flow/recording.ts`, and the bundled font is listed in `public/assets/fonts/LICENSES.txt`.

## PromoDemo (product-promo style)

`PromoDemo` is made from the same real recordings as the other three videos:

1. **Opening:** a question types itself over floating paperwork illustrations, then "Meet", then the DTC logo and a glowing pill. Then one pill for each feature.
2. **One chapter for each flow** (enrollment, documents, appointments): a title, a close-up of the main button being clicked, a few seconds of each highlight on a 3D screen with a click close-up, then a ring and check that name the result.
3. **Ending:** the features are ticked off, then the closing words and the DTC name.

The words and highlights of each chapter are in `CHAPTERS` in `src/PromoDemo.tsx`. A highlight names a recorded step and the moment of it to show. A flow that has not been recorded is left out, and so is a missing step. Check that the console shows no "leaves out" warning if you expect all three. The paperwork and the large buttons are drawn for the video and are not app screens. Highlights play a little faster than real time. The recorders stop with an error unless the app shows each result.

**Click highlights:** on the key click of a highlight, the clip stops, the camera pushes in, the page blurs, the button lifts with a gold glow and a drawn hand presses it. Other clicks and the field being typed in get a gold outline. The recorders save each button's size for this. A recording made before they did shows a round spotlight instead, so record that flow again to outline the exact button. Watch each close-up: if one shows the wrong page, the clip's timing is off, so record that flow again.

**Sound:** original music at 100 beats a minute and original effects, made by `scripts/generate-promo-audio.py` (needs Python with numpy; the finished files are included). Each part of the video lasts a whole number of beats (`src/components/promo/beat.ts`), so cuts land on the beat. The music level is `MUSIC` in `src/PromoDemo.tsx` and the effects level is `LEVEL` in `src/components/promo/Cue.tsx`.

Render it with `npm run render`.

## PromoDemoV2 (bright look)

`PromoDemoV2` tells the same story as `PromoDemo` with another look and sound. It reads the same chapters, highlights and timing from `src/PromoDemo.tsx`, so a change to those shows in both. Its own look is in `src/PromoDemoV2.tsx` and `src/components/promo2/`.

1. **Opening:** the question and "Meet" on a blue and white sky, then the DTC logo, the headline and your first recorded screen rising from below.
2. **Chapters:** a hand clicks the chapter in a stack of menu pills, then its main button. Each highlight plays in a floating window that the camera dives into, with the clicked button lifted in a blue glow. The chapter ends with its highlights stacked as cards.
3. **Ending:** the checklist, the closing words and the DTC name.

Its original, calmer music and effects are made by `scripts/generate-promo-v2-audio.py`. The music level is `MUSIC` in `src/PromoDemoV2.tsx` and the effects level is `LEVEL` in `src/components/promo2/ui.tsx`. It plays a voiceover if you have made one (below).

### Voiceover (ElevenLabs)

Uses the official [elevenlabs-python](https://github.com/elevenlabs/elevenlabs-python) library (MIT). It needs Python, an ElevenLabs account and an API key. It uses your account's credits.

```powershell
py -m pip install elevenlabs
$secure = Read-Host "ElevenLabs API key" -AsSecureString
$env:ELEVENLABS_API_KEY = [System.Net.NetworkCredential]::new("", $secure).Password
py scripts\generate-voiceover.py
```

Typing the key at the prompt keeps it out of your command history. It lasts only in that window. Never put it in a file in this folder, a chat or Git.

The words, `voiceId` and `model` are in `src/config/voiceover.json`. Run the script again after a change; only changed lines are made again. The clips go to `public/assets/voiceover/` (ignored by Git). The music drops while someone speaks. A line too long for its part is sped up by at most 15%; if it would still be cut off, the console names it. Keep the lines true to what the video shows.

ElevenLabs' free plan does not allow commercial use, and shared free-plan audio needs credit to ElevenLabs. Check their current terms before you publish.

#### Using MP3s you download yourself (no API key)

Use this for a voice the free API refuses but the ElevenLabs website lets you generate.

1. Run `py scripts\import-voiceover.py`. It creates `voice-input\` (ignored by Git) and lists each file name with its words.
2. On the website, generate one line at a time, download it, and save it in `voice-input\` under that name.
3. Run the command again. It copies the clips into place and names any still missing.

Running `generate-voiceover.py` afterwards replaces this setup.

Render it with `npm run render -- PromoDemoV2`.

## Defense highlights (DefenseHighlights)

A highlights video of the manuscript's Chapters 1 to 3, with a voiceover. It needs no recordings. Each of its 12 scenes lasts as long as its line (never under 11 seconds), so it runs over two minutes.

```powershell
$env:ELEVENLABS_API_KEY = "$(Get-Clipboard)".Trim()
py scripts\generate-voiceover.py defense
npm run dev
npm run render -- DefenseHighlights
```

The words and the voice are in `src/config/defense-voiceover.json`; the scenes are in `src/DefenseHighlights.tsx`. The clips go to `public/assets/defense-voiceover/` (ignored by Git). Every fact comes from the manuscript; check them against the final version before the defense.

### DefenseHighlightsV2

The same highlights and voiceover in a dark, glowing style: glass cards that light up as they arrive, text that sharpens out of a blur, a sweep of light with each headline, and a slow camera push. It uses the same voice clips (`py scripts\generate-voiceover.py defense`). Render it with `npm run render -- DefenseHighlightsV2`.

## Document request flow (LiveDemoPilot, real recording)

Records an alumni request → Registrar assessment and preparation → Cashier walk-in payment → ready and release → the alumni's released status.

It creates records, so it uses the **same separate demo database** as the full enrollment flow below. The request is paid at the Cashier, so no GCash QR, reference or proof file is needed.

1. Run the demo database setup (step 1 below). Run it again if your `demo.local.json` has no `alumni` account. It keeps your local address and port, and gives the demo accounts new passwords.
2. Start the demo app (step 2 below) on the address in `demo.local.json`.
3. Record, then preview:

   ```powershell
   npm run record
   npm run dev
   ```

   Open the `LiveDemoPilot` composition. Render it with `npx remotion render LiveDemoPilot out/dtc-ems-document-flow.mp4`.

The recorder signs in the three demo accounts before it allows any change. Clips are saved in `public/assets/recordings/document-flow/` (ignored by Git). If a step fails, the terminal names it and saves `error-<step>.png` there. Watch the video before sharing it.

## Appointments (AppointmentDemo, real recording)

Records the Registrar consultation flow: an alumni books → the Registrar confirms → the alumni sees it confirmed → the Registrar checks them in, saves a staff-only note (in the **Details** window) and completes the visit → the alumni sees it completed.

Your app needs the consultation appointments feature (the **Book Appointment** page at `/portal/advising`). It uses the **same separate demo database** as the full enrollment flow below.

1. Run the demo database setup (step 1 below) **on the day you record**. It prints the appointment time it opened for today, because check-in works only on the appointment date. Record before that time. The video shows this time, so run the setup during office hours if you want it to look natural.
2. Start the demo app (step 2 below) on the address in `demo.local.json`.
3. Record, then preview:

   ```powershell
   npm run record:appointments
   npm run dev
   ```

   Open the `AppointmentDemo` composition. Render it with `npx remotion render AppointmentDemo out/dtc-ems-appointments.mp4`.

Clips are saved in `public/assets/recordings/appointment-flow/` (ignored by Git). If a step fails, the terminal names it and saves `error-<step>.png` there. Watch the video before sharing it.

## Full enrollment flow (real recording)

Records application → Registrar approval → account setup → enrollment → section assignment → Cashier payment → final approval → Certificate of Registration.

This flow creates and approves records, so it runs on a **separate demo database**, never your main one. Start MySQL first. In PowerShell, from this folder:

1. Create the demo database (once, or again to reset the demo passwords):

   ```powershell
   C:\php84\php.exe scripts\demo-db-setup.php C:\Users\JEREMY\centralized_enrollment_for_DTC
   ```

   It adds `.env.demo` to the app, creates `<your database>_demo`, and writes `demo.local.json`. Both files hold secrets: do not commit or share them. Use the PHP version your app requires.

2. In a second PowerShell window, serve the demo copy and leave it running:

   ```powershell
   cd C:\Users\JEREMY\centralized_enrollment_for_DTC
   $env:APP_ENV="demo"
   C:\php84\php.exe artisan serve --port=8000 --no-reload
   ```

   Use a window used only for the demo, because `APP_ENV` stays set until you close it. Stop your normal app first (Ctrl+C in its window), because the demo uses the same port.

3. Record, then preview:

   ```powershell
   npm run record:flow
   npm run dev
   ```

   Open the `FullFlowDemo` composition. Render it with `npx remotion render FullFlowDemo out/dtc-ems-full-flow.mp4`.

Before sharing, watch the video. Everything in it should be fictional.

The recorder signs in the generated demo staff accounts first. They exist only in the demo database, so if port 8000 is serving anything else it stops before creating records. The setup assigns plain class sections, so the video shows the Registrar assigning them; if your app publishes a timetable group instead, that step is skipped by the app and the recorder needs adjusting.

If a step fails, the terminal names it and saves `public/assets/recordings/flow/error-<step>.png`.

## When a recording step fails

All three recorders print what the app answered to the last form, the current page and title, and the newest error the demo app logged during that step. Passwords you typed are not printed. Check the error line and the screenshot for private details before you share them. Run the demo database setup again before you record again.

## Section assignment while the timetable is a draft

`SectionAssignmentDemo` is a 72-second walkthrough of enrollment, preparing and publishing a normal timetable, manually assigning an already-waiting student, payment, approval, and the COR. Open it in Remotion Studio with `npm run dev`. Its text and scene timing are in `src/SectionAssignmentDemo.tsx`. It reuses the real enrollment, assignment, payment and certificate recordings from `FullFlowDemo`; the timetable steps remain illustrated because timetable footage has not been recorded. The existing assignment recording uses plain sections, not offerings from a published timetable.

## Narration for the four demos

The conversational script for `FullFlowDemo`, `LiveDemoPilot`, `AppointmentDemo` and `SectionAssignmentDemo` is in `src/config/demos-voiceover.json`, using the existing ElevenLabs voice and model. Generate the clips in a PowerShell window with the ElevenLabs Python package installed:

```powershell
$secure = Read-Host "ElevenLabs API key" -AsSecureString
$env:ELEVENLABS_API_KEY = [System.Net.NetworkCredential]::new("", $secure).Password
py scripts\generate-voiceover.py demos
npm run dev
```

The clips and manifest are private and ignored by Git. Existing matching clips are reused; generating new ones uses ElevenLabs credits. Without the clips, the demos play without narration. Check the console for lines that exceed their scene, and listen through before sharing. Render the section walkthrough with `npm run render -- SectionAssignmentDemo`.

To refresh the real screens for `SectionAssignmentDemo`, follow the demo database setup and app startup in **Full enrollment flow**, then run:

```powershell
npm run record:sections
npm run dev
```

This records a separate fictional enrollment flow in `public/assets/recordings/section-flow/` and does not overwrite `FullFlowDemo` footage. It currently records the same plain-section workflow as `record:flow`; timetable creation and publication are not recorded and remain illustrated. Run the setup again before recording.

## EnrollmentStepsDemo

`EnrollmentStepsDemo` (royal blue and gold, flat-illustrated like an animated explainer: a student walks to each window, with props, a campus path map before each track, a camera push and wipes between steps) is a 60 fps illustrated walkthrough (timed in 30 fps units through `src/lib/timescale.tsx`, so every duration is unchanged and the motion is twice as smooth) of the enrollment steps posted at the school: six for new students and nine for old students, with the windows where each happens. It uses no recordings or real data. The steps are in `src/EnrollmentStepsDemo.tsx` and its narration is the `steps.*` lines in `src/config/demos-voiceover.json`. Make the voice with `py scripts\generate-voiceover.py demos`, preview with `npm run dev`, and render with `npm run render -- EnrollmentStepsDemo`.

## EnrollmentStepsV2

`EnrollmentStepsV2` is a second take on the same enrollment steps and narration, in 3:4 portrait (1080x1440, 60 fps) with an orange, light orange and light red palette. Each step is a station on a transit route: new students ride an orange line, old students a red line, with the same boy and girl in uniform. It reuses the steps and characters from `EnrollmentStepsDemo` but has its own transit-guide narration (`src/config/enrollment-v2-voiceover.json`), ripple transitions that open from the route dots, its own music (`scripts/generate-enrollment-v2-music.py`) and sound effects (`scripts/generate-enrollment-v2-sfx.py`: coin, success chime, stamp, pings, whoosh, beeps, footsteps, pencil scratch, pops, confetti). Make the voice with `py scripts\generate-voiceover.py enrollment-v2`. The scenes are in `src/EnrollmentStepsV2.tsx`. Render it with `npm run render -- EnrollmentStepsV2`.

The `directions["steps."]` audio tags in that config request a light Filipino English accent, an upbeat, focused student voice, and a relaxed conversational pace. They apply only to the enrollment narration. Changing or removing the direction regenerates those clips; other matching demo clips are reused. Listen to the regenerated audio to check the accent and delivery, since tag adherence varies by voice. Run `py scripts/check-voiceover.py` for the offline generator checks.

## CcsLogoReveal

9:16 (1080×1920, 30 fps, 20 s) animation of the CCS logo: blueprint trace, 3D gold build, glow, then a "Maligayang Pasko" Christmas scene. Assets in `public/assets/ccs/`; music from `py scripts/generate-ccs-logo-audio.py`. For a script-style title, drop a font at `public/assets/fonts/script.ttf` (e.g. Great Vibes); otherwise Lora Italic is used. Render: `node scripts/render.mjs CcsLogoReveal`.
