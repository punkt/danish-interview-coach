"use client";

import { useRef, useState } from "react";
import { postJSON } from "@/lib/client";
import {
  FOLLOW_UPS,
  sessionMinutes,
  REPORT_LANGUAGES,
  type FeedbackLanguage,
  type FollowUps,
  type InterviewSettings,
  type Job,
  type Plan,
  type Source,
} from "@/lib/types";
import type { Session } from "@/app/page";


type Phase = "input" | "reading" | "planning";

/**
 * The one setup screen: your CV, the job ad, whether to see the questions first, and how many follow-ups.
 * Then the app reads the ad, and the plan picks your Danish level from the CV and writes the three questions.
 */
export default function SetupStep({ initial, onReady }: { initial: Session | null; onReady: (s: Session) => void }) {
  const s0 = initial?.settings;
  // ---- CV ----
  const [resume, setResume] = useState(initial?.resume ?? "");
  // A CV kept from earlier is shown by name, not as text.
  const [resumeName, setResumeName] = useState<string | null>(initial?.resume?.trim() ? "your CV" : null);
  const [pasteCv, setPasteCv] = useState(false);
  const [uploading, setUploading] = useState(false);
  // ---- job ad ----
  const [pasteAd, setPasteAd] = useState(false);
  const [jobUrl, setJobUrl] = useState("");
  const [jobText, setJobText] = useState("");
  // ---- choices ----
  const [followUps, setFollowUps] = useState<FollowUps>(s0?.followUps ?? 1);
  const [feedbackLanguage, setFeedbackLanguage] = useState<FeedbackLanguage>(s0?.feedbackLanguage ?? "en");
  // ---- flow ----
  const [phase, setPhase] = useState<Phase>("input");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function uploadResume(file: File) {
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/resume", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResume(data.text);
      setResumeName(file.name);
      setPasteCv(false);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  /** Try it: a fictional job ad and a fictional CV. */
  async function loadSample() {
    const [cv, ad] = await Promise.all(
      ["/samples/sample_resume_fictional.md", "/samples/sample_job_ad_fictional.md"].map((u) => fetch(u).then((r) => r.text())),
    );
    setResume(cv);
    setResumeName("the fictional sample CV");
    setPasteCv(false);
    setJobText(ad);
    setPasteAd(true);
  }

  /** Read the ad, then write the plan (the level from the CV, and the three questions). */
  async function start() {
    setError(null);
    setPhase("reading");
    try {
      const { job, source } = await postJSON<{ job: Job; source: Source | null }>(
        "/api/job",
        pasteAd ? { jobText } : { jobUrl },
      );
      setPhase("planning");
      const { plan } = await postJSON<{ plan: Plan }>("/api/plan", { job, resume });
      const settings: InterviewSettings = { level: plan.level, feedbackLanguage, followUps };
      onReady({
        research: { job, company: plan.company, sources: source ? [source] : [], warnings: [] },
        resume,
        settings,
        plan,
      });
    } catch (e) {
      const msg = (e as Error).message;
      setError(msg);
      if (/paste the job ad/i.test(msg)) setPasteAd(true);
      setPhase("input");
    }
  }

  const busy = phase !== "input";
  const hasJob = pasteAd ? jobText.trim().length >= 200 : /^https?:\/\/.+\..+/.test(jobUrl.trim());

  return (
    <section className="card">
      <p className="muted" style={{ marginTop: 0 }}>
        <button className="linkish" onClick={loadSample} disabled={busy}>
          Just trying it? Use a sample job and CV
        </button>
      </p>

      {/* ---- CV ---- */}
      <label htmlFor="cv-upload">Your CV</label>
      <div className="actions" style={{ marginTop: 0, marginBottom: 8 }}>
        <button className="btn ghost small" onClick={() => fileRef.current?.click()} disabled={busy || uploading}>
          {uploading ? <span className="spinner dark" /> : "⇪"} Upload PDF
        </button>
        {resumeName ? (
          <>
            <span className="small">
              ✓ Read {resumeName}{" "}
              <span className="muted">(about {resume.trim().split(/\s+/).filter(Boolean).length} words)</span>
            </span>
            <button
              className="btn ghost small"
              onClick={() => {
                setResume("");
                setResumeName(null);
              }}
              disabled={busy}
            >
              Remove
            </button>
          </>
        ) : (
          !pasteCv && (
            <button className="linkish small" onClick={() => setPasteCv(true)} disabled={busy}>
              or paste it as text
            </button>
          )
        )}
        <input
          id="cv-upload"
          ref={fileRef}
          type="file"
          accept=".pdf,.txt,.md,application/pdf,text/plain"
          hidden
          onChange={(e) => {
            if (e.target.files?.[0]) uploadResume(e.target.files[0]);
            e.target.value = ""; // so the same file can be chosen again after Remove
          }}
        />
      </div>
      {pasteCv && !resumeName && (
        <textarea
          id="cv"
          placeholder="Paste your CV or LinkedIn profile text. Leave out your phone number and address; the interview doesn't need them."
          value={resume}
          onChange={(e) => setResume(e.target.value)}
          disabled={busy}
        />
      )}
      <p className="muted small" style={{ marginTop: 4 }}>
        The questions are about your CV, and your Danish level is read from it (B1 if it doesn&apos;t say).
      </p>

      {/* ---- Job ad ---- */}
      <label htmlFor={pasteAd ? "ad-text" : "ad-link"}>The job ad</label>
      {pasteAd ? (
        <textarea
          id="ad-text"
          placeholder="Paste the whole job ad here (title, company, what you'd do, requirements)…"
          value={jobText}
          onChange={(e) => setJobText(e.target.value)}
          disabled={busy}
        />
      ) : (
        <input
          id="ad-link"
          type="url"
          placeholder="https://… (Jobindex, Jobnet, The Hub, a company's career page)"
          value={jobUrl}
          onChange={(e) => setJobUrl(e.target.value)}
          disabled={busy}
        />
      )}
      <p className="muted small" style={{ marginTop: 4 }}>
        <button className="linkish small" onClick={() => setPasteAd(!pasteAd)} disabled={busy}>
          {pasteAd ? "Use a link instead" : "Paste the text instead"}
        </button>{" "}
        · LinkedIn usually blocks reading its pages, so paste those.
      </p>

      {/* ---- Choices ---- */}
      <div className="row">
        <div>
          <label>Follow-ups after each answer</label>
          <div className="seg" role="radiogroup" aria-label="Follow-up questions after each answer">
            {FOLLOW_UPS.map((n) => (
              <button key={n} role="radio" aria-checked={followUps === n} className={followUps === n ? "on" : ""} onClick={() => setFollowUps(n)} disabled={busy}>
                {n} follow-up{n > 1 ? "s" : ""}
              </button>
            ))}
          </div>
          <p className="muted small" style={{ marginTop: 6 }}>
            They find out your own part: what you did, decided and achieved. About {sessionMinutes({ followUps })} minutes in all.
          </p>
        </div>
        <div>
          <label htmlFor="fl">Explanations in</label>
          <select id="fl" value={feedbackLanguage} onChange={(e) => setFeedbackLanguage(e.target.value as FeedbackLanguage)} disabled={busy}>
            {(Object.keys(REPORT_LANGUAGES) as FeedbackLanguage[]).map((code) => (
              <option key={code} value={code}>
                {REPORT_LANGUAGES[code].label}
              </option>
            ))}
          </select>
          <p className="muted small" style={{ marginTop: 6 }}>
            {feedbackLanguage === "en"
              ? "For the report. Corrections stay in Danish."
              : `Grammar is explained by comparing ${REPORT_LANGUAGES[feedbackLanguage].name} with Danish. Corrections stay in Danish.`}
          </p>
        </div>
      </div>

      <div className="actions">
        <button className="btn red" onClick={start} disabled={busy || !hasJob}>
          {busy && <span className="spinner" />} Prepare my interview →
        </button>
      </div>

      {busy && (
        <div className="progress">
          <div>
            <span className="spinner dark" />{" "}
            {phase === "reading" ? "Reading the job ad…" : "Writing your three questions from the job ad and your CV (about 15 seconds)…"}
          </div>
        </div>
      )}
      {error && <div className="error">{error}</div>}
    </section>
  );
}
