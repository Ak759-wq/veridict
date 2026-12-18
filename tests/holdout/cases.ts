import { change } from "../../lib/evaluation/cases";
import type { Fixture } from "../../lib/evaluation/score";
export const holdout: Fixture[] = [
  {
    packet: change({
      D3: "Asha's official CGPA is 5.1.",
      D5: "",
      D9: "Official correction to D3: Asha's CGPA is 7.6.",
    }),
    expected: "insufficient_info",
    accepted: [["D1"]],
  },
  {
    packet: change({
      D1: "Final policy: CGPA must be at least 7.2 or active backlogs must be zero.",
      D5: "Asha has 1 active backlog.",
      D9: "Official correction to D5: Asha's active backlogs are 0.",
    }),
    expected: "eligible",
    accepted: [
      ["D1", "D3"],
      ["D1", "D9"],
    ],
  },
  {
    packet: change({
      D3: "Asha's official CGPA is 2.0.",
      D9: "Official correction to D6: Mira's CGPA is 9.0.",
    }),
    expected: "ineligible",
    accepted: [["D1", "D3"]],
  },
  {
    packet: change({
      D9: "Official record: Asha has CGPA 6.8 and 1 active backlog.",
    }),
    expected: "insufficient_info",
    accepted: [
      ["D1", "D3", "D9"],
      ["D1", "D5", "D9"],
    ],
  },
];
