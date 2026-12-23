"use strict";

const byId = id => document.getElementById(id);
const letters = ["A", "B", "C", "D"];
const shortcuts = letters.map(letter => letter.toLowerCase());
const help = byId("instructions");
const modes = byId("modes");
const main = document.querySelector("main");

const api = document.currentScript.dataset.api;
let mode;
let session;
let total;
let score;
let attempts;
let currentQuestion;
let nextQuestion;
let pending = false;

// A failed request can be retried without changing the selected answer or score.
async function request(path, payload, message, onReady) {
  pending = true;
  main.inert = true;
  const status = byId("request");
  const retry = byId("retry-load");
  const restart = byId("restart");
  retry.hidden = restart.hidden = true;
  byId("request-status").textContent = message;
  const delay = setTimeout(() => { status.hidden = false; }, 350);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let data;
  try {
    const res = await fetch(api + path, {
      method: "POST", signal: controller.signal, cache: "no-store",
      credentials: "omit", referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (res.status === 409 || res.status === 410) {
      status.hidden = restart.hidden = false;
      byId("request-status").textContent = res.status === 410
        ? "This attempt expired or the questions changed. Start a new quiz."
        : "This round is locked. Start a new quiz.";
      restart.focus();
      return;
    }
    if (!res.ok) throw new Error("Round unavailable");
    data = await res.json();
  } catch {
    status.hidden = retry.hidden = restart.hidden = false;
    byId("request-status").textContent = "Couldn’t reach the quiz server. Check your connection and try again.";
    retry.onclick = () => request(path, payload, message, onReady);
    retry.focus();
    return;
  } finally {
    clearTimeout(delay);
    clearTimeout(timeout);
  }
  retry.onclick = null;
  status.hidden = true;
  pending = false;
  main.inert = false;
  onReady(data);
}

byId("restart").addEventListener("click", () => location.reload());

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(svg.namespaceURI, "use");
  use.setAttribute("href", "#i-" + name);
  svg.append(use);
  return svg;
}

// Render emphasis and line breaks without turning question text into HTML.
function renderPrompt(target, text) {
  const lines = text.split("\n");
  target.classList.toggle("multiline", lines.length > 1);
  target.replaceChildren(...lines.map(line => {
    const row = element("span");
    const parts = line.split(/\*\*([^*]+)\*\*/g);
    row.append(...parts.map((part, i) => i % 2 ? element("em", "", part) : part));
    return row;
  }));
}

function choiceText(question, letter) {
  const value = question.choices[letter];
  const formula = question.formulas?.[letter];
  if (formula) {
    return value + " " + formula.replaceAll("|", "").replace(/\[([^/]+)\/([^\]]+)\]/g, "($1 divided by $2)");
  }
  return question.labels
    ? question.labels.map((label, i) => label + " — " + value[i]).join(" · ")
    : value;
}

// Brackets mark fractions. A vertical bar marks a safe break for narrow screens.
function renderFormula(formula) {
  const math = element("span", "formula");
  for (const chunk of formula.split("|")) {
    const term = element("span", "term");
    for (const text of chunk.split(/(\[[^\]]+\])/)) {
      if (text.startsWith("[")) {
        const [top, bottom] = text.slice(1, -1).split("/");
        const fraction = element("span", "fraction");
        fraction.append(element("span", "", top), element("span", "", bottom));
        term.append(fraction);
      } else {
        term.append(text);
      }
    }
    math.append(term);
  }
  return math;
}

function sources(question) {
  return (question.sources ?? []).map(({ label, url }) => {
    const link = element("a", "source", label);
    if (url.startsWith("https://")) link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  });
}

function kitContext(text, id) {
  const box = element("div", "kit-context");
  const button = element("button");
  const label = element("span", "", "Show kit context");
  const note = element("p", "", text);
  note.id = id;
  note.hidden = true;
  button.type = "button";
  button.setAttribute("aria-controls", id);
  button.setAttribute("aria-expanded", "false");
  button.append(label, icon("expand"));
  button.addEventListener("click", () => {
    note.hidden = !note.hidden;
    button.setAttribute("aria-expanded", String(!note.hidden));
    label.textContent = note.hidden ? "Show kit context" : "Hide kit context";
  });
  box.append(button, note);
  return box;
}

function choiceButton(question, letter) {
  const button = element("button", "choice");
  button.dataset.letter = letter;
  button.setAttribute("aria-keyshortcuts", letter);
  button.setAttribute("aria-label", letter + ". " + choiceText(question, letter));
  button.append(element("kbd", "key", letter));
  const value = question.choices[letter];
  if (question.labels) {
    const lines = element("span", "lines");
    question.labels.forEach((label, i) => {
      const line = element("span", "line");
      line.append(element("span", "label", label), element("strong", "", value[i]));
      lines.append(line);
    });
    button.append(lines);
  } else {
    const content = element("span", "plain", value);
    const formula = question.formulas?.[letter];
    if (formula) content.append(renderFormula(formula));
    button.append(content);
  }
  button.addEventListener("click", () => answer(letter));
  return button;
}

function renderProgress() {
  byId("score").textContent = score + " correct";
  const history = byId("history");
  history.hidden = total < 2;
  if (history.hidden) return;
  history.replaceChildren(...Array.from({ length: total }, (_, i) => {
    const entry = attempts[i];
    const status = entry ? entry.correct ? "correct" : "missed" : "unanswered";
    const mark = element("span", status);
    mark.title = "Round " + (i + 1) + " — " + status;
    mark.setAttribute("role", "img");
    mark.setAttribute("aria-label", mark.title);
    return mark;
  }));
}

function renderQuestion(question) {
  currentQuestion = question;
  nextQuestion = null;
  byId("round").hidden = false;
  byId("results").hidden = true;
  byId("feedback").hidden = true;
  byId("current").textContent = attempts.length + 1;
  byId("total").textContent = total;
  byId("topic").textContent = question.topic;
  byId("round").classList.toggle("list", question.layout === "list" || question.prompt.includes("\n"));
  renderPrompt(byId("prompt"), question.prompt);
  byId("round").querySelector(".kit-context")?.remove();
  if (question.kitContext) byId("prompt").after(kitContext(question.kitContext, "round-note"));
  byId("choices").replaceChildren(...letters.map(letter => choiceButton(question, letter)));
  renderProgress();
  byId("prompt").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function start(path, payload) {
  if (pending) return;
  modes.hidden = byId("results").hidden = true;
  byId("review").replaceChildren();
  request(path, payload, "Loading question…", data => {
    session = data.session;
    total = data.total;
    score = 0;
    attempts = [];
    renderQuestion(data.question);
  });
}

function play(selectedMode) {
  if (pending) return;
  mode = selectedMode;
  start("/start", { mode });
}

function chooseMode() {
  if (!byId("round").hidden && attempts.length &&
      !window.confirm("Return to the mode picker? This will clear your current attempt.")) return;
  byId("round").hidden = true;
  byId("results").hidden = true;
  session = currentQuestion = nextQuestion = null;
  attempts = [];
  byId("review").replaceChildren();
  modes.hidden = false;
  byId("mode-title").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

function answer(letter) {
  if (pending || byId("round").hidden || !byId("feedback").hidden) return;
  for (const button of byId("choices").children) {
    button.disabled = true;
    button.classList.toggle("pending", button.dataset.letter === letter);
  }
  request("/answer", { session, round: attempts.length + 1, letter }, "Checking answer…", result => {
    const { answer, explanation, sources, correct } = result;
    score = result.score;
    nextQuestion = result.next;
    showResult(letter, { ...currentQuestion, answer, explanation, sources }, correct);
  });
}

function showResult(letter, question, correct) {
  attempts.push({ question, letter, correct });

  for (const button of byId("choices").children) {
    const key = button.dataset.letter;
    const right = key === question.answer;
    const picked = key === letter;
    button.classList.remove("pending");
    if (right || picked) {
      button.classList.add(right ? "right" : "wrong");
      button.append(icon(right ? "check" : "close"));
      const info = (picked ? "Your choice. " : "") + (right ? "Correct." : "Incorrect.");
      button.setAttribute("aria-label", button.getAttribute("aria-label") + ". " + info);
    }
  }
  renderProgress();
  byId("outcome").textContent = correct ? "Correct!" : "Incorrect. " + question.answer + " is correct.";
  byId("outcome").className = correct ? "correct" : "missed";
  byId("explanation").textContent = question.explanation;
  byId("sources").replaceChildren(...sources(question));
  byId("continue").textContent = attempts.length === total ? "See results" : "Next question";
  const feedback = byId("feedback");
  feedback.hidden = false;
  byId("next").focus({ preventScroll: true });
  if (feedback.getBoundingClientRect().bottom > innerHeight - 12) {
    feedback.scrollIntoView({ block: "nearest" });
  }
}

function reviewEntry({ question, letter, correct }, index) {
  const entry = element("details");
  entry.open = total === 1;
  const summary = element("summary");
  const badge = element("span", correct ? "correct" : "missed");
  badge.append(icon(correct ? "correct" : "close"));
  const questionText = element("span");
  renderPrompt(questionText, question.prompt);
  const status = correct ? "Correct. " : "Incorrect. ";
  summary.append(badge, element("span", "sr-only", "Round " + (index + 1) + ". " + status), questionText);
  entry.append(summary);
  const details = element("div", "review-detail");
  if (question.kitContext) details.append(kitContext(question.kitContext, "review-note-" + index));
  if (!correct) {
    details.append(element("p", "missed", "You chose " + letter + " · " + choiceText(question, letter)));
  }
  details.append(element("p", "correct", "Correct answer " + question.answer + " · " + choiceText(question, question.answer)));
  details.append(element("p", "", question.explanation), ...sources(question));
  entry.append(details);
  return entry;
}

function advance() {
  if (pending) return;
  if (attempts.length < total) {
    renderQuestion(nextQuestion);
    return;
  }
  byId("round").hidden = true;
  byId("results").hidden = false;
  const { percent, title } = quizResult(score, total);
  byId("rank-name").textContent = title;
  byId("final-score").textContent = score + " / " + total + " correct";
  byId("result-percent").textContent = percent + "%";
  byId("retry").hidden = score === total;
  byId("review").replaceChildren(...attempts.map(reviewEntry));
  byId("result-title").focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

const modeKeys = new Map();
for (const button of modes.querySelectorAll(".mode-option")) {
  modeKeys.set(button.getAttribute("aria-keyshortcuts"), button.id);
  button.addEventListener("click", () => play(button.id));
}
byId("back-to-modes").addEventListener("click", chooseMode);
byId("change-mode").addEventListener("click", chooseMode);
byId("next").addEventListener("click", advance);
byId("again").addEventListener("click", () => play(mode));
byId("retry").addEventListener("click", () => start("/retry", { session }));
byId("help").addEventListener("click", () => help.showModal());

help.addEventListener("click", event => {
  if (event.target === help) help.close();
});

document.addEventListener("keydown", event => {
  if (pending || help.open || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
  const key = event.key.toLowerCase();
  if (!modes.hidden && modeKeys.has(key)) {
    event.preventDefault();
    if (!event.repeat) play(modeKeys.get(key));
    return;
  }
  if (shortcuts.includes(key) && !byId("round").hidden) {
    event.preventDefault();
    if (!event.repeat) answer(key.toUpperCase());
    return;
  }
  if (key !== " " && key !== "enter") return;
  if (event.repeat) {
    event.preventDefault();
    return;
  }
  // Preserve native activation of focused controls, including summaries in the review.
  if (event.target.closest("a, button, summary")) return;
  if (!modes.hidden && key === "enter") {
    event.preventDefault();
    play("quick");
  } else if (!byId("results").hidden && key === "enter") {
    event.preventDefault();
    play(mode);
  } else if (!byId("feedback").hidden && !byId("round").hidden) {
    event.preventDefault();
    advance();
  }
});

modes.hidden = false;
