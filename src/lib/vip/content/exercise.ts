// A runnable Go exercise beside a lesson. The definition lives in the private
// repo (exercise/<page>.json) and names files; the code itself is read from the
// lesson, from the block that follows a line "`path/to/file.go`:", so the two
// cannot drift apart. Pure functions, shared by server and tests.

export type ExerciseFile = { name: string; code: string; editable: boolean };
export type Exercise = { title: string; tasks: string[]; files: ExerciseFile[] };

const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((s) => typeof s === "string");

/** The Go block introduced by "`path`:" in a lesson, or null. */
export function lessonFile(body: string, path: string): string | null {
  const lines = body.replace(/\r/g, "").split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith(`\`${path}\``)) continue;
    let j = i + 1;
    while (j < lines.length && lines[j].trim() === "") j++;
    if (lines[j] !== "```go") continue;
    const end = lines.indexOf("```", j + 1);
    if (end > j) return `${lines.slice(j + 1, end).join("\n")}\n`;
  }
  return null;
}

/** Null unless the definition is well formed and every file is in the lesson. */
export function parseExercise(data: unknown, body: string): Exercise | null {
  if (!data || typeof data !== "object") return null;
  const { title, files, edit, tasks = [] } = data as Record<string, unknown>;
  if (typeof title !== "string" || !strings(files) || !strings(edit) || !strings(tasks) || files.length === 0) return null;
  const found = files.map((path) => ({ name: path.slice(path.lastIndexOf("/") + 1), code: lessonFile(body, path), editable: edit.includes(path) }));
  if (found.some((f) => f.code === null || !/^[\w-]+\.go$/.test(f.name))) return null;
  return { title, tasks, files: found as ExerciseFile[] };
}
