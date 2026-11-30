// Shared by the recorders: the demo config, the write guard, staff sign-in and
// one video clip per step with its timing.
//
// Recording WRITES records, so it only runs against the demo database prepared
// by scripts/demo-db-setup.php.
import { chromium } from "playwright";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createActor, overlay, size } from "./stage.mjs";
import { createDiagnostics } from "./diagnose.mjs";
import { findFlashEnd, flash } from "./sync.mjs";

// Reads demo.local.json and checks that it points at the local demo accounts.
export const loadDemoConfig = async (roles) => {
  const config = JSON.parse(
    await readFile("demo.local.json", "utf8").catch(() => {
      throw new Error(
        "demo.local.json is missing. Run scripts/demo-db-setup.php first.",
      );
    }),
  );
  const base = new URL(config.baseUrl);
  if (!["127.0.0.1", "localhost", "[::1]"].includes(base.hostname))
    throw new Error("Recording is restricted to the local application.");
  for (const role of roles) {
    const account = config[role];
    if (
      config.syntheticDataOnly !== true ||
      !account?.email?.endsWith("@example.test") ||
      !account.password
    )
      throw new Error(
        `demo.local.json has no generated @example.test ${role} account. Run scripts/demo-db-setup.php again.`,
      );
  }
  return { config, base };
};

// writes: the only paths that may change data, besides the normal sign-in.
export const createRecorder = async ({ config, base, out, writes }) => {
  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });

  const diagnostics = await createDiagnostics(config.mailLog);

  // Stays off until every demo account has signed in.
  let writesEnabled = false;
  const browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL ?? "msedge",
  });

  const newContext = async () => {
    const context = await browser.newContext({
      viewport: size,
      locale: "en-US",
      timezoneId: "Asia/Manila",
      recordVideo: { dir: `${out}/raw`, size },
    });
    await context.route("**/*", (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (["GET", "HEAD"].includes(request.method())) return route.continue();
      const allowed =
        url.origin === base.origin &&
        (url.pathname === "/login" ||
          (writesEnabled && writes.some((path) => path.test(url.pathname))));
      if (!allowed) diagnostics.blocked(url.pathname);
      return allowed ? route.continue() : route.abort();
    });
    diagnostics.watch(context);
    await context.addInitScript(overlay);
    return context;
  };

  const href = (path) => new URL(path, base).href;
  const pathOf = (page) => new URL(page.url()).pathname;
  const expectPath = (page, pattern) => {
    if (!pattern.test(pathOf(page)))
      throw new Error(
        `Expected a page matching ${pattern}, got ${pathOf(page).replace(/(set-password\/).+/, "$1…")}`,
      );
  };

  // Off camera: sign a demo account in. These accounts exist ONLY in the demo
  // database, so a failed sign-in means this is not the demo app.
  const signIn = async (role, landing) => {
    const context = await newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    await page.goto(href("/login"), { waitUntil: "domcontentloaded" });
    await page.locator("#modal_email").fill(config[role].email);
    await page
      .locator('#dtcSignInForm [name="password"]')
      .fill(config[role].password);
    await Promise.all([
      page.waitForNavigation({ waitUntil: "domcontentloaded" }),
      page.locator('#dtcSignInForm button[type="submit"]').click(),
    ]);
    if (!landing.test(pathOf(page))) {
      const said = await page
        .locator(".dtc-modal-error:visible, .alert-danger:visible")
        .allInnerTexts()
        .catch(() => []);
      throw new Error(
        [
          `The demo ${role} could not sign in at ${base.origin}.`,
          `Page reached: ${pathOf(page)} ("${await page.title()}")`,
          said.length ? `Page says: ${said.join(" | ").trim()}` : "",
          'Stop your normal app, then start the DEMO app on this port with $env:APP_ENV="demo". Nothing was changed.',
        ]
          .filter(Boolean)
          .join("\n"),
      );
    }
    await page.close();
    await page.video().delete();
    return context;
  };

  const scenes = [];
  // The last measured gap between the recorder clock and the video.
  let lastOffset = 0;
  const record = async (context, id, title, role, path, play) => {
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    const actor = createActor(page);
    await diagnostics.startStep();
    try {
      if (path) await page.goto(href(path), { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      await actor.wait(500);
      await page.mouse.move(1300, 760);
      const marker = await flash(actor);
      let trim = actor.now();
      await actor.wait(1200);
      const start = await play(actor, page);
      // A clip may ask to begin later, once its first page has loaded.
      if (start) trim = start;
      await actor.wait(1200);
      const end = actor.now();
      const video = page.video();
      await page.close();
      const file = `${String(scenes.length + 1).padStart(2, "0")}-${id}.webm`;
      await video.saveAs(`${out}/${file}`);
      await video.delete();
      const found = await findFlashEnd(browser, `${out}/${file}`, marker + 30);
      // A missed flash only affects timing, and the step has already changed
      // the demo records, so keep going instead of throwing the run away.
      if (found === null)
        console.warn(
          `! ${title}: timing flash not found. Check that sounds and zooms line up in this clip.`,
        );
      // Convert every recorder time into a time inside the video file.
      const offset = found === null ? lastOffset : marker - found;
      lastOffset = offset;
      scenes.push({
        id,
        title,
        role,
        file,
        trim: trim - offset,
        end: end - offset,
        events: actor.events.map((event) => ({
          ...event,
          time: event.time - offset,
        })),
      });
      console.log(`✓ ${title} (${(end - trim).toFixed(1)}s)`);
    } catch (error) {
      await page.screenshot({ path: `${out}/error-${id}.png` }).catch(() => {});
      const messages = await page
        .locator(
          ".alert-danger:visible, .dr-alert--error:visible, .wiz-err-msg:visible, .dtc-modal-error:visible, .invalid-feedback:visible",
        )
        .allInnerTexts()
        .catch(() => []);
      console.error(
        `✗ Step "${title}" failed. Screenshot: ${out}/error-${id}.png`,
      );
      if (messages.length)
        console.error(`  Page says: ${messages.join(" | ")}`);
      for (const line of await diagnostics.report(page))
        console.error(`  ${line}`);
      throw error;
    }
  };

  const save = async () => {
    await writeFile(
      `${out}/flow.json`,
      JSON.stringify({ ...size, scenes }, null, 2) + "\n",
    );
    await rm(`${out}/raw`, { recursive: true, force: true });
    const total = scenes.reduce(
      (sum, scene) => sum + scene.end - scene.trim,
      0,
    );
    console.log(
      `Recorded ${scenes.length} steps, ${total.toFixed(0)}s. Watch the clips before sharing the video.`,
    );
  };

  return {
    href,
    expectPath,
    newContext,
    signIn,
    enableWrites: () => {
      writesEnabled = true;
    },
    record,
    save,
    close: () => browser.close(),
  };
};
