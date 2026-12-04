import { readFileSync } from "node:fs";
import { Script } from "node:vm";

import { describe, expect, it } from "vitest";

const manifestUrl = new URL("../../public/manifest.webmanifest", import.meta.url);
const workerUrl = new URL("../../public/sw.js", import.meta.url);
const offlineUrl = new URL("../../public/offline.html", import.meta.url);
const registrationUrl = new URL(
  "../../src/app/components/service-worker-registration.tsx",
  import.meta.url,
);

describe("PWA static shell", () => {
  it("provides a working-name manifest with standard install icon sizes", () => {
    const manifest = JSON.parse(readFileSync(manifestUrl, "utf8"));

    expect(manifest.name).toBe("Leadloop (working name)");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");
    expect(manifest.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: "192x192", type: "image/png" }),
        expect.objectContaining({ sizes: "512x512", type: "image/png" }),
      ]),
    );
  });

  it("ships valid PNG icon dimensions", () => {
    for (const [name, expected] of [
      ["icon-192.png", 192],
      ["icon-512.png", 512],
    ] as const) {
      const bytes = readFileSync(new URL("../../public/icons/" + name, import.meta.url));
      expect(bytes.subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      expect(bytes.readUInt32BE(16)).toBe(expected);
      expect(bytes.readUInt32BE(20)).toBe(expected);
    }
  });

  it("parses the service worker and limits caching to the static allowlist", () => {
    const worker = readFileSync(workerUrl, "utf8");

    expect(() => new Script(worker)).not.toThrow();
    expect(worker).toContain('request.method !== "GET"');
    expect(worker).toContain('url.pathname.startsWith("/_next/static/")');
    expect(worker).toContain('url.pathname.startsWith("/icons/")');
    expect(worker).toContain('url.pathname === "/manifest.webmanifest"');
    expect(worker).toContain('if (request.mode === "navigate")');
    expect(worker).toContain("authenticated HTML and CRM data are never cached");
    expect(worker).not.toContain('url.pathname.startsWith("/api/")');
  });

  it("registers the service worker only in production", () => {
    const registration = readFileSync(registrationUrl, "utf8");
    expect(registration).toContain('process.env.NODE_ENV !== "production"');
    expect(registration).toContain('navigator.serviceWorker.register("/sw.js"');
  });

  it("uses a generic offline message without CRM data", () => {
    const offline = readFileSync(offlineUrl, "utf8");
    expect(offline).toContain("You're offline");
    expect(offline.replace(/\s+/g, " ")).toContain(
      "private information is not stored for offline use",
    );
    expect(offline).not.toContain("leadId");
    expect(offline).not.toContain("phone");
  });
});
