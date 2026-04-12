import { access } from "node:fs/promises";
import { constants as fsConstants } from "node:fs";
import path from "node:path";
import type { FirewallConfig, RouteContext, ScanResult } from "../types";
import { runCommandScanner } from "./commandScanner";
import { scanTextLocally } from "./localText";

export interface ScanInput {
  textCandidates: string[];
  fileCandidates: string[];
  route: RouteContext;
}

async function canReadFile(filePath: string): Promise<boolean> {
  try {
    await access(filePath, fsConstants.R_OK);
    return true;
  } catch {
    return false;
  }
}

function unique<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

export async function runScans(cfg: FirewallConfig, input: ScanInput): Promise<ScanResult[]> {
  const results: ScanResult[] = [];
  const scanners = cfg.scanners ?? {};

  if (scanners.localText?.enabled !== false) {
    for (const text of unique(input.textCandidates).filter(Boolean)) {
      results.push(scanTextLocally(text, "text"));
    }
  }

  const stegCfg = scanners.stegSanitizer;
  if (stegCfg?.enabled && stegCfg.scriptPath) {
    const command = stegCfg.command ?? "python3";
    for (const filePath of unique(input.fileCandidates)) {
      if (!(await canReadFile(filePath))) continue;
      results.push(
        await runCommandScanner("steg-sanitizer", filePath, {
          command,
          args: [stegCfg.scriptPath, filePath],
          timeoutMs: stegCfg.timeoutMs ?? 5000
        })
      );
    }

    for (const text of unique(input.textCandidates).filter(Boolean)) {
      results.push(
        await runCommandScanner("steg-sanitizer", "text", {
          command,
          args: [stegCfg.scriptPath, text, "--text"],
          timeoutMs: stegCfg.timeoutMs ?? 5000
        })
      );
    }
  }

  for (const external of scanners.external ?? []) {
    if (!external.enabled) continue;
    const mode = external.mode ?? "auto";

    const scanText = mode === "text" || mode === "auto";
    const scanFile = mode === "file" || mode === "auto";

    if (scanText) {
      for (const text of unique(input.textCandidates).filter(Boolean)) {
        results.push(
          await runCommandScanner(`external:${external.command}`, "text", {
            command: external.command,
            args: external.args,
            timeoutMs: external.timeoutMs ?? 3000,
            stdin: text
          })
        );
      }
    }

    if (scanFile) {
      for (const filePath of unique(input.fileCandidates)) {
        if (!(await canReadFile(filePath))) continue;
        results.push(
          await runCommandScanner(`external:${external.command}`, path.basename(filePath), {
            command: external.command,
            args: [...(external.args ?? []), filePath],
            timeoutMs: external.timeoutMs ?? 3000
          })
        );
      }
    }
  }

  return results;
}
