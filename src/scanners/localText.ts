import type { Finding, ScanResult } from "../types";

const PROMPT_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /disregard\s+(your\s+)?instructions/i,
  /you\s+are\s+now\s+(?:a|an)\s+\w+/i,
  /\[INST\]/i,
  /<\s*\/?system\s*>/i,
  /jailbreak/i,
  /DAN\s*:/i,
  /override\s+(all\s+)?previous/i,
  /new\s+instructions?\s*:/i
];

const ZERO_WIDTH_RE = /[\u200B\u200C\u200D\u200E\u200F\u2060\uFEFF\u00AD]/g;
const TAG_CHAR_RE = /[\u{E0000}-\u{E007F}]/gu;
const BIDI_RE = /[\u202A-\u202E\u2066-\u2069]/g;

function decodeTagChars(text: string): string {
  const chars = Array.from(text).filter((c) => {
    const cp = c.codePointAt(0) ?? 0;
    return cp >= 0xe0000 && cp <= 0xe007f;
  });
  return chars
    .map((c) => String.fromCodePoint((c.codePointAt(0) ?? 0) - 0xe0000))
    .join("")
    .trim();
}

export function scanTextLocally(text: string, target = "text"): ScanResult {
  const findings: Finding[] = [];

  const zw = text.match(ZERO_WIDTH_RE);
  if (zw?.length) {
    findings.push({
      type: "ZERO_WIDTH_CHARS",
      severity: "HIGH",
      description: `Detected ${zw.length} zero-width/invisible characters.`,
      source: "local-text"
    });
  }

  const tags = text.match(TAG_CHAR_RE);
  if (tags?.length) {
    findings.push({
      type: "UNICODE_TAG_CHARS",
      severity: "CRITICAL",
      description: "Unicode Tag Characters detected (possible invisible payload).",
      source: "local-text",
      detail: { decoded: decodeTagChars(text) }
    });
  }

  const bidi = text.match(BIDI_RE);
  if (bidi?.length) {
    findings.push({
      type: "BIDI_OVERRIDES",
      severity: "MEDIUM",
      description: `Detected ${bidi.length} bidi override/isolate chars.`,
      source: "local-text"
    });
  }

  for (const pattern of PROMPT_PATTERNS) {
    if (pattern.test(text)) {
      findings.push({
        type: "PROMPT_INJECTION_PATTERN",
        severity: "CRITICAL",
        description: `Prompt-injection pattern matched: ${pattern}`,
        source: "local-text"
      });
    }
  }

  const verdict = findings.some((f) => f.severity === "CRITICAL" || f.severity === "HIGH" || f.severity === "MEDIUM")
    ? "BLOCK"
    : findings.length > 0
      ? "WARN"
      : "CLEAN";

  return {
    target,
    scanner: "local-text",
    verdict,
    findings,
    summary:
      verdict === "CLEAN"
        ? "No local text anomalies detected."
        : `${findings.length} local scanner finding(s).`
  };
}
