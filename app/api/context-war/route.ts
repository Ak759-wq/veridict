import { handle } from "@/lib/handler";
export const maxDuration = 60;
export function POST(request: Request) {
  return handle(request, false);
}
