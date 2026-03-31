const fencedCodeBlockPattern = /^```[^\n]*\n([\s\S]*?)\n```$/;

function unwrapJsonString(value: string): string {
  if (!value.startsWith('"') || !value.endsWith('"')) {
    return value;
  }

  try {
    const parsed = JSON.parse(value);
    return typeof parsed === "string" ? parsed : value;
  } catch {
    return value;
  }
}

function stripFencedCodeBlock(value: string): string {
  const match = value.match(fencedCodeBlockPattern);
  return match?.[1] ?? value;
}

function stripInlineCode(value: string): string {
  if (value.startsWith("`") && value.endsWith("`")) {
    return value.slice(1, -1);
  }

  return value;
}

export function normalizeLatexContent(value: string): string {
  let normalized = value.trim();

  for (let index = 0; index < 3; index += 1) {
    const nextValue = stripInlineCode(
      stripFencedCodeBlock(unwrapJsonString(normalized).trim()),
    ).trim();

    if (nextValue === normalized) {
      break;
    }

    normalized = nextValue;
  }

  return normalized;
}

export function formatLatexForObsidian(value: string): string {
  const normalized = normalizeLatexContent(value);
  return `$$\n\\large{\n${normalized}\n}\n$$`;
}
