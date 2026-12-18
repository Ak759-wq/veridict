import { prompt } from "../../prompts/extract";
import { Fault, Packet } from "../schemas";
import { validate, Extraction } from "./schema";
import { local } from "./local";
export type Provider = (packet: Packet) => Promise<Extraction>;
export const openrouter: Provider = async (packet) => {
  const key = process.env.OPENROUTER_API_KEY;
  if (!key || (process.env.AI_PROVIDER || "openrouter") !== "openrouter")
    throw new Fault(
      "Free-form analysis requires OPENROUTER_API_KEY on the server. Try a bundled case.",
      503,
    );
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(24000),
        body: JSON.stringify({
          model: process.env.AI_MODEL || "openai/gpt-4.1-mini",
          temperature: 0,
          response_format: { type: "json_object" },
          provider: { require_parameters: true },
          messages: [
            { role: "system", content: prompt },
            { role: "user", content: JSON.stringify(packet) },
          ],
        }),
      });
      if (r.ok)
        return validate(
          packet,
          JSON.parse((await r.json()).choices[0].message.content),
        );
      if (r.status < 500 && r.status !== 429)
        throw new Fault(
          "OpenRouter rejected this request. Check credentials, credits and model.",
          502,
        );
      if (i)
        throw new Fault(
          "OpenRouter unavailable. Retry later.",
          r.status === 429 ? 429 : 502,
        );
    } catch (e) {
      if (e instanceof Fault) throw e;
      if (i)
        throw new Fault("OpenRouter timed out or returned invalid JSON", 502);
    }
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
  throw new Fault("Extraction failed", 502);
};
export async function extract(p: Packet, provider: Provider = openrouter) {
  const x = local(p);
  return x
    ? { data: validate(p, x), source: "Local rules" }
    : { data: await provider(p), source: "OpenRouter" };
}
