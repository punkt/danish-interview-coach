// Copies a default prompt file to prompts.local/ so you can change it without losing it on updates.
// Usage: npm run customize-prompt -- interviewer   (or plan, feedback, coaching, levels…)
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { PROMPT_FILES } from "../lib/promptFiles.mjs";

const asked = (process.argv[2] || "").replace(/\.md$/, "").replace(/^prompts\//, "");
// Older docs said "da/interviewer"; the Danish files now sit directly in prompts/.
const name = asked.replace(/^da\//, "");
if (!PROMPT_FILES.includes(name)) {
  console.log("Which prompt do you want to change? For example:\n\n  npm run customize-prompt -- interviewer\n");
  console.log("Prompt files: " + PROMPT_FILES.join(", "));
  console.log("What each one does: prompts/README.md");
  process.exit(name ? 1 : 0);
}
const from = path.join("prompts", `${name}.md`);
const to = path.join("prompts.local", `${name}.md`);
if (existsSync(to)) {
  console.log(`You already have your own version: ${to}. Edit that file (delete it to go back to the default).`);
  process.exit(0);
}
mkdirSync(path.dirname(to), { recursive: true });
copyFileSync(from, to);
console.log(`✓ Copied ${from} → ${to}\n\nEdit ${to}; the app uses it from now on (no restart needed).`);
console.log("If something in it is wrong, a box at the top of the app names the file and line.");
console.log(`Delete ${to} to go back to the default.`);
