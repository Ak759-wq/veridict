import { it, expect } from "vitest";
import { openrouter } from "../../lib/ai/provider";
import { demo } from "../../lib/demo";
import { analyze } from "../../lib/engine";
it.skipIf(!process.env.LIVE_TEST || !process.env.OPENROUTER_API_KEY)(
  "live free-form extraction",
  async () => {
    const report = await analyze(
      { ...demo, question: "Can Asha participate in Nexa's placement drive?" },
      openrouter,
    );
    expect(report.answer).toEqual({
      decision: "eligible",
      evidence: ["D1", "D3", "D5"],
    });
  },
  60000,
);
