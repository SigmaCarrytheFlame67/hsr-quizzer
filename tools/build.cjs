"use strict";

const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const output = path.join(root, "_site");
const api = process.env.QUIZ_API || "";
const local = /^http:\/\/127\.0\.0\.1:\d+$/.test(api) && !process.env.GITHUB_ACTIONS;
if (!local && !/^https:\/\/hsr-quizzer-grading\.[a-z0-9-]+\.workers\.dev$/.test(api)) {
  throw new Error("Set QUIZ_API to the grading Worker's HTTPS origin without a trailing slash.");
}

// Never merge with old builds. In particular, Pages must not contain rounds/.
if (fs.existsSync(output) && fs.readdirSync(output).length) {
  throw new Error("Build requires an empty or absent _site directory.");
}
fs.mkdirSync(path.join(output, "assets"), { recursive: true });
const assets = [
  "quiz.js", "score.js", "styles.css", "traffic.js",
  "assets/star.svg", "assets/inter-latin.woff2", "assets/inter-license.txt"
];
for (const name of assets) {
  fs.copyFileSync(path.join(root, name), path.join(output, name), fs.constants.COPYFILE_EXCL);
}
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
if (!html.includes('data-api="__QUIZ_API__"')) throw new Error("Missing API placeholder.");
fs.writeFileSync(path.join(output, "index.html"), html.replace("__QUIZ_API__", api), { flag: "wx" });
