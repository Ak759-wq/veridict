import { handle } from "@/lib/handler";
export const maxDuration = 60;
export function POST(request: Request) {
  return handle(request, true);
}
import { configured } from "@/lib/ai/provider";
export function GET() {
  return Response.json(
    { configured: configured() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
