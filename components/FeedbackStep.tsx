"use client";

import { DANISH, translationOf } from "@/lib/languages";
import { useEffect, useRef, useState } from "react";
import { postJSON } from "@/lib/client";
import { refreshCredits } from "@/components/CreditsPill";
import { IntroStructure } from "@/components/CallPrep";
import type { Feedback, TranscriptTurn } from "@/lib/types";
import type { Session } from "@/app/page";

export default function FeedbackStep({
  session,
  conversationId,
  clientTranscript,
  onRetry,
  onNewJob,
}: {
  session: Session;
  conversationId?: string;
  clientTranscript: TranscriptTurn[];
  /** The same three questions again. */
  onRetry: () => void;
  onNewJob: () => void;
}) {
  const lang = DANISH;
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<TranscriptTurn[]>(clientTranscript);
  const [error, setError] = useState<string | null>(null);
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) return; // avoid double-call in React strict mode
    requested.current = true;
    postJSON<{ feedback: Feedback; transcript: TranscriptTurn[]; savedReportId?: string | null }>("/api/feedback", {
      conversationId,
      clientTranscript,
      plan: session.plan,
      jobTitle: session.research.job.jobTitle,
      companyName: session.research.job.companyName,
      level: session.settings.level,
      feedbackLanguage: session.settings.feedbackLanguage,
      followUps: session.settings.followUps,
    })
      .then((r) => {
        setFeedback(r.feedback);
        setTranscript(r.transcript);
        setSavedId(r.savedReportId ?? null);
        refreshCredits(); // the call is over: show the credits left now
      })
      .catch((e: Error) => setError(e.message));
  }, [conversationId, clientTranscript, session]);

  if (error) {
    return (
      <section className="card">
        <h2>No feedback this time</h2>
        <div className="error">{error}</div>
        <div className="actions">
          <button className="btn red" onClick={onRetry}>
            Try the interview again
          </button>
          <button className="btn ghost" onClick={onNewJob}>
            New job
          </button>
        </div>
      </section>
    );
  }

  if (!feedback) {
    return (
      <section className="card">
        <h2>Godt klaret! 👏</h2>
        <div className="progress">
          <div>
            <span className="spinner dark" /> Reading your interview and writing feedback on your {lang.name}…
          </div>
        </div>
        <p className="muted small">
          This usually takes 15–40 seconds. The report is saved on this computer as soon as it&apos;s ready, so you can find it
          under <a href="/reports">Reports</a> even if you leave this page.
        </p>
      </section>
    );
  }

  const intro = feedback.introduction;
  return (
    <>
      <section className="card">
        <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <div className="muted small">Estimated level in this interview</div>
            <div className="cefr">{feedback.cefrEstimate || "—"}</div>
          </div>
          <p dir="auto" style={{ flex: 1, minWidth: 260, margin: 0 }}>{feedback.summary}</p>
        </div>
        <p className="muted small" style={{ marginTop: 12 }}>
          {feedback.caveat ||
            "An informal estimate from a speech-to-text transcript, not a test result. Pronunciation isn't assessed and a few “errors” may be transcription slips."}
        </p>
      </section>

      <section className="card grid2">
        <div>
          <h2>What went well</h2>
          <ul className="clean">
            {feedback.strengths.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Focus on next time</h2>
          {feedback.focusAreas.map((f) => (
            <div className="focus" key={f.title}>
              <b>{f.title}</b>
              <div className="small">{f.explanation}</div>
              {f.example && (
                <div className="small" style={{ marginTop: 4 }}>
                  <code>{f.example}</code>
                </div>
              )}
            </div>
          ))}
          <p className="muted small" style={{ marginBottom: 0 }}>
            The next interview gives you chances to practise these. Say the “{lang.ui.nativeVersion}” versions below out loud twice.
          </p>
        </div>
      </section>

      {(intro.covered.length > 0 || intro.missing.length > 0 || intro.strongerVersion) && (
        <section className="card intro-card">
          <h2>Your introduction</h2>
          <div className="introcheck">
            {intro.covered.length > 0 && (
              <div>
                <div className="lab">You covered</div>
                <ul className="clean small">
                  {intro.covered.map((c) => (
                    <li key={c}>✓ {c}</li>
                  ))}
                </ul>
              </div>
            )}
            {intro.missing.length > 0 && (
              <div>
                <div className="lab">Add next time</div>
                <ul className="clean small">
                  {intro.missing.map((m) => (
                    <li key={m}>+ {m}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
          {intro.strongerVersion && (
            <>
              <div className="lab">A stronger version, from your own words. Say it out loud twice</div>
              <div className="natural" dir="auto">
                “{intro.strongerVersion}”
              </div>
            </>
          )}
          {intro.tip && (
            <p className="small" style={{ marginBottom: 0 }}>
              💡 {intro.tip}
            </p>
          )}
          <details className="small" style={{ marginTop: 8 }}>
            <summary>The four-part structure</summary>
            <IntroStructure />
          </details>
        </section>
      )}

      <section className="card">
        <h2>Answer by answer</h2>
        {feedback.answers.map((a, i) => (
          <div className="answer" key={i}>
            <b>{a.question}</b>
            <div className="lab">You said</div>
            <div className="said">“{a.youSaid}”</div>
            {a.corrected && a.corrected !== a.youSaid && (
              <>
                <div className="lab">Corrected</div>
                <div className="fixed">“{a.corrected}”</div>
              </>
            )}
            {a.moreNatural && (
              <>
                <div className="lab">{lang.ui.nativeVersion}</div>
                <div className="natural">“{a.moreNatural}”</div>
              </>
            )}
            {a.notes.length > 0 && (
              <ul className="clean small">
                {a.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
            {a.contentTip && (
              <p className="small" style={{ marginBottom: 0 }}>
                💡 {a.contentTip}
              </p>
            )}
          </div>
        ))}
      </section>

      <section className="card">
        <h2>Words to learn for this job</h2>
        <div className="phrases">
          {feedback.vocabularyToLearn.map((v) => (
            <div key={v.da}>
              <span>
                <b>{v.da}</b>
                {v.example && <span className="muted small"> — {v.example}</span>}
              </span>
              <span>{translationOf(v.da, v.en)}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <details>
          <summary>Full transcript</summary>
          <div className="transcript" style={{ marginTop: 10, maxHeight: "none" }}>
            {transcript.map((t, i) => (
              <div key={i} className={`bubble ${t.role}`}>
                {t.message}
              </div>
            ))}
          </div>
        </details>
        {savedId && (
          <p className="costline">
            📄 Saved on this computer as <code>reports/{savedId}.md</code>.{" "}
            <a href="/reports">See all reports</a> ·{" "}
            <a href={`/api/reports?id=${encodeURIComponent(savedId)}&format=md`}>Download</a>
          </p>
        )}
        <div className="actions">
          <button className="btn red" onClick={onRetry}>
            Practise again
          </button>
          <button className="btn ghost" onClick={() => window.print()}>
            Print / save as PDF
          </button>
          <button className="btn ghost" onClick={onNewJob}>
            New job
          </button>
        </div>
      </section>
    </>
  );
}
