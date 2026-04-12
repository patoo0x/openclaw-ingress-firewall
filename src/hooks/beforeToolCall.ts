import type { FirewallConfig, RouteContext } from "../types";
import { decide, resolveRoutePolicy } from "../policy";
import { runScans } from "../scanners";
import { extractLikelyFilePaths, extractStringsDeep } from "../utils";

interface HookApi {
  logger: {
    debug: (msg: string) => void;
    info: (msg: string) => void;
    warn: (msg: string) => void;
    error: (msg: string) => void;
  };
  on: (hookName: string, handler: (...args: any[]) => any) => void;
}

export function registerBeforeToolCall(api: HookApi, cfg: FirewallConfig): void {
  api.logger.info("ingress-firewall: before_tool_call enforcement enabled");

  api.on("before_tool_call", async (event, ctx) => {
    if (cfg.enabled === false) return;

    const toolName = typeof event?.toolName === "string" ? event.toolName : "";
    const riskyTools = cfg.riskyTools ?? ["web_fetch", "browser", "pdf", "image", "read"];
    if (!riskyTools.includes(toolName)) return;

    const rawStrings = extractStringsDeep(event?.params, cfg.maxExtractedStrings ?? 20);
    const textCandidates = rawStrings
      .filter((s) => s.length <= (cfg.maxScanChars ?? 4000))
      .slice(0, cfg.maxExtractedStrings ?? 20);
    const fileCandidates = extractLikelyFilePaths(rawStrings);

    if (!textCandidates.length && !fileCandidates.length) return;

    const routeCtx: RouteContext = {
      source: "tool",
      agentId: ctx?.agentId,
      channelId: ctx?.channelId,
      trigger: ctx?.trigger,
      toolName
    };

    const route = resolveRoutePolicy(cfg, routeCtx);
    const results = await runScans(cfg, {
      route: routeCtx,
      textCandidates,
      fileCandidates
    });
    const decision = decide(cfg, route, results, `tool:${toolName}`);

    if (decision.action === "block") {
      api.logger.warn(
        `ingress-firewall: blocked tool call (tool=${toolName}, route=${route.id}, findings=${decision.findings.length}, reason=${decision.reason})`
      );
      return {
        block: true,
        blockReason: `Ingress firewall blocked ${toolName}: ${decision.reason}`
      };
    }

    if (decision.action === "warn") {
      api.logger.warn(
        `ingress-firewall: warning on tool call (tool=${toolName}, route=${route.id}, findings=${decision.findings.length}, reason=${decision.reason})`
      );
    }

    return;
  });
}
