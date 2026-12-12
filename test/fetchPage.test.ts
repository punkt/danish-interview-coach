import { describe, expect, it } from "vitest";
import { extractJobPosting, htmlToText, isPublicHttpUrl } from "@/lib/fetchPage";

describe("isPublicHttpUrl", () => {
  it.each([
    ["https://www.jobindex.dk/job/123", true],
    ["http://thehub.io/jobs/1", true],
    ["ftp://example.com/file", false],
    ["http://localhost:3000", false],
    ["http://127.0.0.1/", false],
    ["http://10.0.0.5/", false],
    ["http://192.168.1.1/", false],
    ["http://172.20.1.1/", false],
    ["http://[::1]/", false],
    ["not a url", false],
  ])("%s → %s", (url, ok) => expect(isPublicHttpUrl(url)).toBe(ok));
});

describe("htmlToText", () => {
  it("keeps the text and line breaks, drops scripts, styles and navigation", () => {
    const text = htmlToText(
      "<html><head><style>p{}</style></head><body><nav>Menu</nav><h1>Udvikler</h1><p>Vi s&oslash;ger en udvikler.</p><ul><li>Python</li><li>Dansk</li></ul><script>track()</script></body></html>",
    );
    expect(text).toContain("Udvikler");
    expect(text).toContain("Vi søger en udvikler.");
    expect(text).toContain("- Python");
    expect(text).not.toMatch(/Menu|track|p\{\}/);
  });
});

describe("extractJobPosting", () => {
  it("reads a schema.org JobPosting block", () => {
    const html = `<script type="application/ld+json">${JSON.stringify({
      "@context": "https://schema.org",
      "@type": "JobPosting",
      title: "Backend-udvikler",
      hiringOrganization: { "@type": "Organization", name: "Fjord Data", sameAs: "https://fjord.example" },
      description: "<p>Du skal bygge <b>API'er</b> i Python.</p>",
    })}</script>`;
    const text = extractJobPosting(html)!;
    expect(text).toContain("Job title: Backend-udvikler");
    expect(text).toContain("Company: Fjord Data");
    expect(text).toContain("Company website: https://fjord.example");
    expect(text).toContain("Du skal bygge API'er i Python.");
  });

  it("finds it inside an @graph and ignores other JSON-LD", () => {
    const html = `<script type="application/ld+json">{"@type":"WebSite","name":"x"}</script>
      <script type="application/ld+json">{"@graph":[{"@type":"BreadcrumbList"},{"@type":"JobPosting","title":"T","description":"Beskrivelse"}]}</script>`;
    expect(extractJobPosting(html)).toContain("Job title: T");
  });

  it("returns null when there is none", () => {
    expect(extractJobPosting("<p>no structured data</p>")).toBeNull();
  });
});
