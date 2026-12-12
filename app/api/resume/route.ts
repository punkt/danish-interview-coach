import { NextResponse } from "next/server";
import { extractText, getDocumentProxy } from "unpdf";
import { handle, jsonError } from "@/lib/http";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024;

/** Turn an uploaded CV (PDF or plain text) into text. Nothing is stored. */
export const POST = handle(async (req: Request) => {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return jsonError("No file uploaded.");
  if (file.size > MAX_BYTES) return jsonError("File is larger than 5 MB.");

  const buf = new Uint8Array(await file.arrayBuffer());
  let text: string;

  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    const pdf = await getDocumentProxy(buf);
    const out = await extractText(pdf, { mergePages: true });
    text = Array.isArray(out.text) ? out.text.join("\n") : out.text;
  } else if (/\.(txt|md)$/i.test(file.name) || file.type.startsWith("text/")) {
    text = new TextDecoder().decode(buf);
  } else {
    return jsonError("Upload a PDF or .txt file, or paste your CV as text.");
  }

  text = text.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  if (text.length < 100) return jsonError("Couldn't read text from that file (is it a scanned image?). Paste your CV instead.", 422);
  return NextResponse.json({ text: text.slice(0, 20000) });
});
