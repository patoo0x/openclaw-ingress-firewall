import { spawn } from "node:child_process";
import type { Finding, ScanResult, Verdict } from "../types";

interface CommandRunOptions {
  command: string;
  args?: string[];
  timeoutMs?: number;
  stdin?: string;
}

function toVerdict(value: unknown): Verdict {
  if (value === "CLEAN" || value === "WARN" || value === "BLOCK" || value === "ERROR") {
    return value;
  }
  return "ERROR";
}

function normalizeFindings(value: unknown, source: string): Finding[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((row) => {
      if (!row || typeof row !== "object") return null;
      const obj = row as Record<string, unknown>;
      const type = String(obj.type ?? "UNKNOWN");
      const severity = String(obj.severity ?? "LOW").toUpperCase() as Finding["severity"];
      const description = String(obj.description ?? obj.detail ?? "No description");
      return { type, severity, description, source, detail: obj } as Finding;
    })
    .filter(Boolean) as Finding[];
}

export async function runCommandScanner(
  scannerName: string,
  target: string,
  options: CommandRunOptions
): Promise<ScanResult> {
  return new Promise<ScanResult>((resolve) => {
    const child = spawn(options.command, options.args ?? [], {
      stdio: ["pipe", "pipe", "pipe"]
    });

    let stdout = "";
    let stderr = "";
    let done = false;

    const timeout = setTimeout(() => {
      if (done) return;
      done = true;
      child.kill("SIGKILL");
      resolve({
        target,
        scanner: scannerName,
        verdict: "ERROR",
        findings: [],
        summary: `Scanner timeout after ${options.timeoutMs ?? 0}ms`,
        error: "timeout"
      });
    }, options.timeoutMs ?? 3000);

    child.stdout.on("data", (d) => {
      stdout += String(d);
    });
    child.stderr.on("data", (d) => {
      stderr += String(d);
    });

    child.on("error", (err) => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      resolve({
        target,
        scanner: scannerName,
        verdict: "ERROR",
        findings: [],
        summary: `Scanner process error: ${String(err)}`,
        error: String(err)
      });
    });

    child.on("close", () => {
      if (done) return;
      done = true;
      clearTimeout(timeout);
      try {
        const parsed = JSON.parse(stdout || "{}");
        resolve({
          target,
          scanner: scannerName,
          verdict: toVerdict(parsed.verdict),
          findings: normalizeFindings(parsed.findings, scannerName),
          summary: typeof parsed.summary === "string" ? parsed.summary : undefined,
          error: stderr || undefined
        });
      } catch {
        resolve({
          target,
          scanner: scannerName,
          verdict: "ERROR",
          findings: [],
          summary: "Scanner did not return valid JSON.",
          error: stderr || stdout
        });
      }
    });

    if (options.stdin) {
      child.stdin.write(options.stdin);
    }
    child.stdin.end();
  });
}
