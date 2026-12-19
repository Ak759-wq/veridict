import { createHash } from "node:crypto";
import { analyze } from "./engine";
import type { Answer, Packet } from "./schemas";

const pending = new Map<string, Promise<Answer>>();
const completed = new Map<string, { value: Answer; expires: number }>();

// Only the verified wire answer survives completion. Never log the digest or inputs.
export async function judge(packet: Packet): Promise<Answer> {
  const key = createHash("sha256")
    .update(
      JSON.stringify([
        packet,
        process.env.AI_PROVIDER,
        process.env.AI_MODEL,
        process.env.OPENROUTER_API_KEY,
        process.env.OPENROUTER_KEY,
      ]),
    )
    .digest("hex");
  const now = Date.now();
  for (const [id, entry] of completed)
    if (entry.expires <= now) completed.delete(id);
  const hit = completed.get(key);
  if (hit) return hit.value;
  const existing = pending.get(key);
  if (existing) return existing;

  const task = analyze(packet).then((report) => report.answer);
  // Under pressure bypass coalescing instead of refusing independent submissions.
  if (pending.size >= 64) return task;
  pending.set(key, task);
  try {
    const value = await task;
    if (completed.size >= 128) completed.delete(completed.keys().next().value!);
    completed.set(key, { value, expires: Date.now() + 60_000 });
    return value;
  } finally {
    pending.delete(key);
  }
}
