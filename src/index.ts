import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { normalizeConfig } from "./policy";
import { registerBeforeAgentReply } from "./hooks/beforeAgentReply";
import { registerBeforeToolCall } from "./hooks/beforeToolCall";

const configSchema: any = {
  type: "object",
  additionalProperties: false,
  properties: {
    enabled: { type: "boolean", default: true },
    warnOnly: { type: "boolean", default: false },
    maxScanChars: { type: "integer", minimum: 128, maximum: 20000, default: 4000 },
    maxExtractedStrings: { type: "integer", minimum: 1, maximum: 200, default: 20 },
    blockMessage: { type: "string" },
    riskyTools: { type: "array", items: { type: "string" } },
    scanners: {
      type: "object",
      additionalProperties: false,
      properties: {
        localText: {
          type: "object",
          properties: {
            enabled: { type: "boolean", default: true }
          }
        },
        stegSanitizer: {
          type: "object",
          properties: {
            enabled: { type: "boolean", default: false },
            command: { type: "string", default: "python3" },
            scriptPath: { type: "string" },
            timeoutMs: { type: "integer", minimum: 100, maximum: 120000, default: 5000 }
          }
        },
        external: {
          type: "array",
          items: {
            type: "object",
            required: ["command"],
            properties: {
              enabled: { type: "boolean", default: true },
              command: { type: "string" },
              args: { type: "array", items: { type: "string" } },
              timeoutMs: { type: "integer", minimum: 100, maximum: 120000, default: 3000 },
              mode: { type: "string", enum: ["text", "file", "auto"], default: "auto" }
            }
          }
        }
      }
    },
    routes: {
      type: "array",
      items: {
        type: "object",
        required: ["id"],
        properties: {
          id: { type: "string" },
          enabled: { type: "boolean", default: true },
          match: {
            type: "object",
            properties: {
              source: { type: "string", enum: ["reply", "tool"] },
              agentId: {
                oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }]
              },
              channelId: {
                oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }]
              },
              trigger: {
                oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }]
              },
              toolName: {
                oneOf: [{ type: "string" }, { type: "array", items: { type: "string" } }]
              }
            }
          },
          warnAt: { type: "string", enum: ["LOW", "WARNING", "MEDIUM", "HIGH", "CRITICAL"] },
          blockAt: { type: "string", enum: ["LOW", "WARNING", "MEDIUM", "HIGH", "CRITICAL"] },
          onScannerError: { type: "string", enum: ["warn", "block"] }
        }
      }
    },
    fallback: {
      type: "object",
      properties: {
        warnAt: { type: "string", enum: ["LOW", "WARNING", "MEDIUM", "HIGH", "CRITICAL"] },
        blockAt: { type: "string", enum: ["LOW", "WARNING", "MEDIUM", "HIGH", "CRITICAL"] },
        onScannerError: { type: "string", enum: ["warn", "block"] }
      }
    }
  }
} as const;

export default definePluginEntry({
  id: "ingress-firewall",
  name: "Ingress Firewall",
  description: "Policy-driven inbound middleware guardrails for OpenClaw",
  configSchema,
  register(api) {
    const cfg = normalizeConfig(api.pluginConfig);

    api.logger.info(
      `ingress-firewall: loaded (enabled=${String(cfg.enabled)}, routes=${String(cfg.routes?.length ?? 0)})`
    );

    registerBeforeAgentReply(api as unknown as Parameters<typeof registerBeforeAgentReply>[0], cfg);
    registerBeforeToolCall(api as unknown as Parameters<typeof registerBeforeToolCall>[0], cfg);
  }
});
