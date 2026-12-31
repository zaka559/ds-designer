/** The tool could not work: exit code 2. Mistakes in a design are not errors, they are part of an answer. */
export class ToolError extends Error {}

export interface Answer {
  json: Record<string, unknown>;
  text: string;
  /** 0 = fine, 1 = the design has problems, 2 = the tool could not work. */
  code?: 0 | 1 | 2;
}

export function print(answer: Answer, asJson: boolean): void {
  const text = asJson ? JSON.stringify({ format: 1, ...answer.json }) : answer.text;
  (answer.code === 2 && !asJson ? process.stderr : process.stdout).write(`${text}\n`);
  process.exitCode = answer.code ?? 0;
}
