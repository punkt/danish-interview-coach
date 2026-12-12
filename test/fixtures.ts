import type { Company, InterviewSettings, Job, Plan } from "@/lib/types";

export const job: Job = {
  companyName: "Nordlys Cloud",
  jobTitle: "Solutions Engineer, Nordics",
  location: "Aarhus",
  adLanguage: "en",
  summary: "Work with enterprise customers in the Nordics on demos and integrations.",
  responsibilities: ["Run demos"],
  requirements: ["3+ years customer-facing", "Python and APIs", "Danish and English"],
  niceToHave: [],
  companyWebsite: "",
};

export const company: Company = {
  about: "A fictional Nordic cloud company.",
  productsAndServices: ["Cloud platform"],
  cultureAndValues: ["Flat hierarchy", "Trust"],
  recentNews: [],
  talkingPoints: ["Nordic expansion"],
};

export const plan: Plan = {
  company,
  level: "B1",
  interviewer: { name: "Mette", title: "HR-partner" },
  openingDa: "Hej og velkommen! Jeg hedder Mette. Vil du starte med at fortælle lidt om dig selv?",
  closingDa: "Tak for i dag. Du hører fra os inden for en uge. Held og lykke!",
  cvHighlights: ["Moved 25 services to Kubernetes"],
  gaps: ["No direct sales experience"],
  questions: [
    {
      id: "q1",
      category: "intro",
      questionDa: "Vil du fortælle lidt om dig selv?",
      questionEn: "Tell us about yourself?",
      whyTheyAsk: "Overview and confidence",
      answerHints: [],
      vocabulary: [],
      tag: "common",
    },
    {
      id: "q2",
      category: "experience",
      questionDa: "Fortæl om flytningen af 25 services til Kubernetes.",
      questionEn: "Tell us about moving 25 services to Kubernetes.",
      whyTheyAsk: "Depth of hands-on experience",
      answerHints: ["Your own part", "The result"],
      vocabulary: [],
      tag: "common",
    },
    {
      id: "q3",
      category: "experience",
      questionDa: "Du har ikke arbejdet med salg før. Hvordan vil du klare det?",
      questionEn: "You haven't worked in sales. How will you manage?",
      whyTheyAsk: "The gap in sales experience",
      answerHints: [],
      vocabulary: [],
      tag: "gap",
    },
  ],
};

export const settings: InterviewSettings = {
  level: "B1",
  feedbackLanguage: "en",
  followUps: 1,
};

export function post(body: unknown): Request {
  return new Request("http://localhost/api", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
