import path from "node:path";
import type { Page } from "@playwright/test";

/** The catering page loads Turnstile from Cloudflare; e2e never touches the network. */
export const stubTurnstile = (page: Page) =>
  page.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({ path: path.join(__dirname, "fixtures", "turnstile-stub.js"), contentType: "application/javascript" }),
  );
