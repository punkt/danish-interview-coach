import { NextResponse } from "next/server";
import { z } from "zod";
import { chatJSON } from "@/lib/nebius";
import { jobParseSystem } from "@/lib/prompts";
import { fetchJobPage, isPublicHttpUrl } from "@/lib/fetchPage";
import { JobSchema, type ReadWith, type Source } from "@/lib/types";
import { handle, jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const maxDuration = 120;

const Body = z.object({
  jobUrl: z.string().url().optional().or(z.literal("")),
  jobText: z.string().optional(),
  /** Optional: overrides the company name found in the ad. */
  companyName: z.string().max(200).optional(),
});

/**
 * Step 1a: read the job ad and let Nebius understand it (title, company, requirements…).
 * A link is fetched directly (free). Sites that block that (LinkedIn, for example) need the pasted text.
 */
export const POST = handle(async (req: Request) => {
  const parsed = Body.safeParse(await req.json());
  if (!parsed.success) return jsonError("Please provide a valid job ad link or paste the job ad text.");
  const { jobUrl, jobText, companyName } = parsed.data;

  let adText = jobText?.trim() ?? "";
  let readWith: ReadWith = "text";
  let source: Source | null = null;

  if (!adText && jobUrl) {
    if (!isPublicHttpUrl(jobUrl)) return jsonError("That link doesn't look like a public web page.");
    const page = (await fetchJobPage(jobUrl)) ?? null;
    if (page) {
      adText = page.content;
      readWith = "page";
      source = { title: page.title || "Job ad", url: jobUrl };
    }
    if (!adText) {
      return jsonError(
        "Couldn't read that page (some job sites, like LinkedIn, block automated reading). Paste the job ad text instead.",
        422,
      );
    }
  }
  if (adText.length < 200) return jsonError("The job ad text is too short. Paste the full ad.");

  const job = await chatJSON({
    system: jobParseSystem(),
    user: `${jobUrl ? `URL: ${jobUrl}\n\n` : ""}JOB AD:\n${adText.slice(0, 20000)}`,
    schema: JobSchema,
    temperature: 0.1,
  });
  if (companyName?.trim()) job.companyName = companyName.trim();

  return NextResponse.json({ job, readWith, source });
});
