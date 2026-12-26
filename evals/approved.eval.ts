import { readFileSync } from "node:fs";
import { describe, it } from "vitest";
import { patientSheet } from "@/lib/patient-sheet";
import { extractAndReview } from "./harness";

/**
 * Runs the conversations in TEST_CASES.md, or in CASE_FILE, exactly as approved. Marking is done
 * by reading each result against the expected answer there, so nothing passes
 * just because an assertion was loose.
 */
/** Such as CASES=14,9 to run only some. */
const CHOSEN = process.env.CASES?.split(",");

const CASES = readFileSync(process.env.CASE_FILE ?? "TEST_CASES.md", "utf8")
  .split(/\r?\n## (?=S?\d+\. )/)
  .slice(1)
  .map((section) => {
    const lines = section.split(/\r?\n/);
    return {
      title: lines[0],
      // No line breaks, because a real recording doesn't show who is speaking.
      transcript: lines.filter((line) => line.startsWith("> ")).map((line) => line.slice(2)).join(" "),
    };
  })
  .filter(({ title }) => !CHOSEN || CHOSEN.includes(title.split(".")[0]));

describe.concurrent("approved cases", () => {
  it.each(CASES)("$title", async ({ title, transcript }) => {
    const id = title.split(".")[0].padStart(2, "0");
    const { note, questions, mentions } = await extractAndReview("gpt-6.2-sol", `approved-${id}`, transcript);
    const value = (item: { value: string } | null) => item?.value ?? "-";
    const list = (items: { value: string }[]) => items.map(value).join(" ; ");
    console.log(
      [
        `@@${id} ${title}`,
        ...note.medicines.map((m) => `RX ${m.name.value}${m.nameUncertain ? " (unsure)" : ""} | str ${value(m.strength)} | form ${value(m.form)} | amt ${value(m.amount)} | freq ${value(m.frequency)} | dur ${value(m.duration)} | time ${value(m.timing)} | prn ${value(m.asNeeded)} | inst ${value(m.instructions)}`),
        `CUR ${note.currentMedicines.map((m) => `${m.value} [${m.action}] ${value(m.details)}`).join(" ; ")}`,
        `ALG ${note.allergies.map((a) => `${a.value} [${a.status}/${a.person}${a.disputed ? "/disputed" : ""}] ${value(a.reaction)}`).join(" ; ")}`,
        `SYM ${note.symptoms.map((s) => `${s.status === "absent" ? "NO " : ""}${s.value} (${value(s.duration)})`).join(" ; ")}`,
        `PT ${list(note.patientDetails)} | GRP ${note.careGroups.map((g) => g.group).join()} | HX ${list(note.history)} | FHX ${list(note.familyHistory)}`,
        `VIT ${list(note.vitals)} | EX ${list(note.examination)} | RES ${list(note.testResults)} | DX ${note.diagnoses.map((d) => `${d.value} [${d.certainty}]`).join(" ; ")}`,
        `TESTS ${list(note.testsOrdered)} | ADV ${list(note.advice)} | FU ${value(note.followUp)} | URGENT ${value(note.urgentAction)}`,
        ...questions.map((q) => `Q ${q.kind}: ${q.title} [${q.detail}]`),
        `ALSO ${mentions.join(" ; ")}`,
        `HI ${patientSheet(note, "hi").medicines.map((m) => `${m.name}: ${m.lines.join(", ")}`).join(" || ")}`,
      ].join("\n"),
    );
  });
});
