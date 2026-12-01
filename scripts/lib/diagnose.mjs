// When a step fails, this says what the app really answered: the last form that
// was sent, the status it got back, the page title and the newest error that
// the demo app logged during that step. Nothing that was typed is printed.
import { open, stat } from "node:fs/promises";

const sizeOf = (file) =>
  stat(file).then(
    (info) => info.size,
    () => 0,
  );

export const createDiagnostics = async (logFile) => {
  let sent = [];
  let logStart = 0;
  const path = (url) =>
    new URL(url).pathname.replace(/(set-password\/).+/, "$1…");

  const newLogError = async () => {
    if (!logFile) return null;
    const end = await sizeOf(logFile);
    // A log that shrank was replaced, so all of it is new.
    const from = Math.max(end < logStart ? 0 : logStart, end - 2_000_000);
    if (end <= from) return null;
    const file = await open(logFile, "r");
    try {
      const buffer = Buffer.alloc(end - from);
      await file.read(buffer, 0, buffer.length, from);
      const line = buffer
        .toString("utf8")
        .split(/\r?\n/)
        .filter((text) =>
          /^\[[^\]]+\] \w+\.(ERROR|CRITICAL|ALERT|EMERGENCY):/.test(text),
        )
        .at(-1);
      if (!line) return null;
      // The stack trace and its values are left out.
      return line
        .split(' {"')[0]
        .replace(/base64:[A-Za-z0-9+/=]+/g, "[hidden]")
        .slice(0, 400);
    } finally {
      await file.close();
    }
  };

  return {
    startStep: async () => {
      sent = [];
      logStart = await sizeOf(logFile ?? "");
    },
    blocked: (url) => sent.push(`${url} was blocked by the recorder`),
    watch: (context) => {
      context.on("response", (response) => {
        const request = response.request();
        if (["GET", "HEAD"].includes(request.method())) {
          // An error page after a form is the other thing worth knowing.
          if (request.isNavigationRequest() && response.status() >= 400)
            sent.push(`Page ${path(response.url())} -> ${response.status()}`);
          return;
        }
        sent.push(
          `${request.method()} ${path(response.url())} -> ${response.status()}`,
        );
      });
    },
    report: async (page) => {
      const lines = [
        sent.length
          ? `What the app answered: ${sent.slice(-3).join(" ; ")}`
          : "What the app answered: no form was sent in this step.",
      ];
      const title = await page.title().catch(() => "");
      lines.push(`Page now: ${path(page.url())} ("${title}")`);
      const logged = await newLogError().catch(() => null);
      if (logged)
        lines.push(
          `Newest app error (check it for private details before sharing): ${logged}`,
        );
      return lines;
    },
  };
};
