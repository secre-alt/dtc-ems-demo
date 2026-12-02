// Records the REAL end-to-end flow against a separate demo copy of the app:
// application, Registrar approval, account setup, enrollment, section
// assignment, Cashier payment, final approval and the COR.
//
// This one WRITES records, so it only runs against the demo database prepared
// by scripts/demo-db-setup.php.
import { readFile, stat } from "node:fs/promises";
import { createRecorder, loadDemoConfig } from "./lib/recorder.mjs";

const { config, base } = await loadDemoConfig(["registrar", "cashier"]);

const stamp = Date.now().toString(36);
const applicant = {
  first: "Maria",
  middle: "Demo",
  last: "Santos",
  email: `demo.applicant.${stamp}@example.test`,
  password: config.applicantPassword,
};

const logStart = await stat(config.mailLog).then(
  (s) => s.size,
  () => 0,
);

// Reads the activation link from the demo app's mail log (mail is not sent).
const activationLink = async () => {
  for (let attempt = 0; attempt < 20; attempt++) {
    const buffer = await readFile(config.mailLog).catch(() => Buffer.alloc(0));
    const text = buffer
      .subarray(buffer.length >= logStart ? logStart : 0)
      .toString("utf8")
      .replace(/=\r?\n/g, "")
      .replace(/=3D/g, "=")
      .replace(/&amp;/g, "&");
    const links =
      text.match(
        /https?:\/\/[^\s"'<>()[\]]+\/set-password\/[^\s"'<>()[\]]+/g,
      ) ?? [];
    for (const link of links.reverse()) {
      const url = new URL(link);
      if (url.searchParams.get("email") === applicant.email)
        return new URL(url.pathname + url.search, base).href;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(
    "No activation link in the mail log. Check MAIL_MAILER=log in .env.demo.",
  );
};

// Every write is blocked unless this flow needs it.
const flowWrites = [
  /^\/apply$/,
  /^\/set-password$/,
  /^\/registrar\/applications\/\d+\/(start-review|approve)$/,
  /^\/registrar\/enrollments\/\d+\/approve$/,
  /^\/portal\/enrollment$/,
  /^\/cashier\/payments\/\d+$/,
  /^\/notifications\/student-welcome$/,
];

const recorder = await createRecorder({
  config,
  base,
  out: process.argv.includes("--section-demo")
    ? "public/assets/recordings/section-flow"
    : "public/assets/recordings/flow",
  writes: flowWrites,
});
const { href, expectPath, record } = recorder;

// Signs in on the current page, which shows the sign-in dialog.
const fillLogin = async (actor, account) => {
  await actor.type("#modal_email", account.email);
  await actor.type('#dtcSignInForm [name="password"]', account.password);
  await actor.submit('#dtcSignInForm button[type="submit"]');
};

const confirmDialog = (actor) => actor.submit("#dtcConfirmOk");
const search = (path) =>
  `${path}?search=${encodeURIComponent(applicant.email)}`;

try {
  const registrar = await recorder.signIn(
    "registrar",
    /^\/registrar\/dashboard$/,
  );
  const cashier = await recorder.signIn("cashier", /^\/cashier\/dashboard$/);
  recorder.enableWrites();
  const visitor = await recorder.newContext();

  await record(
    visitor,
    "admission",
    "Online admission application",
    "Applicant",
    "/apply",
    async (actor, page) => {
      let step = 1;
      const next = async () => {
        await actor.click("#wizNext", 500);
        // The wizard stays put when a field is invalid.
        await page.locator(`#step-${++step}.active`).waitFor({ timeout: 8000 });
        await actor.wide(700);
      };
      await actor.choose("#academic_status", "new_student");
      await actor.choose("#program_id", { label: config.program });
      await next();
      await actor.type("#first_name", applicant.first);
      await actor.type("#last_name", applicant.last);
      await actor.type("#middle_name", applicant.middle);
      await actor.choose("#gender", "female");
      await actor.setValue("#birthdate", "2007-03-15");
      await next();
      await actor.type("#email", applicant.email);
      await actor.type("#city_text", "Danao");
      await actor.type("#current_address", "Demo Street, Purok 1");
      await next();
      await actor.choose("#education_level", "Senior High School");
      await actor.choose("#education_status", "Graduated");
      await actor.type("#most_recent_school", "Demo Senior High School");
      await actor.choose("#shs_strand", "STEM");
      await next();
      await next(); // Family details are optional.
      await next(); // Document uploads are optional.
      await actor.wait(1500); // Review summary.
      await actor.click("#wizSubmit", 900);
      await confirmDialog(actor);
      expectPath(page, /^\/apply\/success$/);
      applicant.reference = (
        await page.locator(".application-reference-value").innerText()
      ).trim();
      await actor.wait(1500);
    },
  );

  await record(
    registrar,
    "application-review",
    "The Registrar approves the application",
    "Registrar",
    `/registrar/applications?search=${applicant.reference}`,
    async (actor, page) => {
      await actor.submit(
        'a.btn-primary[href*="/registrar/applications/"]:visible',
        2000,
      );
      await actor.click('[data-dtc-confirm-form^="#start-review-"]:visible');
      await confirmDialog(actor);
      await actor.click(
        '[data-dtc-confirm-form^="#approve-application-"]:visible',
      );
      await confirmDialog(actor);
      expectPath(page, /^\/registrar\/applications$/);
    },
  );

  // The link is a one-time secret: it is opened directly and never printed.
  const link = await activationLink();
  await record(
    visitor,
    "activation",
    "The applicant activates the account",
    "Applicant",
    null,
    async (actor, page) => {
      await page.goto(link, { waitUntil: "load" });
      const loaded = actor.now();
      await actor.wide(1200);
      await actor.type("#password", applicant.password);
      await actor.type("#password_confirmation", applicant.password);
      await actor.submit('form[action$="/set-password"] button[type="submit"]');
      expectPath(page, /^\/login$/);
      await fillLogin(actor, applicant);
      expectPath(page, /^\/portal\/dashboard$/);
      return loaded;
    },
  );

  await record(
    visitor,
    "enrollment",
    "The applicant submits an enrollment",
    "Applicant",
    "/portal/enrollment/create",
    async (actor, page) => {
      await page.locator('input[name="subject_ids[]"]').first().waitFor();
      await actor.wait(2000);
      await actor.submit(
        '.dtc-enrollment-create-actions button[type="submit"]',
        2800,
      );
      expectPath(page, /^\/portal\/enrollment$/);
    },
  );

  await record(
    registrar,
    "sections",
    "The Registrar assigns class sections",
    "Registrar",
    search("/registrar/enrollments"),
    async (actor, page) => {
      await actor.click(".dtc-review-btn:visible", 1200);
      const selects = page.locator(
        '#enrollmentReviewModal select[name^="section_choices"]',
      );
      await selects.first().waitFor();
      const ids = await selects.evaluateAll((nodes) => nodes.map((n) => n.id));
      for (const id of ids) await actor.choose(`#${id}`, { index: 1 });
      await actor.submit(
        'button[name="record_sections"].dtc-btn-primary:visible',
        2400,
      );
      expectPath(page, /^\/registrar\/enrollments\/\d+$/);
    },
  );

  await record(
    cashier,
    "payment",
    "The Cashier records the payment",
    "Cashier",
    search("/cashier/payments"),
    async (actor, page) => {
      await actor.click(".dtc-payment-btn:visible", 1800);
      await actor.click('[data-dtc-confirm-form^="#walkinForm-"]:visible');
      await confirmDialog(actor);
      await page.goto(href(search("/cashier/payments")), { waitUntil: "load" });
      await actor.wide(900);
      await actor.click(".dtc-receipt-btn:not([hidden]):visible", 1200);
      await actor.wide(3000);
    },
  );

  await record(
    registrar,
    "approval",
    "The Registrar approves the enrollment",
    "Registrar",
    search("/registrar/enrollments"),
    async (actor, page) => {
      await actor.click(".dtc-review-btn:visible", 1800);
      await actor.click(
        '[data-dtc-confirm-form^="#approve-enrollment-"]:visible',
      );
      await confirmDialog(actor);
      expectPath(page, /^\/registrar\/enrollments$/);
      // A refused approval returns to the searched list. Success drops the search.
      if (new URL(page.url()).searchParams.has("search"))
        throw new Error("The app did not approve the enrollment.");
    },
  );

  await record(
    visitor,
    "certificate",
    "The student gets a Certificate of Registration",
    "Student",
    "/portal/dashboard",
    async (actor, page) => {
      const welcome = page.locator("#studentWelcomeOpen");
      if (
        await welcome.waitFor({ state: "visible", timeout: 20000 }).then(
          () => true,
          () => false,
        )
      ) {
        await actor.wait(2200);
        await actor.click("#studentWelcomeOpen", 1800);
      }
      await page.goto(href("/portal/cor"), { waitUntil: "load" });
      expectPath(page, /^\/portal\/cor$/);
      await actor.wide(2500);
      await page.evaluate(() =>
        window.scrollTo({
          top: document.body.scrollHeight,
          behavior: "smooth",
        }),
      );
      await actor.wait(3000);
    },
  );

  await recorder.save();
} finally {
  await recorder.close();
}
