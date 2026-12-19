import { it, expect, vi } from "vitest";
import saved from "../final/preflight.json";
import { corpus, variant, variants } from "../final/corpus";
import { metrics } from "../final/metrics";
import { handle } from "../../lib/handler";
import { validateModel } from "../../lib/ai/schema";
import { resolve } from "../../lib/engine/authority";
import { verify } from "../../lib/engine/verifier";
import { evaluate } from "../../lib/engine/decision";
import { answer } from "../../lib/schemas";
it("scores captured production results including a missing answer", () => {
  const fs = corpus("calibration");
  const results = saved.map((r, i) => metrics(fs[i], r));
  expect(results.map((r) => r.total)).toEqual([100, 100, 0]);
  expect(results[0]).toMatchObject({
    kinds: 5,
    target: 5,
    missed: ["D10 dates"],
    gold: { sufficient: true, removable: [] },
  });
  expect(results[1]).toMatchObject({
    gold: { sufficient: true, removable: [] },
  });
  expect(saved[1].status).toBe("200 application/json");
  expect(answer.parse(saved[1].data)).toEqual(saved[1].data);
  const captured = saved[0].data;
  const wire = {
    student: captured.student,
    drive: captured.drive,
    records: captured.records,
  };
  const replay = validateModel(fs[0].packet, wire);
  expect(replay.records.find((d) => d.id === "D10")?.until).toBe("2026-06-01");
  const c = resolve(replay);
  expect(verify(c, evaluate(c))).toEqual(captured.answer);
});
it("keeps raw benchmark requests offline without credentials", async () => {
  const mock = vi
    .spyOn(globalThis, "fetch")
    .mockRejectedValue(new Error("unexpected network attempt"));
  try {
    const packets = [
      ...corpus().map((f) => f.packet),
      ...variants.flatMap(([n]) =>
        ["paraphrase", "shuffle"].map((mode) => variant(n, mode)),
      ),
      ...corpus("fresh").map((f) => f.packet),
    ];
    for (const p of packets) {
      const r = await handle(
        new Request("http://localhost/api/context-war", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(p),
        }),
      );
      expect(r.status).toBe(503);
      expect(answer.safeParse(await r.json()).success).toBe(false);
    }
    expect(mock).not.toHaveBeenCalled();
  } finally {
    mock.mockRestore();
  }
});
