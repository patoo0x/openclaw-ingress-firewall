export type Severity = "INFO" | "LOW" | "WARNING" | "MEDIUM" | "HIGH" | "CRITICAL";

export type Verdict = "CLEAN" | "WARN" | "BLOCK" | "ERROR";

export interface Finding {
  type: string;
  severity: Severity;
  description: string;
  source?: string;
  detail?: unknown;
}

export interface ScanResult {
  target: string;
  scanner: string;
  verdict: Verdict;
  findings: Finding[];
  summary?: string;
  error?: string;
}

export interface FirewallRouteMatch {
  source?: "reply" | "tool";
  agentId?: string | string[];
  channelId?: string | string[];
  trigger?: string | string[];
  toolName?: string | string[];
}

export interface FirewallRoutePolicy {
  id: string;
  enabled?: boolean;
  match?: FirewallRouteMatch;
  warnAt?: Exclude<Severity, "INFO">;
  blockAt?: Exclude<Severity, "INFO">;
  onScannerError?: "warn" | "block";
}

export interface ScannerCommandConfig {
  enabled?: boolean;
  command: string;
  args?: string[];
  timeoutMs?: number;
  mode?: "text" | "file" | "auto";
}

export interface FirewallConfig {
  enabled?: boolean;
  warnOnly?: boolean;
  maxScanChars?: number;
  maxExtractedStrings?: number;
  blockMessage?: string;
  riskyTools?: string[];
  scanners?: {
    localText?: { enabled?: boolean };
    stegSanitizer?: {
      enabled?: boolean;
      command?: string;
      scriptPath?: string;
      timeoutMs?: number;
    };
    external?: ScannerCommandConfig[];
  };
  routes?: FirewallRoutePolicy[];
  fallback?: {
    warnAt?: Exclude<Severity, "INFO">;
    blockAt?: Exclude<Severity, "INFO">;
    onScannerError?: "warn" | "block";
  };
}

export interface RouteContext {
  source: "reply" | "tool";
  agentId?: string;
  channelId?: string;
  trigger?: string;
  toolName?: string;
}

export interface Decision {
  action: "allow" | "warn" | "block";
  reason: string;
  findings: Finding[];
  results: ScanResult[];
}
