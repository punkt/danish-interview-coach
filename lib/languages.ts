/**
 * Danish: the few phrases the screens show. The words the AI gets live in prompts/.
 */

export interface LanguagePack {
  /** English name, used in prompts and on screen: "Danish". */
  name: string;
  /** Shown on screen during the call and in the report. */
  ui: {
    /** Header of the corrected-by-a-native-speaker column in the report. */
    nativeVersion: string;
    connecting: string;
    speaking: (name: string) => string;
    yourTurn: string;
    /** Phrases the candidate can use any time, with an English translation. */
    lifelines: { phrase: string; en: string }[];
    /**
     * A structure for the introduction ("Tell us about yourself"), shown under question 1.
     * The same four parts are named in prompts/plan.md, prompts/interviewer.md and prompts/feedback.md.
     */
    introStructure: { part: string; starter: string; en: string }[];
  };
}

export const DANISH: LanguagePack = {
  name: "Danish",
  ui: {
    nativeVersion: "How a Dane might say it",
    connecting: "Forbinder… (connecting)",
    speaking: (name) => `${name} taler…`,
    yourTurn: "Din tur, vi lytter (your turn)",
    lifelines: [
      { phrase: "Kan du gentage spørgsmålet?", en: "Can you repeat the question?" },
      { phrase: "Kan du sige det lidt langsommere?", en: "Could you say it a bit slower?" },
      { phrase: "Et øjeblik, jeg skal lige tænke.", en: "One moment, let me think." },
      { phrase: "Lad mig give et eksempel.", en: "Let me give an example." },
    ],
    introStructure: [
      { part: "Who you are now", starter: "Jeg hedder …, og jeg arbejder som … hos …", en: "My name is …, and I work as … at …" },
      {
        part: "Your most relevant experience, with one result",
        starter: "Jeg har … års erfaring med … For eksempel har jeg …",
        en: "I have … years of experience with … For example, I have …",
      },
      { part: "Why this job", starter: "Jeg søger stillingen, fordi …", en: "I'm applying for the job because …" },
      {
        part: "Why Denmark (if it fits)",
        starter: "Jeg kom til Danmark i …, og jeg kan godt lide …",
        en: "I came to Denmark in …, and I like …",
      },
    ],
  },
};

/** A translation worth showing: not empty, and not the same text again. */
export const translationOf = (original: string, translation: string | undefined): string =>
  translation && translation.trim() && translation.trim() !== original.trim() ? translation : "";
