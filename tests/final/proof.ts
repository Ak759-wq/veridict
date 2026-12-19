import type { Answer } from "../../lib/schemas";
import { evaluate } from "../../lib/engine/decision";
import { replay } from "../../lib/engine/verifier";
import type { Context } from "../../lib/engine/authority";
// Keep full-packet scope, conflicts, and replacement edges. For unknown,
// null alone is vacuous. Require a complete uncertainty witness as well.
export function ablate(c: Context, answer: Answer) {
  const truth =
    answer.decision === "eligible"
      ? true
      : answer.decision === "ineligible"
        ? false
        : null;
  const full = evaluate(c);
  function supports(ids: string[]) {
    if (replay(c, ids) !== truth) return false;
    if (truth !== null) return true;
    return (
      ["UNKNOWN", "CONFLICT"].includes(full.state) &&
      full.proofs.some((p) => p.length > 0 && p.every((id) => ids.includes(id)))
    );
  }
  return {
    sufficient: supports(answer.evidence),
    removable: answer.evidence.filter((id) =>
      supports(answer.evidence.filter((d) => d !== id)),
    ),
  };
}
