/** Minimal Markdown for the legal texts: headings, paragraphs, lists, code blocks, rules. */
export type Block =
  | { kind: "h1" | "h2" | "p" | "li"; text: string }
  | { kind: "code"; text: string }
  | { kind: "hr" };

export function parseMarkdown(md: string): Block[] {
  const blocks: Block[] = [];
  const lines = md.replace(/\r/g, "").split("\n");
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join("\n") });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]!;
    if (line.startsWith("```")) {
      flush();
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.startsWith("```")) code.push(lines[i++]!);
      blocks.push({ kind: "code", text: code.join("\n") });
    } else if (line.startsWith("# ")) {
      flush();
      blocks.push({ kind: "h1", text: line.slice(2) });
    } else if (line.startsWith("## ")) {
      flush();
      blocks.push({ kind: "h2", text: line.slice(3) });
    } else if (line.startsWith("- ")) {
      flush();
      blocks.push({ kind: "li", text: line.slice(2) });
    } else if (line.trim() === "---") {
      flush();
      blocks.push({ kind: "hr" });
    } else if (line.trim() === "") {
      flush();
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks;
}
