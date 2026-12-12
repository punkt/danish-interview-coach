import { NextResponse } from "next/server";
import { lastFocus, listReports, readReport, readReportMarkdown, reportsEnabled } from "@/lib/reports";
import { handle, jsonError } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/reports                      → the saved reports, newest first
 * GET /api/reports?id=<id>              → one report (feedback + transcript)
 * GET /api/reports?id=<id>&format=md    → the Markdown file, as a download
 * GET /api/reports?focus=1              → what the last report said to work on
 * Reads only the reports/ folder on this computer.
 */
export const GET = handle(async (req: Request) => {
  const url = new URL(req.url);
  if (url.searchParams.has("focus")) return NextResponse.json({ focus: await lastFocus() });
  const id = url.searchParams.get("id");
  if (!id) return NextResponse.json({ enabled: reportsEnabled(), reports: await listReports() });

  if (url.searchParams.get("format") === "md") {
    const md = await readReportMarkdown(id);
    if (md === null) return jsonError("Report not found.", 404);
    return new Response(md, {
      headers: {
        "content-type": "text/markdown; charset=utf-8",
        "content-disposition": `attachment; filename="report.md"; filename*=UTF-8''${encodeURIComponent(`${id}.md`)}`,
      },
    });
  }
  const report = await readReport(id);
  if (!report) return jsonError("Report not found.", 404);
  return NextResponse.json(report);
});
