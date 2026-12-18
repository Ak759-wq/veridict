export const demo = {
  case_id: "case_001",
  question: "Is Asha eligible for the Nexa placement drive?",
  documents: [
    "Final policy: CGPA must be at least 7.0 and active backlogs must be zero.",
    "Draft policy: minimum CGPA is 7.5.",
    "Asha's official CGPA is 7.2.",
    "Asha has zero active backlogs.",
  ].map((text, i) => ({ id: "D" + [1, 2, 3, 5][i], text })),
};
export const sample = {
  ...demo,
  documents: [
    ...demo.documents,
    { id: "D4", text: "Student message: My CGPA is above 8." },
    { id: "D6", text: "Mira's official CGPA is 6.2." },
    { id: "D7", text: "Rumour: The cutoff changed." },
    { id: "D8", text: "Asha has 2 historical backlogs." },
    ...Array.from({ length: 22 }, (_, i) => ({
      id: "D" + (i + 9),
      text: "Campus notice: Room " + (201 + i) + " is reserved.",
    })),
  ].sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })),
};
