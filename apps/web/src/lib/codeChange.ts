/**
 * Short notes about the candidate's code for a voice agent that thinks for
 * itself. Everything sent to the agent stays in its memory for the whole
 * call, so most notes carry only the lines that changed; a full copy resets
 * its picture now and then.
 */

const MAX_CODE = 6000;
/** Past this many changed lines, a full copy is clearer than a change. */
const MAX_CHANGED_LINES = 30;

function numbered(lines: string[], from = 1): string {
  const width = String(from + lines.length - 1).length;
  return lines.map((line, i) => `${String(from + i).padStart(width)}  ${line}`).join("\n");
}

/** The whole file, with line numbers. */
export function fullCopy(code: string): string {
  const clipped = code.length > MAX_CODE ? `${code.slice(0, MAX_CODE)}\n… (cut)` : code;
  return code.trim()
    ? `<candidate_code note="full current copy">\n${numbered(clipped.split("\n"))}\n</candidate_code>`
    : "<candidate_code>(empty)</candidate_code>";
}

/**
 * What changed between two versions, as one block of removed and added
 * lines. Returns null when a full copy would be clearer.
 */
export function describeChange(before: string, after: string): string | null {
  const a = before.split("\n");
  const b = after.split("\n");
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a[a.length - 1 - end] === b[b.length - 1 - end]) end++;
  const removed = a.slice(start, a.length - end);
  const added = b.slice(start, b.length - end);
  if (removed.length + added.length > MAX_CHANGED_LINES) return null;
  const body = [
    ...removed.map((line) => `- ${line}`),
    ...(added.length ? numbered(added, start + 1).split("\n").map((line) => `+ ${line}`) : []),
  ];
  return `<code_change at_line="${start + 1}" file_lines="${b.length}">\n${body.join("\n")}\n</code_change>`;
}
