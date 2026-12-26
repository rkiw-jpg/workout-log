/* App logic. You don't need to edit this file; the workouts are in plan.js. */
"use strict";

const STORE_KEY = "workoutLog.v1";
const STEP = 5; // lb added or removed by the + and - buttons

const screen = document.getElementById("screen");
const backButton = document.getElementById("back");
const nav = document.getElementById("nav");
const saveBar = document.getElementById("savebar");
const saveButton = document.getElementById("save");
const statusLine = document.getElementById("status");
const cheerBox = document.getElementById("cheer");

/* ---------- Saved data ----------
   logs:   one entry per day per date, e.g. logs["2026-01-31|day-1"]
   drafts: typed but not yet saved, e.g. drafts["day-1"]["back-squat"]
   extras: cardio and rest by date, e.g. extras["2026-01-31"].cardio
   Each log also keeps the day's name and exercises as they were that day.
*/
let data = load();
let currentDayId = null;
let view = "days"; // which screen is showing
let goBack = () => {};
let updateWaiting = false; // a newer copy of the app has been downloaded

function load() {
  const empty = { logs: {}, drafts: {}, extras: {}, openDay: null };
  let raw = null;
  try {
    raw = localStorage.getItem(STORE_KEY);
    return raw ? Object.assign(empty, JSON.parse(raw)) : empty;
  } catch (error) {
    // Keep a copy of unreadable data so it is never overwritten.
    try { if (raw) localStorage.setItem(STORE_KEY + ".backup", raw); } catch (e) {}
    return empty;
  }
}

function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    statusLine.textContent = "Couldn't save on this phone. Is Private Browsing on?";
    return false;
  }
}

/* ---------- Helpers ---------- */

// The date on her phone (not UTC, so late-night workouts get the right day).
function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function niceDate(text) {
  if (text === today()) return "today";
  const [y, m, d] = text.split("-").map(Number);
  const options = { weekday: "short", month: "short", day: "numeric" };
  if (y !== new Date().getFullYear()) options.year = "numeric";
  return new Date(y, m - 1, d).toLocaleDateString("en-US", options);
}

// Accepts "45", "47.5" or "47,5". Returns null if blank or not a weight.
function parseWeight(text) {
  const clean = String(text).trim().replace(",", ".");
  if (!/^(\d+\.?\d*|\.\d+)$/.test(clean)) return null;
  const number = Math.round(Number(clean) * 100) / 100;
  return number <= 2000 ? number : null;
}

function todaysLog(dayId) {
  return data.logs[today() + "|" + dayId];
}

// Most recent saved weight, not counting today's entry for the open day.
function lastTime(exerciseId, dayId) {
  const skip = today() + "|" + dayId;
  let best = null;
  for (const [key, log] of Object.entries(data.logs)) {
    if (key === skip || log.weights[exerciseId] === undefined) continue;
    if (!best || log.date > best.date ||
        (log.date === best.date && log.savedAt > best.savedAt)) {
      best = { date: log.date, savedAt: log.savedAt, weight: log.weights[exerciseId] };
    }
  }
  return best;
}

// What the box should show: unsaved typing first, then today's saved weight.
function boxValue(dayId, exerciseId) {
  const draft = data.drafts[dayId];
  if (draft && draft[exerciseId] !== undefined) return draft[exerciseId];
  const log = todaysLog(dayId);
  if (log && log.weights[exerciseId] !== undefined) return String(log.weights[exerciseId]);
  return "";
}

function setDraft(dayId, exerciseId, value) {
  if (!data.drafts[dayId]) data.drafts[dayId] = {};
  data.drafts[dayId][exerciseId] = value;
  statusLine.textContent = "Not saved yet";
  persist();
}

// The two-tone heading at the top of each screen.
function heading(small, big) {
  return el("h1", {}, el("em", {}, small), big);
}

// Builds an element. Text is set safely, so names can contain any character.
function el(tag, props, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

// Catches common mistakes in plan.js.
function planProblem() {
  const dayIds = new Set();
  for (const day of PLAN) {
    if (!day.id || dayIds.has(day.id)) return "Two days share an id, or one has none.";
    dayIds.add(day.id);
    const ids = new Set();
    for (const exercise of day.exercises) {
      if (!exercise.id || ids.has(exercise.id)) {
        return "Check the exercise ids in " + day.name + ": one is missing or repeated.";
      }
      ids.add(exercise.id);
    }
  }
  return null;
}

/* ---------- Keeping old workouts as they were ---------- */

// A copy of a day's exercises as plan.js has them right now.
function snapshot(day) {
  return day.exercises.map(({ id, name, sets, reps }) => ({ id, name, sets, reps }));
}

// The exercises to show for a saved workout, including any with a weight
// that the copy doesn't list.
function loggedExercises(log) {
  const list = (log.exercises || []).slice();
  for (const id of Object.keys(log.weights)) {
    if (!list.some((e) => e.id === id)) list.push({ id, name: exerciseName(id, log) });
  }
  return list;
}

// Workouts saved by the older app have no copy yet, so make one now, before
// plan.js changes again. Returns true if anything was added.
function freezeLogs(target) {
  let added = false;
  for (const log of Object.values(target.logs)) {
    if (log.exercises) continue;
    const day = PLAN.find((d) => d.id === log.dayId);
    const names = log.names || {};
    log.dayName = log.dayName || (day ? day.name : "Old workout");
    log.exercises = day
      ? snapshot(day).map((e) => Object.assign(e, { name: names[e.id] || e.name }))
      : Object.keys(log.weights).map((id) => ({ id, name: names[id] || exerciseName(id) }));
    added = true;
  }
  return added;
}

function targetText(exercise) {
  if (!exercise.sets) return "";
  return exercise.sets + " sets × " + String(exercise.reps).replace(/^([\d-]+)(.*)$/, "$1 reps$2");
}

/* ---------- Screens ---------- */

function showHeader(title, subtitle, back) {
  hideCheer();
  nav.hidden = false;
  document.getElementById("nav-title").textContent = title;
  document.getElementById("nav-subtitle").textContent = subtitle;
  goBack = back;
}

function setSaveBar(show) {
  saveBar.hidden = !show;
  document.body.classList.toggle("has-savebar", show);
}

// The Today screen.
function showDays() {
  if (updateWaiting) return location.reload();
  currentDayId = null;
  data.openDay = null;
  persist();
  view = "days";
  hideCheer();
  nav.hidden = true;
  setSaveBar(false);

  const now = today();
  const info = dayInfo(now);
  const link = (title, open) => {
    const button = el("button", { type: "button", className: "card glass link" }, title);
    button.addEventListener("click", open);
    return button;
  };
  const summary = [
    ...info.lifts.map(([, log]) => ["lift", dayName(log)]),
    ...(info.cardio ? [["cardio", cardioText(info.cardio)]] : []),
    ...(info.rest ? [["rest", "Full rest day"]] : [])
  ];

  screen.replaceChildren(
    heading("Today", new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })),
    el("div", { className: "links" }, link("Calendar", openCalendar), link("Progress", showCharts)),
    el("section", { className: "card glass today-summary" },
      ...(summary.length
        ? summary.map(([kind, text]) => el("p", { className: "with-icon" }, icon(kind), text))
        : [el("p", {}, "Nothing logged yet today")])),
    el("h3", {}, "Lifting"));

  PLAN.forEach((day) => {
    const dates = Object.values(data.logs).filter((l) => l.dayId === day.id).map((l) => l.date).sort();
    let note = dates.length ? "Last done " + niceDate(dates[dates.length - 1]) : "Not done yet";
    if (todaysLog(day.id)) note = "Done today ✓";
    if (Object.keys(data.drafts[day.id] || {}).length) note = "Unsaved weights";

    const button = el("button", { type: "button", className: "card glass day" },
      el("span", {},
        el("strong", {}, day.name),
        el("small", {}, note)),
      el("span", { className: "chevron", ariaHidden: "true" }, "›"));
    button.addEventListener("click", () => showDay(day.id));
    screen.append(button);
  });

  screen.append(backupSection());
  window.scrollTo(0, 0);
}

function showDay(dayId) {
  const day = PLAN.find((d) => d.id === dayId);
  if (!day) return showDays();

  currentDayId = dayId;
  data.openDay = dayId;
  persist();
  view = "day";
  showHeader(
    new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
    "Today", showDays);
  setSaveBar(true);

  screen.replaceChildren(heading("Today's workout", day.name));
  day.exercises.forEach((exercise) => screen.append(exerciseCard(day, exercise)));

  if (data.drafts[dayId]) statusLine.textContent = "Not saved yet";
  else if (todaysLog(dayId)) statusLine.textContent = "Saved today ✓";
  else statusLine.textContent = "";
}

// A weight box with - and + buttons. "fallback" is where an empty box starts.
function weightStepper({ name, value, fallback, onChange = () => {} }) {
  const input = el("input", {
    type: "text",
    inputMode: "decimal", // opens the number keypad with a decimal point
    autocomplete: "off",
    maxLength: 7,
    placeholder: "–",
    value,
    ariaLabel: name + " weight in pounds"
  });
  // Keeps "lb" sitting right next to the number.
  const fit = () => {
    input.style.width = (Math.max(input.value.length, 1) - (/[.,]/.test(input.value) ? 0.4 : 0) + 0.3) + "ch";
    input.classList.toggle("long", input.value.length > 5);
  };
  fit();
  input.addEventListener("input", () => {
    fit();
    onChange(input.value);
  });

  const change = (next) => {
    input.value = String(next);
    fit();
    onChange(input.value);
  };

  const nudge = (direction) => {
    let current = parseWeight(input.value);
    if (current === null && fallback !== undefined) return change(fallback);
    current = current || 0;
    change(Math.max(0, Math.round((current + direction * STEP) * 100) / 100));
  };

  const minus = el("button", { type: "button", className: "round", ariaLabel: "Subtract " + STEP + " pounds" }, "−");
  const plus = el("button", { type: "button", className: "round", ariaLabel: "Add " + STEP + " pounds" }, "+");
  minus.addEventListener("click", () => nudge(-1));
  plus.addEventListener("click", () => nudge(1));

  const row = el("div", { className: "stepper" },
    minus,
    el("label", { className: "value" }, input, el("span", {}, "lb")),
    plus);
  return { row, input, change };
}

function exerciseCard(day, exercise) {
  const last = lastTime(exercise.id, day.id);
  const stepper = weightStepper({
    name: exercise.name,
    value: boxValue(day.id, exercise.id),
    fallback: last ? last.weight : undefined, // the first tap starts from last time
    onChange: (value) => setDraft(day.id, exercise.id, value)
  });

  const same = el("button", { type: "button", className: "same", disabled: !last }, "Same as last time");
  same.addEventListener("click", () => stepper.change(last.weight));

  return el("section", { className: "card glass" },
    el("h2", {}, exercise.name),
    el("p", { className: "target" }, targetText(exercise)),
    el("p", { className: "last" },
      last ? "Last time: " + last.weight + " lb · " + niceDate(last.date) : "No history yet"),
    stepper.row,
    same);
}

/* ---------- New best ---------- */

let cheerTimer = null;

// Exercises where these weights beat everything saved before.
function newBests(day, weights) {
  return day.exercises.filter((exercise) => {
    const earlier = Object.values(data.logs)
      .map((log) => log.weights[exercise.id])
      .filter((w) => w !== undefined);
    return earlier.length && weights[exercise.id] > Math.max(...earlier);
  }).map((exercise) => exercise.name + " " + weights[exercise.id] + " lb");
}

function cheer(bests) {
  hideCheer();
  if (!bests.length) return;
  cheerBox.replaceChildren(
    el("strong", {}, "🎉 New best! Congratulations!"),
    ...bests.map((line) => el("span", {}, line)));
  cheerBox.hidden = false;
  cheerTimer = setTimeout(hideCheer, 6000);
}

function hideCheer() {
  clearTimeout(cheerTimer);
  cheerBox.hidden = true;
}

/* ---------- Saving ---------- */

function save() {
  const day = PLAN.find((d) => d.id === currentDayId);
  if (!day) return;

  const key = today() + "|" + day.id;
  // Start from any entry already saved today, so it is updated, not duplicated.
  const weights = Object.assign({}, data.logs[key] && data.logs[key].weights);
  let filled = 0;

  for (const exercise of day.exercises) {
    const text = boxValue(day.id, exercise.id);
    const number = parseWeight(text);
    if (text.trim() !== "" && number === null) {
      statusLine.textContent = "Check the weight for " + exercise.name + ".";
      return;
    }
    if (number === null) {
      delete weights[exercise.id];
    } else {
      weights[exercise.id] = number;
      filled++;
    }
  }

  if (!filled) {
    statusLine.textContent = "Enter at least one weight first.";
    return;
  }

  const updating = Boolean(data.logs[key]);
  const previousLog = data.logs[key];
  const previousDraft = data.drafts[day.id];
  const bests = newBests(day, weights); // check before today's entry is replaced
  // Names are kept so history still reads well if an exercise leaves the plan.
  const names = Object.assign({}, previousLog && previousLog.names);
  day.exercises.forEach((e) => { names[e.id] = e.name; });
  // Keep the day as it is now, plus anything already saved today that has since left it.
  const exercises = snapshot(day);
  for (const old of (previousLog && previousLog.exercises) || []) {
    if (weights[old.id] !== undefined && !exercises.some((e) => e.id === old.id)) exercises.push(old);
  }
  data.logs[key] = { date: today(), dayId: day.id, dayName: day.name, exercises, savedAt: Date.now(), weights, names };
  const previousExtra = data.extras[today()];
  if (previousExtra && previousExtra.rest) {
    // She lifted, so today is no longer a rest day.
    if (previousExtra.cardio) data.extras[today()] = Object.assign({}, previousExtra, { rest: false });
    else delete data.extras[today()];
  }
  delete data.drafts[day.id];

  if (!persist()) {
    // Nothing was written, so put things back the way they were.
    if (previousLog) data.logs[key] = previousLog; else delete data.logs[key];
    data.drafts[day.id] = previousDraft;
    if (previousExtra) data.extras[today()] = previousExtra;
    return;
  }
  showDay(day.id);
  statusLine.textContent = updating ? "Today's workout updated ✓" : "Saved ✓";
  cheer(bests);
}

/* ---------- Start ---------- */

backButton.addEventListener("click", () => goBack());
cheerBox.addEventListener("click", hideCheer);
saveButton.addEventListener("click", save);

// If she comes back on a new day, refresh the dates.
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  // Progress screens are left alone so half-finished fixes aren't lost.
  if (view === "day") showDay(currentDayId);
  else if (view === "days") showDays();
});

const problem = planProblem();
if (problem) {
  screen.replaceChildren(el("p", { className: "message" }, "There's a problem in plan.js. " + problem));
} else {
  if (freezeLogs(data)) persist();
  if (data.openDay) showDay(data.openDay); else showDays();
}

// Ask the phone not to clear the saved history.
if (navigator.storage && navigator.storage.persist) navigator.storage.persist();

// Lets the app open with no signal at the gym, and fetches your updates
// (needs https or localhost).
if ("serviceWorker" in navigator) {
  const checkForUpdate = () => navigator.serviceWorker.ready
    .then((registration) => registration.active.postMessage("check"));

  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data !== "updated") return;
    // Typed weights are already saved, so reloading is safe on these screens.
    // Otherwise wait until she goes back to the day list.
    const typing = document.activeElement && document.activeElement.tagName === "INPUT";
    if ((view === "days" || view === "day") && !typing) location.reload();
    else updateWaiting = true;
  });
  navigator.serviceWorker.startMessages();

  navigator.serviceWorker.register("sw.js").then(checkForUpdate).catch(() => {});
  window.addEventListener("online", checkForUpdate);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkForUpdate();
  });
}
