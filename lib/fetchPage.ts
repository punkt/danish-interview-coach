/**
 * Read a job ad page: fetch the HTML ourselves and turn it into text.
 * Many job sites (Jobindex, The Hub, company career pages) also embed a schema.org
 * "JobPosting" block, which is the cleanest source when it's there.
 * Returns null when the page can't be read well enough; the candidate then pastes the text.
 */

const MAX_BYTES = 3 * 1024 * 1024;

/** Only public http(s) pages: no localhost or private network addresses. */
export function isPublicHttpUrl(raw: string): boolean {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return false;
  if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.)/.test(host)) return false;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(host)) return false;
  if (host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")) return false;
  return true;
}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  aelig: "æ", AElig: "Æ", oslash: "ø", Oslash: "Ø", aring: "å", Aring: "Å",
};

function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name] ?? m);
}

/** Crude but dependable HTML → text: drop scripts/styles/nav, keep line breaks at block elements. */
export function htmlToText(html: string): string {
  const body = html
    .replace(/<(script|style|noscript|svg|nav|header|footer|form|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/article)[^>]*>/gi, "\n")
    .replace(/<li[^>]*>/gi, "\n- ")
    .replace(/<[^>]+>/g, " ");
  return decodeEntities(body)
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

interface JobPosting {
  "@type"?: string | string[];
  title?: string;
  description?: string;
  hiringOrganization?: { name?: string; sameAs?: string; url?: string } | string;
  jobLocation?: unknown;
  employmentType?: unknown;
  datePosted?: string;
}

/** Find a schema.org JobPosting in <script type="application/ld+json"> blocks, if any. */
export function extractJobPosting(html: string): string | null {
  const blocks = html.match(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi) ?? [];
  for (const block of blocks) {
    const json = block.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "");
    let data: unknown;
    try {
      data = JSON.parse(json);
    } catch {
      continue;
    }
    const items = (Array.isArray(data) ? data : [data, ...(((data as { "@graph"?: unknown[] })?.["@graph"]) ?? [])]) as JobPosting[];
    const job = items.find((i) => {
      const t = i?.["@type"];
      return t === "JobPosting" || (Array.isArray(t) && t.includes("JobPosting"));
    });
    if (!job?.description) continue;
    const org = typeof job.hiringOrganization === "string" ? job.hiringOrganization : job.hiringOrganization?.name;
    const site = typeof job.hiringOrganization === "object" ? job.hiringOrganization?.sameAs ?? job.hiringOrganization?.url : undefined;
    return [
      job.title && `Job title: ${job.title}`,
      org && `Company: ${org}`,
      site && `Company website: ${site}`,
      job.jobLocation ? `Location: ${JSON.stringify(job.jobLocation).replace(/[{}"[\]]/g, " ").replace(/\s+/g, " ")}` : "",
      job.employmentType ? `Employment: ${String(job.employmentType)}` : "",
      job.datePosted && `Posted: ${job.datePosted}`,
      "",
      htmlToText(decodeEntities(job.description)),
    ]
      .filter((x): x is string => typeof x === "string")
      .join("\n")
      .trim();
  }
  return null;
}

export async function fetchJobPage(url: string): Promise<{ title: string; content: string } | null> {
  if (!isPublicHttpUrl(url)) return null;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36",
        accept: "text/html,application/xhtml+xml",
        "accept-language": "da,en;q=0.8",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return null;
  }
  if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return null;
  if (res.url && !isPublicHttpUrl(res.url)) return null; // redirected somewhere private
  const html = (await res.text()).slice(0, MAX_BYTES);

  const title = decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "");
  const posting = extractJobPosting(html);
  if (posting && posting.length >= 300) return { title, content: posting };

  const main = html.match(/<(main|article)[\s\S]*?<\/\1>/i)?.[0] ?? html;
  const text = htmlToText(main);
  // Pages that build themselves with JavaScript, or that block us, come back nearly empty.
  if (text.length < 600) return null;
  return { title, content: text };
}
