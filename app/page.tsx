"use client";

import { useState } from "react";
import SetupStep from "@/components/SetupStep";
import InterviewStep from "@/components/InterviewStep";
import FeedbackStep from "@/components/FeedbackStep";
import SetupBanner from "@/components/SetupBanner";
import CreditsPill from "@/components/CreditsPill";
import type { InterviewSettings, Plan, ResearchResult, TranscriptTurn } from "@/lib/types";

type Step = "setup" | "interview" | "feedback";

export interface Session {
  research: ResearchResult;
  resume: string;
  settings: InterviewSettings;
  plan: Plan;
}

export default function Home() {
  const [step, setStep] = useState<Step>("setup");
  const [session, setSession] = useState<Session | null>(null);
  const [ended, setEnded] = useState<{ conversationId?: string; transcript: TranscriptTurn[] } | null>(null);
  const [round, setRound] = useState(0); // bump to remount the interview for another attempt

  // The questions are on the interview screen, folded under "Peek", before the call starts.
  const steps: { id: Step; label: string }[] = [
    { id: "setup", label: "Job & CV" },
    { id: "interview", label: "Interview" },
    { id: "feedback", label: "Report" },
  ];
  const idx = steps.findIndex((s) => s.id === step);

  return (
    <main className="shell">
      <div className="brand">
        <div className="flag" aria-hidden />
        <h1>Danish Interview Coach</h1>
        <span className="toplinks">
          <CreditsPill />
          <a className="toplink" href="/reports">
            📄 Reports
          </a>
        </span>
      </div>
      <p className="tagline">
        Practise a Danish job interview for the exact job you&apos;re applying for: three questions out loud, a tip after each
        answer, and a report on your Danish.
      </p>

      <nav className="steps" aria-label="Progress">
        {steps.map((s, i) => (
          <span key={s.id} className={`step ${i === idx ? "active" : i < idx ? "done" : ""}`}>
            {i + 1} · {s.label}
          </span>
        ))}
      </nav>

      {step === "setup" && <SetupBanner />}

      {step === "setup" && (
        <SetupStep
          initial={session}
          onReady={(s) => {
            setSession(s);
            setRound((r) => r + 1);
            setStep("interview");
          }}
        />
      )}

      {step === "interview" && session && (
        <InterviewStep
          key={round}
          session={session}
          onCancel={() => setStep("setup")}
          onEnded={(result) => {
            setEnded(result);
            setStep("feedback");
          }}
        />
      )}

      {step === "feedback" && session && ended && (
        <FeedbackStep
          session={session}
          conversationId={ended.conversationId}
          clientTranscript={ended.transcript}
          onRetry={() => {
            setRound((r) => r + 1);
            setStep("interview");
          }}
          onNewJob={() => {
            setSession(null);
            setEnded(null);
            setStep("setup");
          }}
        />
      )}

      <footer>
        Open source · Planning &amp; feedback by Nebius Token Factory · Voice by ElevenLabs
        <br />
        Your CV and answers go only to Nebius and ElevenLabs. Your reports are saved on this computer, nowhere else.
      </footer>
    </main>
  );
}
