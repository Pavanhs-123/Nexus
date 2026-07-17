export function parseMarkdown(markdown: string): string {
  if (!markdown) return "";

  let html = markdown
    // Escape HTML entities to prevent XSS but allow markdown formatting
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  // Re-enable blockquote > for parsing
  html = html.replace(/^&gt;\s+(.*)$/gm, "<blockquote>$1</blockquote>");
  // Merge consecutive blockquotes
  html = html.replace(/<\/blockquote>\n<blockquote>/g, "\n");

  // Fenced Code Blocks (```lang ... ```)
  html = html.replace(/```(\w*)\n([\s\S]*?)\n```/g, (match, lang, code) => {
    return `<pre style="background:var(--bg); border:1px solid var(--border); padding:12px; border-radius:8px; overflow-x:auto; font-family:monospace; font-size:13px; margin:16px 0;"><code class="language-${lang || "text"}">${code}</code></pre>`;
  });

  // Headers (# H1 to ###### H6)
  html = html.replace(/^######\s+(.*)$/gm, "<h6 style=\"font-size:12px; font-weight:bold; margin:16px 0 8px;\">$1</h6>");
  html = html.replace(/^#####\s+(.*)$/gm, "<h5 style=\"font-size:14px; font-weight:bold; margin:16px 0 8px;\">$1</h5>");
  html = html.replace(/^####\s+(.*)$/gm, "<h4 style=\"font-size:16px; font-weight:bold; margin:18px 0 8px;\">$1</h4>");
  html = html.replace(/^###\s+(.*)$/gm, "<h3 style=\"font-size:18px; font-weight:bold; margin:20px 0 10px;\">$1</h3>");
  html = html.replace(/^##\s+(.*)$/gm, "<h2 style=\"font-size:22px; font-weight:bold; margin:22px 0 12px; border-bottom:1px solid var(--border); padding-bottom:6px;\">$1</h2>");
  html = html.replace(/^#\s+(.*)$/gm, "<h1 style=\"font-size:28px; font-weight:bold; margin:24px 0 16px; border-bottom:1px solid var(--border); padding-bottom:8px;\">$1</h1>");

  // Horizontal Rules (--- or ***)
  html = html.replace(/^(---\s*|\*\*\*\s*)$/gm, "<hr style=\"border:0; border-top:1px solid var(--border); margin:24px 0;\" />");

  // Images (![alt](url))
  html = html.replace(/!\[(.*?)\]\((.*?)\)/g, '<img src="$2" alt="$1" style="max-width:100%; border-radius:8px; margin:16px 0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);" />');

  // Links ([text](url))
  html = html.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer" style="color:var(--accent); font-weight:600; text-decoration:underline;">$1</a>');

  // Bold (**text** or __text__)
  html = html.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__(.*?)__/g, "<strong>$1</strong>");

  // Italic (*text* or _text_)
  html = html.replace(/\*(.*?)\*/g, "<em>$1</em>");
  html = html.replace(/_(.*?)_/g, "<em>$1</em>");

  // Inline Code (`code`)
  html = html.replace(/`(.*?)`/g, '<code style="background:var(--bg); border:1px solid var(--border); padding:2px 6px; border-radius:4px; font-family:monospace; font-size:90%; color:var(--accent);">$1</code>');

  // Table Parsing:
  const lines = html.split("\n");
  let inTable = false;
  let tableHtml = "";
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith("|") && line.endsWith("|")) {
      const cols = line.split("|").map(c => c.trim()).filter((c, idx, arr) => idx > 0 && idx < arr.length - 1);
      if (!inTable) {
        inTable = true;
        tableHtml = '<div style="overflow-x:auto; margin:16px 0;"><table style="width:100%; border-collapse:collapse; font-size:14px; text-align:left;"><thead><tr style="background:var(--bg);">' + 
          cols.map(c => `<th style="border:1px solid var(--border); padding:10px; font-weight:600;">${c}</th>`).join("") + 
          "</tr></thead><tbody>";
      } else {
        if (line.replace(/\s/g, "").includes("|---|") || line.replace(/\s/g, "").includes("|:-") || line.replace(/\s/g, "").includes("|--")) {
          continue;
        }
        tableHtml += "<tr>" + 
          cols.map(c => `<td style="border:1px solid var(--border); padding:10px;">${c}</td>`).join("") + 
          "</tr>";
      }
      lines[i] = "";
    } else {
      if (inTable) {
        inTable = false;
        tableHtml += "</tbody></table></div>";
        lines[i] = tableHtml + "\n" + lines[i];
        tableHtml = "";
      }
    }
  }
  html = lines.join("\n");

  // Unordered Lists (- item or * item)
  let inList = false;
  const listLines = html.split("\n");
  for (let i = 0; i < listLines.length; i++) {
    const line = listLines[i].trim();
    if (line.startsWith("- ") || line.startsWith("* ")) {
      const content = line.substring(2);
      if (!inList) {
        inList = true;
        listLines[i] = '<ul style="margin:12px 0; padding-left:24px; list-style-type:disc;"><li>' + content + "</li>";
      } else {
        listLines[i] = "<li>" + content + "</li>";
      }
    } else {
      if (inList) {
        inList = false;
        listLines[i - 1] = listLines[i - 1] + "</ul>";
      }
    }
  }
  if (inList) {
    listLines[listLines.length - 1] = listLines[listLines.length - 1] + "</ul>";
  }
  html = listLines.join("\n");

  // Ordered Lists (1. item)
  let inOList = false;
  const oListLines = html.split("\n");
  for (let i = 0; i < oListLines.length; i++) {
    const line = oListLines[i].trim();
    const match = line.match(/^(\d+)\.\s+(.*)$/);
    if (match) {
      const content = match[2];
      if (!inOList) {
        inOList = true;
        oListLines[i] = '<ol style="margin:12px 0; padding-left:24px; list-style-type:decimal;"><li>' + content + "</li>";
      } else {
        oListLines[i] = "<li>" + content + "</li>";
      }
    } else {
      if (inOList) {
        inOList = false;
        oListLines[i - 1] = oListLines[i - 1] + "</ol>";
      }
    }
  }
  if (inOList) {
    oListLines[oListLines.length - 1] = oListLines[oListLines.length - 1] + "</ol>";
  }
  html = oListLines.join("\n");

  // Process normal paragraphs
  const finalLines = html.split("\n");
  for (let i = 0; i < finalLines.length; i++) {
    const line = finalLines[i].trim();
    if (line === "" || 
        line.startsWith("<h") || 
        line.startsWith("<ul") || 
        line.startsWith("<ol") || 
        line.startsWith("<li>") || 
        line.startsWith("</ul>") || 
        line.startsWith("</ol>") || 
        line.startsWith("<pre") || 
        line.startsWith("<code") || 
        line.startsWith("</pre>") || 
        line.startsWith("</code>") || 
        line.startsWith("<blockquote") || 
        line.startsWith("</blockquote>") || 
        line.startsWith("<div") || 
        line.startsWith("</div>") || 
        line.startsWith("<table") || 
        line.startsWith("</table>") || 
        line.startsWith("<tr") || 
        line.startsWith("</tr>") || 
        line.startsWith("<td") || 
        line.startsWith("</td>") || 
        line.startsWith("<th") || 
        line.startsWith("</th>") || 
        line.startsWith("<hr")) {
      continue;
    }
    finalLines[i] = `<p style="margin:12px 0; line-height:1.7;">${finalLines[i]}</p>`;
  }
  html = finalLines.join("\n");

  return html;
}
