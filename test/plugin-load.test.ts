import { describe, expect, it } from "vitest";
import plugin from "../src/index";

describe("ingress-firewall plugin", () => {
  it("exports plugin metadata", () => {
    expect(plugin).toBeTruthy();
    expect((plugin as { id?: string }).id).toBe("ingress-firewall");
  });
});
