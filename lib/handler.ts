import { judge } from "./judging";
import { mapped, packet, Fault } from "./schemas";
import { analyze } from "./engine";
export async function handle(request: Request, detail = false) {
  try {
    if (
      request.headers
        .get("content-type")
        ?.split(";")[0]
        .trim()
        .toLowerCase() !== "application/json"
    )
      throw new Fault("Send application/json", 415);
    const reader = request.body?.getReader();
    if (!reader) throw new Fault("Missing JSON", 400);
    const decoder = new TextDecoder();
    let text = "",
      size = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if ((size += value.length) > 128000) {
        await reader.cancel();
        throw new Fault("Packet exceeds 128 KB", 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    const p = packet.safeParse(mapped(JSON.parse(text + decoder.decode())));
    if (!p.success)
      throw new Fault(
        p.error.issues
          .map((i) => i.path.join(".") + " " + i.message)
          .join("; "),
        400,
      );
    const r = detail ? await analyze(p.data) : await judge(p.data);
    return Response.json(r, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (e) {
    const f =
      e instanceof Fault
        ? e
        : e instanceof SyntaxError
          ? new Fault("Invalid JSON", 400)
          : new Fault("Analysis failed", 500);
    return Response.json(
      { error: f.message },
      { status: f.status, headers: { "Cache-Control": "no-store" } },
    );
  }
}
