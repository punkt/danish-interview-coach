"use client";

import { useEffect, useRef, useState } from "react";
import { simpleMarkdownToHtml } from "@/lib/markdown";

interface Summary {
  id: string;
  meta: { jobTitle: string; companyName: string; session: string; level: string; createdAt: string };
  cefrEstimate: string;
}

const when = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Every saved report, newest first, to reopen, download or print. */
export default function ReportsPage() {
  const [reports, setReports] = useState<Summary[] | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [html, setHtml] = useState<string>("");
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    fetch("/api/reports", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { enabled: boolean; reports: Summary[] }) => {
        setReports(d.reports);
        setEnabled(d.enabled);
        if (d.reports[0]) setOpenId(d.reports[0].id);
      })
      .catch((e: Error) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!openId) return;
    fetch(`/api/reports?id=${encodeURIComponent(openId)}&format=md`, { cache: "no-store" })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error("Couldn't open that report."))))
      .then((md) => setHtml(simpleMarkdownToHtml(md, openId)))
      .catch((e: Error) => setError(e.message));
  }, [openId]);

  return (
    <main className="shell">
      <div className="brand">
        <div className="flag" aria-hidden />
        <h1>Reports</h1>
        <a className="toplink" href="/">
          ← Back to practice
        </a>
      </div>
      <p className="tagline">
        Every feedback report is saved on this computer as soon as it&apos;s written, as a Markdown file in the <code>reports/</code>
        folder of the project. Nothing is uploaded anywhere.
      </p>

      {error && <div className="error">{error}</div>}
      {!enabled && (
        <div className="note small">
          Saving reports is switched off (<code>SAVE_REPORTS=false</code> in <code>.env.local</code>). Older reports are still listed
          here.
        </div>
      )}
      {reports === null && !error && (
        <p className="muted">
          <span className="spinner dark" /> Loading…
        </p>
      )}
      {reports?.length === 0 && (
        <section className="card">
          <p className="muted">No reports yet. They appear here after your first practice.</p>
        </section>
      )}

      {reports && reports.length > 0 && (
        <div className="reports">
          <section className="card reportlist">
            {reports.map((r) => (
              <button key={r.id} className={`reportitem ${r.id === openId ? "on" : ""}`} onClick={() => setOpenId(r.id)}>
                <b dir="auto">{[r.meta.jobTitle, r.meta.companyName].filter(Boolean).join(" · ") || "Practice"}</b>
                <span>
                  {when(r.meta.createdAt)} · {r.cefrEstimate || r.meta.level}
                </span>
                <span className="muted small" dir="auto">
                  {r.meta.session}
                </span>
              </button>
            ))}
          </section>
          {openId && (
            <section className="card reportview">
              <div className="actions" style={{ marginTop: 0 }}>
                <a className="btn ghost small" href={`/api/reports?id=${encodeURIComponent(openId)}&format=md`}>
                  ⬇ Download
                </a>
                <button className="btn ghost small" onClick={() => frame.current?.contentWindow?.print()}>
                  🖨 Print or save as PDF
                </button>
              </div>
              <iframe ref={frame} title="Report" srcDoc={html} className="reportframe" />
            </section>
          )}
        </div>
      )}
    </main>
  );
}
