// Records the REAL Registrar consultation flow for the AppointmentDemo
// composition: the alumni booking, Registrar confirmation, the visit, and the
// alumni's final status.
//
// This one WRITES records, so it only runs against the demo database prepared
// by scripts/demo-db-setup.php.
import { createRecorder, loadDemoConfig } from "./lib/recorder.mjs";

const { config, base } = await loadDemoConfig(["alumni", "registrar"]);

const { date, slotId } = config.appointment ?? {};
const today = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Manila",
}).format(new Date());
if (date !== today)
  throw new Error(
    "demo.local.json has no appointment time for today. Run scripts/demo-db-setup.php again, with your app on the version that has the Book Appointment page.",
  );

const stamp = Date.now().toString(36).toUpperCase();
// Unique for each run, so every search finds only this appointment.
const purpose = `Guidance on my academic records (demo ref ${stamp})`;
const note = "Reviewed the records with the visitor. Demo note.";
const service = "General Registrar Consultation";

// Every write is blocked unless this flow needs it.
const recorder = await createRecorder({
  config,
  base,
  out: "public/assets/recordings/appointment-flow",
  writes: [
    /^\/portal\/advising$/,
    /^\/registrar\/appointments\/\d+\/(confirm|check-in|remarks|complete)$/,
  ],
});
const { href, expectPath, record } = recorder;

const queue = `/registrar/appointments?status=all&search=${stamp}`;
const history = "/portal/advising?section=appointments";
const myRow = `tr:has-text("${stamp}")`;
const myCard = `article.dtc-advising-appointment:has-text("${stamp}")`;

// The app returns to a page with a message when it refuses a change, so each
// step checks for the result it expects.
const confirm = async (page, selector, problem) => {
  await page
    .locator(selector)
    .first()
    .waitFor({ state: "attached", timeout: 10000 })
    .catch(() => {
      throw new Error(problem);
    });
};

// One Registrar button on this appointment's row, then its new status. Some
// buttons first ask in the app's confirmation dialog.
const act = async (actor, page, action, status, problem, asks = false) => {
  const button = `${myRow} form[action$="/${action}"] button[type="submit"]`;
  if (asks) {
    await actor.click(button, 1200);
    await actor.submit("#dtcConfirmOk", 1400);
  } else await actor.submit(button, 1400);
  await page.goto(href(queue), { waitUntil: "load" });
  await confirm(
    page,
    `${myRow} .dtc-status-badge:has-text("${status}")`,
    problem,
  );
  await actor.wide(1000);
  await actor.look(`${myRow} .dtc-status-badge:has-text("${status}")`);
};

const showCard = async (actor, page, status, label) => {
  const badge = `${myCard} .dtc-advising-status--${status}`;
  await confirm(page, badge, `The appointment does not show as ${label}.`);
  await page
    .locator(myCard)
    .first()
    .evaluate((el) =>
      el.scrollIntoView({ block: "center", behavior: "smooth" }),
    );
  await actor.wait(700);
  await actor.look(badge);
};

try {
  const alumni = await recorder.signIn("alumni", /^\/portal\/dashboard$/);
  const registrar = await recorder.signIn(
    "registrar",
    /^\/registrar\/dashboard$/,
  );
  recorder.enableWrites();

  await record(
    alumni,
    "booking",
    "An alumni books a Registrar consultation",
    "Alumni",
    "/portal/advising",
    async (actor, page) => {
      const next = "[data-appointment-next]";
      const time = `input[name="appointment_slot_id"][value="${slotId}"]`;
      await confirm(
        page,
        time,
        "Today's appointment time is no longer open. Run scripts/demo-db-setup.php again.",
      );
      await actor.click(`label.dr-opt:has-text("${service}")`, 900);
      await actor.click(next, 900);
      await actor.click(
        `label.dp-day:has(input[name="appointment_date"][value="${date}"])`,
        900,
      );
      await actor.click(`label.dp-time:has(${time})`, 1100);
      await actor.click(next, 900);
      await actor.type("#advising-purpose", purpose);
      await actor.wait(500);
      await actor.submit("[data-appointment-submit]", 2200);
      // The app opens "My appointments" after a booking.
      expectPath(page, /^\/portal\/advising$/);
      await confirm(
        page,
        ".dr-alert--ok",
        "The app did not save the appointment request.",
      );
      await showCard(actor, page, "pending", "pending");
    },
  );

  await record(
    registrar,
    "confirmation",
    "The Registrar confirms the request",
    "Registrar",
    `/registrar/appointments?search=${stamp}`,
    async (actor, page) => {
      await actor.wait(900);
      await act(
        actor,
        page,
        "confirm",
        "Confirmed",
        "The app did not confirm the appointment. Its time may have passed. Run the demo database setup again.",
        true,
      );
      await actor.wait(900);
    },
  );

  await record(
    alumni,
    "confirmed",
    "The alumni sees the confirmed appointment",
    "Alumni",
    history,
    async (actor, page) => {
      await showCard(actor, page, "confirmed", "confirmed");
    },
  );

  await record(
    registrar,
    "visit",
    "The Registrar checks in the visitor and completes the visit",
    "Registrar",
    queue,
    async (actor, page) => {
      await act(
        actor,
        page,
        "check-in",
        "Checked in",
        "The app did not record the check-in. Check-in works only on the appointment date.",
      );
      // The staff-only note is in the appointment's "Details" window.
      const details = `${myRow} button.rg-booking-details`;
      const open = ".rg-appointment-details-modal.show";
      await actor.click(details, 1200);
      await actor.click(`${open} summary:has-text("staff note")`, 800);
      await actor.type(`${open} textarea[name="staff_remarks"]`, note);
      await actor.submit(
        `${open} form[action$="/remarks"] button[type="submit"]`,
        1400,
      );
      await page.goto(href(queue), { waitUntil: "load" });
      await actor.wide(800);
      await actor.click(details, 1200);
      const saved = `${open} .rg-appointment-details-list div:has-text("${note}")`;
      await confirm(page, saved, "The app did not save the staff-only note.");
      await actor.look(saved);
      await actor.click(`${open} .modal-footer [data-dismiss="modal"]`, 900);
      await actor.wide(900);
      await act(
        actor,
        page,
        "complete",
        "Completed",
        "The app did not complete the appointment.",
      );
      await actor.wait(900);
    },
  );

  await record(
    alumni,
    "completed",
    "The alumni sees the completed appointment",
    "Alumni",
    history,
    async (actor, page) => {
      await showCard(actor, page, "completed", "completed");
      if (await page.locator(`text=${note}`).count())
        throw new Error("The staff-only note is visible to the alumni.");
    },
  );

  await recorder.save();
} finally {
  await recorder.close();
}
