// Terminal questions for the admin scripts. Hidden answers are never echoed, stored or printed.
// Questions go to stderr, so stdout stays clean (admin:hash prints only the hash there).

// Asks a question; with hidden: true, typing is not shown.
export function ask(question, { hidden = false } = {}) {
  const { stdin, stderr } = process;
  if (!stdin.isTTY) return readPipedLine();
  return new Promise((resolve) => {
    stderr.write(question);
    let value = "";
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\r" || ch === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          stderr.write("\n");
          return resolve(value);
        }
        if (ch === "\u0003") {
          stderr.write("\nCancelled.\n");
          process.exit(1);
        }
        if (ch === "\u007f" || ch === "\b") {
          if (value && !hidden) stderr.write("\b \b");
          value = value.slice(0, -1);
        } else if (ch >= " ") {
          value += ch;
          if (!hidden) stderr.write(ch);
        }
      }
    };
    stdin.on("data", onData);
  });
}

// Without a terminal (piped input, used only for automated checks): one line per question.
let pipedLines;
async function readPipedLine() {
  if (!pipedLines) {
    let data = "";
    for await (const chunk of process.stdin) data += chunk;
    pipedLines = data.split(/\r?\n/);
  }
  return pipedLines.shift() ?? "";
}
