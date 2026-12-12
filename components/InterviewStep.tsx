"use client";

import { useEffect, useRef, useState } from "react";
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import { postJSON } from "@/lib/client";
import { DANISH, translationOf } from "@/lib/languages";
import { sessionMinutes, type TranscriptTurn } from "@/lib/types";
import type { Session } from "@/app/page";
import CallPrep from "@/components/CallPrep";

/** What the SDK tells us when a call ends (the fields we use). */
type CallEnd = { reason: "error" | "agent" | "user"; message?: string; closeReason?: string };

type Ended = { conversationId?: string; transcript: TranscriptTurn[] };

export default function InterviewStep(props: {
  session: Session;
  onCancel: () => void;
  onEnded: (r: Ended) => void;
}) {
  return (
    <ConversationProvider>
      <InterviewRoom {...props} />
    </ConversationProvider>
  );
}

function InterviewRoom({
  session,
  onCancel,
  onEnded,
}: {
  session: Session;
  onCancel: () => void;
  onEnded: (r: Ended) => void;
}) {
  const { plan, research, settings } = session;
  const lang = DANISH;
  const [turns, setTurns] = useState<TranscriptTurn[]>([]);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [seconds, setSeconds] = useState(0);

  const turnsRef = useRef<TranscriptTurn[]>([]);
  const convIdRef = useRef<string | undefined>(undefined);
  const connectedRef = useRef(false);
  const startedAtRef = useRef<number | null>(null);
  const warningRef = useRef("Der er cirka ét minut tilbage af interviewet. Afslut snart.");
  const finishedRef = useRef(false);
  const warnedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  /** The call ended. With an answer to judge, go on to feedback; if the interviewer never spoke, stay and say why. */
  function finish(details?: CallEnd) {
    if (finishedRef.current || !connectedRef.current) return;
    if (!turnsRef.current.some((t) => t.role === "agent")) {
      connectedRef.current = false;
      startedAtRef.current = null;
      warnedRef.current = false;
      setSeconds(0);
      if (details && details.reason !== "user") setError(endedEarlyMessage(details));
      return;
    }
    finishedRef.current = true;
    onEnded({ conversationId: convIdRef.current, transcript: turnsRef.current });
  }

  const conversation = useConversation({
    onConnect: ({ conversationId }) => {
      connectedRef.current = true;
      startedAtRef.current = Date.now();
      convIdRef.current = conversationId;
    },
    onMessage: ({ message, role }) => {
      const text = message?.trim();
      const last = turnsRef.current[turnsRef.current.length - 1];
      if (!text || (last && last.role === role && last.message === text)) return; // ignore resent messages
      const next = [...turnsRef.current, { role, message: text }];
      turnsRef.current = next;
      setTurns(next);
    },
    onDisconnect: (details) => {
      console.info("[klar] call ended", details);
      finish(details);
    },
    onError: (message, context) => {
      console.warn("[klar] ElevenLabs error", message, context);
      const text = typeof message === "string" ? message : "Connection error";
      setError(connectedRef.current ? `${text} (ElevenLabs reported a problem; if you can still hear the interviewer, just carry on)` : text);
    },
    // Log raw error events from ElevenLabs in full: the SDK's own message is often just "Unknown error".
    onIncomingEvent: (event) => {
      if ((event as { type?: string }).type === "error") console.warn("[klar] raw ElevenLabs error event", JSON.stringify(event));
    },
  });

  const { status, isSpeaking } = conversation;
  const live = status === "connected";
  const limit = sessionMinutes(settings) * 60;

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [turns]);

  useEffect(() => {
    if (!live) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [live]);

  // Time limit: tell the interviewer one minute before, and hang up 2 minutes after the limit as a safety net.
  useEffect(() => {
    if (!live) return;
    if (!warnedRef.current && seconds >= limit - 60) {
      warnedRef.current = true;
      conversation.sendContextualUpdate(warningRef.current);
    }
    if (seconds >= limit + 120) conversation.endSession();
  }, [seconds, live, limit, conversation]);

  async function start() {
    setError(null);
    setStarting(true);
    try {
      // Ask for the microphone first so the browser prompt appears with context.
      await navigator.mediaDevices.getUserMedia({ audio: true });
      const { conversationToken, dynamicVariables, oneMinuteWarning } = await postJSON<{
        conversationToken: string;
        dynamicVariables: Record<string, string>;
        oneMinuteWarning?: string;
      }>("/api/session", {
        plan,
        job: research.job,
        company: research.company,
        settings,
      });
      if (oneMinuteWarning) warningRef.current = oneMinuteWarning;
      conversation.startSession({ conversationToken, dynamicVariables });
    } catch (e) {
      const err = e as Error;
      setError(
        err.name === "NotAllowedError"
          ? "Microphone access was blocked. Allow it in your browser's address bar and try again."
          : err.message,
      );
    } finally {
      setStarting(false);
    }
  }

  function sendTyped() {
    const text = typed.trim();
    if (!text || !live) return;
    conversation.sendUserMessage(text);
    setTyped("");
  }

  const left = Math.max(0, limit - seconds);
  const mm = String(Math.floor(left / 60)).padStart(2, "0");
  const ss = String(left % 60).padStart(2, "0");
  const stateText =
    status === "connecting" || starting
      ? lang.ui.connecting
      : live
        ? isSpeaking
          ? lang.ui.speaking(plan.interviewer.name)
          : lang.ui.yourTurn
        : "Ready when you are";

  return (
    <div className="room">
      <section className="card">
        <div className="stage">
          <div className={`orb ${!live ? "idle" : isSpeaking ? "" : "listening"}`} aria-hidden />
          <div className="who">
            {plan.interviewer.name} · {plan.interviewer.title}
          </div>
          <div className="muted small">
            {[research.job.jobTitle, research.job.companyName].filter(Boolean).join(" · ")}
          </div>
          <p className="state">
            {stateText}
            {live && (
              <span className={`timer ${left <= 60 ? "low" : ""}`}>
                {" · "}
                {left > 0 ? `${mm}:${ss} left` : "time's up, wrapping up"}
              </span>
            )}
          </p>

          <div className="actions" style={{ justifyContent: "center" }}>
            {!live ? (
              <>
                <button className="btn ghost" onClick={onCancel} disabled={starting}>
                  ← Change job or CV
                </button>
                <button className="btn red" onClick={start} disabled={starting || status === "connecting"}>
                  {(starting || status === "connecting") && <span className="spinner" />} 🎙 Start samtalen
                </button>
              </>
            ) : (
              <button className="btn" onClick={() => conversation.endSession()}>
                End interview &amp; get feedback
              </button>
            )}
          </div>
          {error && <div className="error">{error}</div>}
        </div>

        {!live && turns.length === 0 ? (
          <CallPrep session={session} />
        ) : (
        <div className="transcript" ref={scrollRef}>
          {turns.map((t, i) => (
            <div
              key={i}
              className={`bubble ${t.role} ${t.role === "agent" && /sprogtip/i.test(t.message) ? "tip" : ""}`}
            >
              {t.message}
            </div>
          ))}
        </div>
        )}

        {live && (
          <div className="typebar">
            <input
              type="text"
              placeholder={`Can't say it? Type in ${lang.name} (or a word you're missing) and press Enter`}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendTyped()}
            />
            <button className="btn small" onClick={sendTyped}>
              Send
            </button>
          </div>
        )}
      </section>

      <aside className="card">
        <h2>Useful phrases</h2>
        <p className="muted small">Lifelines you can use any time.</p>
        <div className="phrases">
          {lang.ui.lifelines.map((p) => (
            <div key={p.phrase}>
              <span>{p.phrase}</span>
              <span>{translationOf(p.phrase, p.en)}</span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
}

/** Why a call ended before the interviewer said anything, in words the candidate can act on. */
function endedEarlyMessage(d: CallEnd): string {
  const said = d.message || d.closeReason;
  const why = said ? `ElevenLabs said: "${said}"` : d.reason === "agent" ? "the interviewer hung up" : "the connection closed";
  return (
    `The call ended before the interviewer said anything (${why}). No feedback was made. Try again; if it happens ` +
    "again, run `npm run setup` once to update your interviewer."
  );
}
