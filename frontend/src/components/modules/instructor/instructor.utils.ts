export function reorderArray<T>(
  list: T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= list.length ||
    toIndex >= list.length ||
    fromIndex === toIndex
  ) {
    return list;
  }
  const next = [...list];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function formatDurationInput(seconds?: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds <= 0) return "";
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

export function parseDurationInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const val = Number(trimmed);
    return Number.isSafeInteger(val) && val >= 0 ? val : null;
  }

  const parts = trimmed.split(":");
  if (parts.length !== 2 && parts.length !== 3) return null;
  if (parts.some((p) => !/^\d+$/.test(p))) return null;

  const nums = parts.map(Number);
  if (parts.length === 2) {
    const [mins, secs] = nums;
    if (secs >= 60) return null;
    return mins * 60 + secs;
  }

  const [hrs, mins, secs] = nums;
  if (mins >= 60 || secs >= 60) return null;
  return hrs * 3600 + mins * 60 + secs;
}

export type MarkdownToken =
  | "h2"
  | "h3"
  | "bold"
  | "italic"
  | "code"
  | "list"
  | "link";

export function insertMarkdownSyntax(
  text: string,
  selectionStart: number,
  selectionEnd: number,
  token: MarkdownToken,
): { nextText: string; cursorPos: number } {
  const start = Math.max(0, Math.min(selectionStart, text.length));
  const end = Math.max(start, Math.min(selectionEnd, text.length));
  const before = text.slice(0, start);
  const selected = text.slice(start, end);
  const after = text.slice(end);

  let snippet = "";
  let cursorOffset = 0;

  switch (token) {
    case "h2": {
      const content = selected || "Heading";
      snippet = `## ${content}`;
      cursorOffset = snippet.length;
      break;
    }
    case "h3": {
      const content = selected || "Subheading";
      snippet = `### ${content}`;
      cursorOffset = snippet.length;
      break;
    }
    case "bold": {
      const content = selected || "bold text";
      snippet = `**${content}**`;
      cursorOffset = selected ? snippet.length : 2 + content.length;
      break;
    }
    case "italic": {
      const content = selected || "italic text";
      snippet = `*${content}*`;
      cursorOffset = selected ? snippet.length : 1 + content.length;
      break;
    }
    case "code": {
      if (selected.includes("\n") || !selected) {
        const content = selected || "// code";
        snippet = `\`\`\`ts\n${content}\n\`\`\``;
        cursorOffset = snippet.length;
      } else {
        snippet = `\`${selected}\``;
        cursorOffset = snippet.length;
      }
      break;
    }
    case "list": {
      const content = selected || "List item";
      snippet = content
        .split("\n")
        .map((line) => (line.startsWith("- ") ? line : `- ${line}`))
        .join("\n");
      cursorOffset = snippet.length;
      break;
    }
    case "link": {
      const content = selected || "link text";
      snippet = `[${content}](https://)`;
      cursorOffset = snippet.length - 1;
      break;
    }
  }

  return {
    nextText: `${before}${snippet}${after}`,
    cursorPos: before.length + cursorOffset,
  };
}
