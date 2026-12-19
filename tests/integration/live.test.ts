import { it, expect } from "vitest";
import { analyze } from "../../lib/engine";
import { local } from "../../lib/ai/local";
import { unseen } from "./unseen";
it.skipIf(
  process.env.LIVE_TEST !== "1" ||
    !(process.env.OPENROUTER_API_KEY || process.env.OPENROUTER_KEY),
)(
  "live unseen packet through runtime extraction",
  async () => {
    const { packet, expected } = unseen();
    expect(local(packet)).toBeUndefined();
    const report = await analyze(packet);
    expect(report.source).toBe("OpenRouter");
    expect(report.answer.decision).toBe("ineligible");
    expect(report.answer.evidence.sort()).toEqual(expected);
  },
  60000,
);
