import assert from "node:assert/strict";
const origin = process.argv[2] || "http://localhost:3001";
const packet = {
  case_id: "case_001",
  question: "Is Asha eligible for the Nexa placement drive?",
  documents: [
    "Final policy: CGPA must be at least 7.0 and active backlogs must be zero.",
    "Draft policy: minimum CGPA is 7.5.",
    "Asha's official CGPA is 7.2.",
    "Asha has zero active backlogs.",
  ].map((text, i) => ({ id: "D" + [1, 2, 3, 5][i], text })),
};
async function post(body, status = 200, path = "context-war") {
  const r = await fetch(origin + "/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  assert.equal(r.status, status);
  return await r.json();
}
const expected = { decision: "eligible", evidence: ["D1", "D3", "D5"] };
assert.deepEqual(await post(packet), expected);
assert.deepEqual((await post(packet, 200, "analyze")).answer, expected);
await post(
  { ...packet, documents: [...packet.documents, ...packet.documents] },
  400,
);
const full = {
  ...packet,
  documents: [
    ...packet.documents,
    ...Array.from({ length: 26 }, (_, i) => ({
      id: "N" + i,
      text: "Campus notice: Room " + i + " is reserved.",
    })),
  ],
};
assert.deepEqual(await post(full), expected);
console.log(origin, expected, "demo, detailed, duplicate and full packet OK");
