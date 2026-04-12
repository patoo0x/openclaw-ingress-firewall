import type { Finding, ScanResult, Severity } from "./types";

const SEVERITY_ORDER: Record<Severity, number> = {
  INFO: 0,
  LOW: 1,
  WARNING: 1,
  MEDIUM: 2,
  HIGH: 3,
  CRITICAL: 4
};

export function severityRank(severity: Severity | undefined): number {
  if (!severity) return 0;
  return SEVERITY_ORDER[severity] ?? 0;
}

export function maxFindingSeverity(findings: Finding[]): Severity {
  let winner: Severity = "INFO";
  let rank = -1;
  for (const finding of findings) {
    const next = severityRank(finding.severity);
    if (next > rank) {
      rank = next;
      winner = finding.severity;
    }
  }
  return winner;
}

export function flattenFindings(results: ScanResult[]): Finding[] {
  return results.flatMap((r) => r.findings ?? []);
}

export function extractStringsDeep(value: unknown, max = 20): string[] {
  const out: string[] = [];
  const walk = (node: unknown): void => {
    if (out.length >= max) return;
    if (typeof node === "string") {
      if (node.trim()) out.push(node);
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (node && typeof node === "object") {
      for (const val of Object.values(node as Record<string, unknown>)) walk(val);
    }
  };
  walk(value);
  return out;
}

export function extractLikelyFilePaths(strings: string[]): string[] {
  const fileLike = /\.(pdf|png|jpg|jpeg|gif|webp|bmp|tiff|txt|md|html|json|csv|yaml|yml)$/i;
  return strings.filter((s) => {
    if (s.length > 500) return false;
    if (!s.startsWith("/") && !s.startsWith("./") && !s.startsWith("../")) return false;
    return fileLike.test(s);
  });
}
