/** A small Markdown-to-HTML converter for showing saved reports (headings, lists, tables, bold and italic). */
export function simpleMarkdownToHtml(md: string, title: string): string {
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const inline = (t: string) =>
    esc(t)
      .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
      .replace(/(^|[\s(])_(.+?)_(?=[\s).,]|$)/g, "$1<i>$2</i>")
      .replace(/\*(.+?)\*/g, "<i>$1</i>");
  const html: string[] = [];
  let list = false;
  let table = false;
  const close = () => {
    if (list) html.push("</ul>");
    if (table) html.push("</table>");
    list = table = false;
  };
  for (const raw of md.split("\n")) {
    const line = raw.trimEnd();
    if (line.startsWith("|")) {
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      if (cells.every((c) => /^-+$/.test(c))) continue;
      if (!table) {
        close();
        html.push("<table>");
        table = true;
        html.push(`<tr>${cells.map((c) => `<th>${inline(c)}</th>`).join("")}</tr>`);
      } else html.push(`<tr>${cells.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`);
      continue;
    }
    if (/^\s{2}\S/.test(raw) && list) {
      html.push(`<div class="sub">${inline(line.trim())}</div>`);
      continue;
    }
    if (line.startsWith("- ")) {
      if (!list) {
        close();
        html.push("<ul>");
        list = true;
      }
      html.push(`<li>${inline(line.slice(2))}</li>`);
      continue;
    }
    close();
    const h = /^(#{1,3}) (.*)$/.exec(line);
    if (h) html.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
    else if (line) html.push(`<p>${inline(line)}</p>`);
  }
  close();
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
body{font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;max-width:720px;margin:32px auto;padding:0 20px;color:#1d1d1f}
h1{font-size:24px}h2{font-size:18px;margin-top:28px;border-bottom:1px solid #ddd;padding-bottom:4px}h3{font-size:15px;margin:18px 0 4px}
p{margin:4px 0}ul{margin:4px 0 8px;padding-left:20px}.sub{color:#555;font-size:14px}table{border-collapse:collapse;width:100%}
td,th{border:1px solid #ddd;padding:4px 8px;text-align:left;font-size:14px}h3{break-after:avoid}
</style></head><body>${html.join("\n")}</body></html>`;
}
