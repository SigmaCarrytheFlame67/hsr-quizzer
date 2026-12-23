"use strict";

const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "_site");
const files = [
  "index.html", "quiz.js", "score.js", "modes.js", "styles.css", "traffic.js",
  "assets/star.svg", "assets/inter-latin.woff2", "assets/inter-license.txt",
];
const letters = ["A", "B", "C", "D"];

function writeJSON(name, data) {
  fs.writeFileSync(path.join(output, "rounds", name), JSON.stringify(data), { flag: "wx" });
}

function build(bankPath) {
  const source = fs.readFileSync(bankPath, "utf8");
  const bank = vm.runInNewContext(source + "\n;questions", {}, { timeout: 5000 });
  if (!Array.isArray(bank) || !bank.length) throw new Error();

  const ids = bank.map(q => {
    if (!q.topic || !q.prompt || !q.explanation || !letters.includes(q.answer) ||
        !letters.every(letter => q.choices[letter] != null)) throw new Error();
    return createHash("sha256").update(JSON.stringify(q)).digest("hex");
  });
  if (new Set(ids).size !== ids.length) throw new Error();

  const existing = fs.lstatSync(output, { throwIfNoEntry: false });
  if (existing && (!existing.isDirectory() || fs.readdirSync(output).length)) {
    console.error("Build requires an empty or absent _site directory.");
    process.exitCode = 1;
    return;
  }
  if (!existing) fs.mkdirSync(output);
  fs.mkdirSync(path.join(output, "assets"));
  fs.mkdirSync(path.join(output, "rounds"));
  for (const file of files) {
    fs.copyFileSync(path.join(root, file), path.join(output, file), fs.constants.COPYFILE_EXCL);
  }

  bank.forEach((q, i) => {
    const id = ids[i];
    const { topic, prompt, choices, labels, layout, formulas, kitContext } = q;
    writeJSON(id + ".json", { topic, prompt, choices, labels, layout, formulas, kitContext });
    fs.mkdirSync(path.join(output, "rounds", id));
    const { answer, explanation, sources } = q;
    for (const letter of letters) {
      writeJSON(path.join(id, letter + ".json"), { answer, explanation, sources });
    }
  });
  writeJSON("index.json", ids);
}

if (process.argv.length !== 3) {
  console.error("Usage: node tools/build.cjs <path/to/private/questions.js>");
  process.exitCode = 1;
} else {
  try {
    build(process.argv[2]);
  } catch {
    // A VM error can include a line of private source in its stack trace.
    console.error("Build failed. Check the question bank, public files and output directory.");
    process.exitCode = 1;
  }
}
