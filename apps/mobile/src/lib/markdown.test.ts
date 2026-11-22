import { describe, expect, it } from "vitest";
import { parseMarkdown } from "./markdown";

describe("parseMarkdown", () => {
  it("parses the block types used in the legal texts", () => {
    const md = "# Title\n\nText line one\nline two\n\n## Section\n\n- item\n---\n```\ncode\n```\n";
    expect(parseMarkdown(md)).toEqual([
      { kind: "h1", text: "Title" },
      { kind: "p", text: "Text line one\nline two" },
      { kind: "h2", text: "Section" },
      { kind: "li", text: "item" },
      { kind: "hr" },
      { kind: "code", text: "code" },
    ]);
  });
});
