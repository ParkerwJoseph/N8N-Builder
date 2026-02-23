function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("```")) {
    return trimmed;
  }

  return trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
}

function fixCommonJsonIssues(text: string): string {
  return text
    .replace(/\u201c|\u201d/g, '"')
    .replace(/\u2018|\u2019/g, "'")
    .replace(/,\s*([}\]])/g, "$1")
    .replace(/^\uFEFF/, "")
    .trim();
}

function extractObjectCandidates(text: string): string[] {
  const candidates: string[] = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaping = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];

    if (inString) {
      if (escaping) {
        escaping = false;
      } else if (char === "\\") {
        escaping = true;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === "{") {
      if (depth === 0) {
        start = index;
      }
      depth += 1;
      continue;
    }

    if (char === "}" && depth > 0) {
      depth -= 1;
      if (depth === 0 && start >= 0) {
        candidates.push(text.slice(start, index + 1));
        start = -1;
      }
    }
  }

  return [...new Set(candidates)].sort((a, b) => b.length - a.length);
}

function tryParseObject(text: string): unknown | null {
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function parseJsonObject(raw: string): unknown {
  const attempts = [raw.trim(), stripCodeFences(raw), fixCommonJsonIssues(stripCodeFences(raw))].filter(Boolean);

  let lastSyntaxError: Error | null = null;

  for (const attempt of attempts) {
    const direct = tryParseObject(attempt);
    if (direct) {
      return direct;
    }

    try {
      JSON.parse(attempt);
    } catch (error) {
      if (error instanceof Error) {
        lastSyntaxError = error;
      }
    }

    const candidates = extractObjectCandidates(attempt);
    for (const candidate of candidates) {
      const normalizedCandidate = fixCommonJsonIssues(candidate);
      const parsed = tryParseObject(normalizedCandidate) ?? tryParseObject(candidate);
      if (parsed) {
        return parsed;
      }
    }
  }

  if (lastSyntaxError) {
    throw new Error(lastSyntaxError.message);
  }

  throw new Error("Model output did not include a valid JSON object");
}

export function extractJsonObject(raw: string): string {
  const parsed = parseJsonObject(raw);
  return JSON.stringify(parsed);
}
