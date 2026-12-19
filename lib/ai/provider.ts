import { prompt } from "../../prompts/extract";
import { Fault, Packet } from "../schemas";
import { validate, validateModel, Extraction } from "./schema";
import { local } from "./local";
export type Provider = (p: Packet) => Promise<Extraction>;
function runtimeKey() {
  return (
    process.env.OPENROUTER_API_KEY?.trim() || process.env.OPENROUTER_KEY?.trim()
  );
}
export function configured() {
  return (
    (process.env.AI_PROVIDER || "openrouter").trim().toLowerCase() ===
      "openrouter" && Boolean(runtimeKey())
  );
}
export const openrouter: Provider = async (packet) => {
  if (!configured())
    throw new Fault(
      "OpenRouter is not configured. Set AI_PROVIDER to openrouter and add OPENROUTER_API_KEY on the server.",
      503,
    );
  const request = {
    model: process.env.AI_MODEL?.trim() || "openai/gpt-4.1-mini",
    temperature: 0,
    max_tokens: Math.min(12000, 1000 + packet.documents.length * 220),
    response_format: { type: "json_object" },
    provider: { require_parameters: true },
    messages: [
      { role: "system", content: prompt },
      { role: "user", content: JSON.stringify(packet) },
    ],
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    let delay = 600;
    try {
      const response = await fetch(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          redirect: "error",
          cache: "no-store",
          headers: {
            Authorization: "Bearer " + runtimeKey(),
            "Content-Type": "application/json",
          },
          signal: AbortSignal.timeout(24000),
          body: JSON.stringify(request),
        },
      );
      if (response.ok) {
        const json = await response.json();
        const content = json?.choices?.[0]?.message?.content;
        try {
          const reason = json?.choices?.[0]?.finish_reason;
          if (
            typeof content !== "string" ||
            json.error ||
            (reason != null && reason !== "stop")
          )
            throw new Fault("Missing structured model output", 502);
          return validateModel(packet, JSON.parse(content));
        } catch (error) {
          if (attempt) throw error;
          request.messages.push({
            role: "system",
            content:
              "The previous output failed validation. Re-extract the full input. Include all " +
              packet.documents.length +
              " IDs exactly once across records and irrelevantIds, in input order within each list. Return valid JSON only. No excerpts.",
          });
          continue;
        }
      }
      if (
        response.status === 429 ||
        response.status >= 500 ||
        response.status === 408
      ) {
        const header = response.headers.get("retry-after")?.trim();
        const retry = !header
          ? 0
          : /^\d+$/.test(header)
            ? Number(header)
            : (Date.parse(header) - Date.now()) / 1000;
        if (attempt || retry > 4)
          throw new Fault(
            "OpenRouter unavailable. Retry later.",
            response.status === 429 ? 429 : 502,
          );
        if (retry > 0) delay = Math.max(delay, retry * 1000);
      } else
        throw new Fault(
          response.status === 401
            ? "OpenRouter rejected the API key (401)."
            : response.status === 402
              ? "OpenRouter reported insufficient credits or a spending limit (402)."
              : response.status === 403
                ? "OpenRouter blocked this request (403)."
                : response.status === 404
                  ? "OpenRouter has no available route for this model and settings (404)."
                  : `OpenRouter rejected the request (${response.status}).`,
          502,
        );
    } catch (e) {
      if (e instanceof Fault) throw e;
      if (attempt)
        throw e instanceof Error && e.name === "TimeoutError"
          ? new Fault("OpenRouter timed out", 504)
          : new Fault("OpenRouter connection or JSON response failed", 502);
    }
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
  throw new Fault("Extraction failed", 502);
};
export async function extract(p: Packet, provider?: Provider) {
  // The offline grammar is available only on an unconfigured server.
  if (
    !provider &&
    !runtimeKey() &&
    (process.env.AI_PROVIDER || "openrouter").toLowerCase() === "openrouter"
  ) {
    const parsed = local(p);
    if (parsed) return { data: validate(p, parsed), source: "Offline parser" };
  }
  return { data: await (provider ?? openrouter)(p), source: "OpenRouter" };
}
