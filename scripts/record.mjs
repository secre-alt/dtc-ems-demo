// Records the REAL document request flow for the LiveDemoPilot composition:
// the alumni request, Registrar assessment and preparation, Cashier payment,
// release, and the alumni's final status.
//
// This one WRITES records, so it only runs against the demo database prepared
// by scripts/demo-db-setup.php.
import { createRecorder, loadDemoConfig } from "./lib/recorder.mjs";

const { config, base } = await loadDemoConfig([
  "alumni",
  "registrar",
  "cashier",
]);

const stamp = Date.now().toString(36).toUpperCase();
// Unique for each run, so every search finds only this request.
const purpose = `Employment requirement (demo ref ${stamp})`;
const receiptNumber = `OR-DEMO-${stamp}`;

// Every write is blocked unless this flow needs it.
const recorder = await createRecorder({
  config,
  base,
  out: "public/assets/recordings/document-flow",
  writes: [
    /^\/portal\/documents$/,
    /^\/registrar\/documents\/\d+\/(assessment|status)$/,
    /^\/registrar\/documents\/walk-in-release$/,
    /^\/cashier\/document-payments\/\d+\/verify-walk-in$/,
  ],
});
const { href, expectPath, record } = recorder;

const mine = `?search=${encodeURIComponent(purpose)}`;
const myCard = `li.dr-req:has-text("${purpose}")`;
let id = "";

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

try {
  const alumni = await recorder.signIn("alumni", /^\/portal\/dashboard$/);
  const registrar = await recorder.signIn(
    "registrar",
    /^\/registrar\/dashboard$/,
  );
  const cashier = await recorder.signIn("cashier", /^\/cashier\/dashboard$/);
  recorder.enableWrites();

  await record(
    alumni,
    "request",
    "An alumni requests a document",
    "Alumni",
    "/portal/documents/create",
    async (actor, page) => {
      const certification = "documents[2]";
      await actor.click('label[for="document-2"]', 900);
      await actor.click('button[aria-label="Add one Certification copy"]', 900);
      await actor.click("[data-request-next]", 700);
      await actor.type("#document-purpose", purpose);
      await actor.click("[data-request-next]", 900);
      await actor.click(
        `label:has(input[name="${certification}[payment_method]"][value="walk_in"])`,
        1400,
      );
      await actor.submit("[data-document-submit]", 2000);
      expectPath(page, /^\/portal\/documents$/);
      await confirm(page, myCard, "The app did not save the document request.");
      const label = await page
        .locator(`${myCard} .dr-req-name small`)
        .first()
        .innerText();
      id = label.replace(/\D/g, "");
      if (!id) throw new Error("Could not read the new request number.");
      await page
        .locator(myCard)
        .first()
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "smooth" }),
        );
      await actor.wait(2500);
    },
  );

  await record(
    registrar,
    "assessment",
    "The Registrar checks requirements and starts preparation",
    "Registrar",
    `/registrar/documents${mine}`,
    async (actor, page) => {
      const modal = `#assessmentModal${id}`;
      const status = `button[data-target="#statusModal${id}"]`;
      await actor.click(`button[data-target="${modal}"]:visible`, 1400);
      await actor.click(
        `${modal} label:has(input[name="assessment_status"][value="complete"])`,
        700,
      );
      await actor.click(`#fee-confirmed-${id}`, 700);
      await actor.submit(`${modal} button[type="submit"]`, 1600);
      await page.goto(href(`/registrar/documents${mine}`), {
        waitUntil: "load",
      });
      await confirm(
        page,
        `${status}:not([disabled])`,
        "The app did not save the assessment.",
      );
      await actor.wide(1000);
      await actor.click(`${status}:visible`, 1400);
      await actor.submit(`#statusModal${id} button[type="submit"]`, 2000);
      await page.goto(href(`/registrar/documents${mine}`), {
        waitUntil: "load",
      });
      await confirm(
        page,
        `${status}:has-text("Mark ready")`,
        "The app did not start preparation.",
      );
      await actor.wide(2200);
    },
  );

  await record(
    cashier,
    "payment",
    "The Cashier records the payment",
    "Cashier",
    `/cashier/document-payments?search=${id}`,
    async (actor, page) => {
      await actor.submit(
        `a[href$="/cashier/document-payments/${id}"]:visible`,
        2200,
      );
      await actor.type("#walkin-receipt", receiptNumber);
      await actor.wait(600);
      await actor.click(".dpr-verification-form .dpr-action-btn", 1400);
      await actor.submit("#dtcConfirmOk", 2800);
      await confirm(
        page,
        "text=No payment action needed",
        "The app did not record the payment.",
      );
    },
  );

  await record(
    registrar,
    "release",
    "The Registrar marks it ready and releases it",
    "Registrar",
    `/registrar/documents${mine}`,
    async (actor, page) => {
      const release = `button[data-release-document="${id}"]`;
      await actor.click(
        `button[data-target="#statusModal${id}"]:visible`,
        1400,
      );
      await actor.submit(`#statusModal${id} button[type="submit"]`, 1600);
      await page.goto(href(`/registrar/documents${mine}`), {
        waitUntil: "load",
      });
      await confirm(
        page,
        release,
        "The request is not ready to release. Check its payment and status.",
      );
      await actor.wide(1000);
      await actor.click(`${release}:visible`, 1400);
      const modal = ".dq-release.show";
      await actor.click(`${modal} input[name="handover_confirmed"]`, 900);
      await actor.submit(`${modal} [data-release-submit]`, 2000);
      await page.goto(href(`/registrar/documents${mine}`), {
        waitUntil: "load",
      });
      if (await page.locator(release).count())
        throw new Error("The app did not record the release.");
      await actor.wide(2200);
    },
  );

  await record(
    alumni,
    "released",
    "The alumni sees the released document",
    "Alumni",
    `/portal/documents${mine}`,
    async (actor, page) => {
      await confirm(
        page,
        `${myCard}:has-text("Physically released")`,
        "The request does not show as released.",
      );
      await actor.wait(1800);
      // The card shows the request details beside a timeline.
      const done = `${myCard} .dr-document-track li.is-done:has-text("Released")`;
      await confirm(page, done, "The timeline does not show the release.");
      await page
        .locator(done)
        .first()
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "smooth" }),
        );
      await actor.wait(900);
      await actor.look(done);
      await actor.wide(1200);
      // The receipt link downloads a file, so it is shown but not clicked.
      await page
        .locator(`${myCard} .dr-pay`)
        .first()
        .evaluate((el) =>
          el.scrollIntoView({ block: "center", behavior: "smooth" }),
        );
      await actor.wait(3200);
    },
  );

  await recorder.save();
} finally {
  await recorder.close();
}
