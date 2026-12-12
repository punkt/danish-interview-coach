"use client";

import { useEffect, useState } from "react";
import { DANISH, translationOf } from "@/lib/languages";
import PromptStatus from "@/components/PromptStatus";
import { sessionMinutes } from "@/lib/types";
import type { Session } from "@/app/page";

/** ElevenLabs' voice price on paid plans, in USD a minute. Voice is almost all of the cost; Nebius is a cent or two. */
const VOICE_USD_PER_MINUTE = 0.08;

const TAG_LABELS = { common: "", tricky: "tricky", gap: "about a gap" } as const;

/**
 * Shown on the interview screen before the call starts: what to expect, how to structure the introduction (question 1
 * is always "tell us about yourself", so this spoils nothing), and the questions folded away for those who want to peek.
 */
export default function CallPrep({ session }: { session: Session }) {
  const { plan, settings } = session;
  const focus = useLastFocus();
  const minutes = sessionMinutes(settings);
  const maxCost = (minutes + 2) * VOICE_USD_PER_MINUTE; // the call stops by itself two minutes after the limit
  const followUps = `${settings.followUps} follow-up${settings.followUps > 1 ? "s" : ""}`;

  return (
    <div className="prep">
      <h2>Before you start</h2>
      <p className="muted small">
        Three questions in Danish at level {settings.level}: an introduction, then two about your CV for this job. {followUps}{" "}
        after each answer, and a short language tip after each question.
      </p>

      <h3 style={{ margin: "14px 0 0" }}>Open with a strong introduction</h3>
      <IntroStructure />

      <details className="peek">
        <summary>Peek at your questions, or keep them a surprise</summary>
        <div className="bank">
          {plan.questions.map((q, i) => (
            <div key={q.id} className="bankq">
              <span className="num">{i + 1}</span>
              <div>
                <div className="da" dir="auto">
                  {q.questionDa}
                  {TAG_LABELS[q.tag] && <span className={`tag ${q.tag}`}>{TAG_LABELS[q.tag]}</span>}
                </div>
                {translationOf(q.questionDa, q.questionEn) && <div className="en">{q.questionEn}</div>}
              </div>
              <details>
                <summary>{q.category === "intro" ? "Your introduction, from your CV and the ad" : "How to answer well"}</summary>
                {q.whyTheyAsk && (
                  <p style={{ margin: "6px 0" }}>
                    <i>{q.whyTheyAsk}</i>
                  </p>
                )}
                <ul className="clean">
                  {q.answerHints.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
                {q.vocabulary.length > 0 && (
                  <div className="chips" style={{ marginTop: 8 }}>
                    {q.vocabulary.map((v) => (
                      <span className="chip" key={v.da}>
                        <b>{v.da}</b>
                        {translationOf(v.da, v.en) ? ` · ${v.en}` : ""}
                      </span>
                    ))}
                  </div>
                )}
              </details>
            </div>
          ))}
        </div>
      </details>

      <ul className="clean small" style={{ marginTop: 14 }}>
        <li>About {minutes} minutes. Answer in 30–90 seconds: situation, what you did, result, with a number if you can.</li>
        {focus.length > 0 && (
          <li>
            Your last report said to work on <b>{focus.map((f) => f.split(":")[0]).join("; ")}</b>. {plan.interviewer.name} will give you
            chances to practise that.
          </li>
        )}
        <li>
          Cost: voice is about ${VOICE_USD_PER_MINUTE.toFixed(2)} a minute on ElevenLabs&apos; paid plans, so this call costs at most
          about <b>${maxCost.toFixed(2)}</b>.
        </li>
        <li>Missing a word during the call? Type it in the box under the transcript.</li>
        <PromptStatus />
      </ul>
    </div>
  );
}

/** Four parts for "tell us about yourself", in 60–90 seconds, with a Danish sentence starter for each. */
export function IntroStructure() {
  const parts = DANISH.ui.introStructure;
  return (
    <>
      <p className="small" style={{ margin: "6px 0" }}>
        Aim for 60–90 seconds, in this order. Your CV is already on the table: pick what matters for this job, not your whole history.
      </p>
      <ol className="intro small">
        {parts.map((p) => (
          <li key={p.part}>
            <b>{p.part}</b>
            <div className="da" dir="auto">
              {p.starter}
            </div>
            <div className="en">{p.en}</div>
          </li>
        ))}
      </ol>
    </>
  );
}

/** What the last saved report said to work on; the interview returns to it on its own. */
export function useLastFocus(): string[] {
  const [focus, setFocus] = useState<string[]>([]);
  useEffect(() => {
    fetch("/api/reports?focus=1", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { focus?: string[] } | null) => setFocus(d?.focus ?? []))
      .catch(() => setFocus([]));
  }, []);
  return focus;
}
