import type { Decision, FirewallConfig, FirewallRoutePolicy, RouteContext, Severity, ScanResult } from "./types";
import { flattenFindings, maxFindingSeverity, severityRank } from "./utils";

const DEFAULT_BLOCK_MESSAGE =
  "🚨 Blocked by ingress firewall. Suspicious content was detected and was not processed.";

const DEFAULT_CONFIG: Required<Pick<FirewallConfig, "enabled" | "warnOnly" | "maxScanChars" | "maxExtractedStrings" | "riskyTools">> &
  Pick<FirewallConfig, "fallback"> = {
  enabled: true,
  warnOnly: false,
  maxScanChars: 4000,
  maxExtractedStrings: 20,
  riskyTools: ["web_fetch", "browser", "pdf", "image", "read"],
  fallback: {
    warnAt: "MEDIUM",
    blockAt: "HIGH",
    onScannerError: "warn"
  }
};

export function normalizeConfig(raw: unknown): FirewallConfig {
  const cfg = (raw && typeof raw === "object" ? (raw as FirewallConfig) : {}) ?? {};
  return {
    ...DEFAULT_CONFIG,
    ...cfg,
    scanners: cfg.scanners ?? { localText: { enabled: true } },
    routes: cfg.routes ?? [
      {
        id: "pulse-strict",
        match: { agentId: "pulse" },
        warnAt: "LOW",
        blockAt: "MEDIUM",
        onScannerError: "block"
      },
      {
        id: "internal-balanced",
        match: { channelId: "discord" },
        warnAt: "MEDIUM",
        blockAt: "HIGH",
        onScannerError: "warn"
      }
    ],
    fallback: {
      ...DEFAULT_CONFIG.fallback,
      ...(cfg.fallback ?? {})
    }
  };
}

function asArray(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function matches(route: FirewallRoutePolicy, ctx: RouteContext): boolean {
  const match = route.match;
  if (!match) return true;
  if (match.source && match.source !== ctx.source) return false;

  const checks: Array<[string[] | undefined, string | undefined]> = [
    [asArray(match.agentId), ctx.agentId],
    [asArray(match.channelId), ctx.channelId],
    [asArray(match.trigger), ctx.trigger],
    [asArray(match.toolName), ctx.toolName]
  ];

  for (const [allowed, actual] of checks) {
    if (!allowed || allowed.length === 0) continue;
    if (!actual || !allowed.includes(actual)) return false;
  }

  return true;
}

export function resolveRoutePolicy(cfg: FirewallConfig, ctx: RouteContext): FirewallRoutePolicy {
  const routes = cfg.routes ?? [];
  const hit = routes.find((route) => route.enabled !== false && matches(route, ctx));
  if (hit) return hit;
  return {
    id: "fallback",
    warnAt: cfg.fallback?.warnAt ?? "MEDIUM",
    blockAt: cfg.fallback?.blockAt ?? "HIGH",
    onScannerError: cfg.fallback?.onScannerError ?? "warn"
  };
}

function evaluateErrors(results: ScanResult[], onScannerError: "warn" | "block"): Decision | null {
  const errors = results.filter((r) => r.verdict === "ERROR");
  if (!errors.length) return null;
  return {
    action: onScannerError === "block" ? "block" : "warn",
    reason:
      onScannerError === "block"
        ? "Scanner error under fail-closed policy"
        : "Scanner error under warn policy",
    findings: flattenFindings(errors),
    results: errors
  };
}

export function decide(
  cfg: FirewallConfig,
  route: FirewallRoutePolicy,
  results: ScanResult[],
  sourceLabel = "content"
): Decision {
  const findings = flattenFindings(results);
  const errorDecision = evaluateErrors(results, route.onScannerError ?? cfg.fallback?.onScannerError ?? "warn");
  if (errorDecision) return errorDecision;

  if (results.some((r) => r.verdict === "BLOCK")) {
    return {
      action: cfg.warnOnly ? "warn" : "block",
      reason: `Scanner verdict BLOCK for ${sourceLabel}`,
      findings,
      results
    };
  }

  const maxSeverity = maxFindingSeverity(findings);
  const warnAt = route.warnAt ?? cfg.fallback?.warnAt ?? "MEDIUM";
  const blockAt = route.blockAt ?? cfg.fallback?.blockAt ?? "HIGH";

  if (severityRank(maxSeverity) >= severityRank(blockAt as Severity)) {
    return {
      action: cfg.warnOnly ? "warn" : "block",
      reason: `Severity ${maxSeverity} crossed block threshold ${blockAt}`,
      findings,
      results
    };
  }

  if (severityRank(maxSeverity) >= severityRank(warnAt as Severity)) {
    return {
      action: "warn",
      reason: `Severity ${maxSeverity} crossed warn threshold ${warnAt}`,
      findings,
      results
    };
  }

  return {
    action: "allow",
    reason: "No policy threshold crossed",
    findings,
    results
  };
}

export function blockedReplyMessage(cfg: FirewallConfig, reason: string): string {
  return `${cfg.blockMessage ?? DEFAULT_BLOCK_MESSAGE}\n\nReason: ${reason}`;
}
