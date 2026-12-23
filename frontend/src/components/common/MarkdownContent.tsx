"use client";

import type { ReactNode } from "react";

function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12.5px] text-foreground"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export function MarkdownContent({ content }: { content: string }) {
  const blocks = content.split(/\n{2,}/).filter((b) => b.trim().length > 0);
  if (blocks.length === 0) {
    return (
      <p className="text-[13.5px] text-muted-foreground italic">
        No lesson notes provided yet.
      </p>
    );
  }

  return (
    <div className="space-y-4 text-[14px] leading-[24px] text-foreground/90">
      {blocks.map((block, idx) => {
        const trimmed = block.trim();
        if (trimmed.startsWith("```")) {
          const code = trimmed
            .replace(/^```[^\n]*\n?/, "")
            .replace(/\n?```$/, "");
          return (
            <pre
              key={idx}
              className="overflow-x-auto rounded-[10px] border border-border bg-muted p-4 font-mono text-[12.5px] leading-[20px] text-foreground"
            >
              <code>{code}</code>
            </pre>
          );
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h4
              key={idx}
              className="pt-1 font-heading text-[15.5px] font-semibold text-foreground"
            >
              {renderInline(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h3
              key={idx}
              className="pt-1 font-heading text-[18px] font-bold tracking-[-0.01em] text-foreground"
            >
              {renderInline(trimmed.slice(3))}
            </h3>
          );
        }
        if (trimmed.startsWith("- ")) {
          const items = trimmed
            .split("\n")
            .map((line) => line.replace(/^-\s+/, "").trim())
            .filter(Boolean);
          return (
            <ul key={idx} className="list-disc space-y-1.5 pl-5">
              {items.map((item, i) => (
                <li key={i}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={idx} className="whitespace-pre-wrap">
            {renderInline(trimmed)}
          </p>
        );
      })}
    </div>
  );
}
