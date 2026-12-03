/**
 * Tony's Flow Circuit claims review (#webmaster, items A1 to D10).
 *
 * Part 1 (always runs): checks the page source, so a held claim or the hidden
 * white paper / donate block can't slip back in unnoticed.
 *
 * Part 2 (only with FLOW_BASE_URL set): checks a running site, live or local:
 *   FLOW_BASE_URL=https://flow.tonygreenberg.com npx vitest run server/claims-review.test.ts
 *   FLOW_BASE_URL=http://localhost:3000          npx vitest run server/claims-review.test.ts
 * Only server-rendered HTML is checked here. Pages that render in the browser
 * (e.g. /consciousness) also need a browser pass at 375px; see docs in the PR.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import path from "path";

const root = path.resolve(import.meta.dirname, "..");
const read = (p: string) => readFileSync(path.join(root, p), "utf8");

// Claims Tony asked to hold until a source is posted (B3 to B7), the old
// Manus testimonials and joke quotes (C8), and the dead buttons (D9).
const HELD = [
  "0.73 over 40", // A1 old wording
  "consistently finished last", // A2 old wording
  "80% of employee turnover", // B4
  "Lockheed", // B5
  "200-500%", // B6 Kotler
  "$40M", // B7 pricing ROI
  "3x more likely to reach Series B", // B7
  "Sarah Jenkins", // C8
  "Marcus Thorne",
  "Elena Rodriguez",
  "Assessment Revolution", // D9 white paper
  "Fuel the Science", // D9 donate
];

describe("claims review: page source", () => {
  const science = read("app/science/ScienceClient.tsx");

  it("A1 uses the Roberts and DelVecchio figures", () => {
    for (const n of [".31", ".54", ".64", ".74", "Roberts"]) expect(science).toContain(n);
  });

  it("A2 says sixth of eight and links to the book at p. 20, not the belbin.com article", () => {
    expect(science).toContain("most often finished sixth of eight");
    expect(science).toContain("archive.org/details/managementteamsw0000belb/page/20");
    expect(science).not.toContain("belbin.com/resources/articles-directory/belbin-apollo-teams");
    // It's a summary, so it must not sit in quote marks attributed to Belbin.
    expect(science).not.toMatch(/"In Belbin's Henley/);
  });

  it("D9 white paper and donate block stays switched off", () => {
    expect(science).toMatch(/const SHOW_PAPER_AND_DONATE = false;/);
  });

  it("D10 /consciousness explains itself instead of a bare lock screen", () => {
    const c = read("app/consciousness/SoulPrintLayerClient.tsx");
    expect(c).not.toContain("No SoulPrint Reading Available");
    expect(c).toContain("The Consciousness Layer");
    expect(c).toContain('router.push("/assessment")');
  });

  it("homepage links Origin to /origin-story", () => {
    const home = read("app/HomeClient.tsx");
    expect(home).not.toMatch(/href="\/origin"/);
  });
});

const BASE = process.env.FLOW_BASE_URL?.replace(/\/$/, "");

describe.skipIf(!BASE)("claims review: running site", () => {
  const get = async (p: string) => {
    const r = await fetch(BASE + p, { redirect: "follow" });
    return { status: r.status, html: await r.text() };
  };

  it("every sitemap page answers 200 and shows none of the held claims or dead links", async () => {
    const { html: xml } = await get("/sitemap.xml");
    const paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    expect(paths.length).toBeGreaterThan(10);
    const problems: string[] = [];
    for (const p of paths) {
      const { status, html } = await get(p);
      if (status !== 200) problems.push(`${p}: ${status}`);
      for (const k of HELD) if (html.includes(k)) problems.push(`${p}: shows "${k}"`);
      if (/href="[^"]*\/donate"/.test(html)) problems.push(`${p}: links to /donate`);
      if (/href="\/origin"/.test(html)) problems.push(`${p}: links to /origin`);
      if (html.includes("manus.space")) problems.push(`${p}: links to manus.space`);
    }
    expect(problems).toEqual([]);
  }, 120_000);

  it("/science and /origin-story render their text on the server", async () => {
    const s = await get("/science");
    expect(s.html).toContain("Innate Energy");
    expect(s.html).toContain("sixth of eight");
    const o = await get("/origin-story");
    expect(o.status).toBe(200);
    expect(o.html.length).toBeGreaterThan(20_000);
  }, 30_000);

  it("/consciousness answers 200", async () => {
    expect((await get("/consciousness")).status).toBe(200);
  }, 30_000);
});
