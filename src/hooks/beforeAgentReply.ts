import type { FirewallConfig, RouteContext } from "../types";
import { blockedReplyMessage, decide, resolveRoutePolicy } from "../policy";
import { runScans } from "../scanners";

interface HookApi {
  logger: {
    debug: (msg: string) => void;
    info: (msg: string) => void;
    warn: (msg: string) => void;
    error: (msg: string) => void;
  };
  on: (hookName: string, handler: (...args: any[]) => any) => void;
}

export function registerBeforeAgentReply(api: HookApi, cfg: FirewallConfig): void {
  api.logger.info("ingress-firewall: before_agent_reply enforcement enabled");

  api.on("before_agent_reply", async (event, ctx) => {
    if (cfg.enabled === false) return;

    const rawBody = typeof event?.cleanedBody === "string" ? event.cleanedBody : "";
    if (!rawBody.trim()) return;

    const maxScanChars = cfg.maxScanChars ?? 4000;
    const text = rawBody.slice(0, maxScanChars);

    const routeCtx: RouteContext = {
      source: "reply",
      agentId: ctx?.agentId,
      channelId: ctx?.channelId,
      trigger: ctx?.trigger
    };

    const route = resolveRoutePolicy(cfg, routeCtx);
    const results = await runScans(cfg, {
      route: routeCtx,
      textCandidates: [text],
      fileCandidates: []
    });

    const decision = decide(cfg, route, results, "inbound message");

    if (decision.action === "block") {
      api.logger.warn(
        `ingress-firewall: blocked inbound message (route=${route.id}, findings=${decision.findings.length}, reason=${decision.reason})`
      );

      return {
        handled: true,
        reply: {
          text: blockedReplyMessage(cfg, decision.reason)
        }
      };
    }

    if (decision.action === "warn") {
      api.logger.warn(
        `ingress-firewall: warning on inbound message (route=${route.id}, findings=${decision.findings.length}, reason=${decision.reason})`
      );
    }

    return;
  });
}
