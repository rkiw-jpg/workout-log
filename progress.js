/* The Progress screen: charts, history, and fixing past workouts.
   You don't need to edit this file. */
"use strict";

/* ---------- Looking things up ---------- */

// Every saved workout, newest first.
function allWorkouts() {
  return Object.entries(data.logs)
    .map(([key, log]) => ({ key, log }))
    .sort((a, b) => b.log.date.localeCompare(a.log.date) || b.log.savedAt - a.log.savedAt);
}

// The name it had that day. Without a workout, the name in plan.js.
function exerciseName(id, log) {
  const then = log && log.exercises && log.exercises.find((e) => e.id === id);
  if (then) return then.name;
  for (const day of PLAN) {
    const found = day.exercises.find((e) => e.id === id);
    if (found) return found.name;
  }
  return (log && log.names && log.names[id]) || "Removed exercise";
}

function dayName(log) {
  if (log.dayName) return log.dayName;
  const day = PLAN.find((d) => d.id === log.dayId);
  return day ? day.name : "Old workout";
}

// One point per date for an exercise, oldest first.
function historyOf(id) {
  const byDate = {};
  for (const log of Object.values(data.logs)) {
    const weight = log.weights[id];
    if (weight !== undefined && !(byDate[log.date] >= weight)) byDate[log.date] = weight;
  }
  return Object.keys(byDate).sort().map((date) => ({ date, weight: byDate[date] }));
}

function shortDate(text) {
  const [y, m, d] = text.split("-").map(Number);
  const options = { month: "short", day: "numeric" };
  if (y !== new Date().getFullYear()) options.year = "2-digit";
  return new Date(y, m - 1, d).toLocaleDateString("en-US", options);
}

/* ---------- Progress screen ---------- */

function tabs(active) {
  const tab = (name, label, open) => {
    const button = el("button", { type: "button", className: "tab", ariaPressed: String(name === active) }, label);
    button.addEventListener("click", open);
    return button;
  };
  return el("div", { className: "tabs glass" },
    tab("charts", "Charts", showCharts),
    tab("history", "History", showHistory));
}

function openProgressScreen(active) {
  view = active;
  currentDayId = null;
  data.openDay = null;
  persist();
  showHeader("Workout log", "Today", showDays);
  setSaveBar(false);
  screen.replaceChildren(heading("Your", "Progress"), tabs(active));
  window.scrollTo(0, 0);
}

// The Charts tab lists the days. Tapping one opens that day's charts.
function showCharts() {
  openProgressScreen("charts");
  PLAN.forEach((day) => {
    const button = el("button", { type: "button", className: "card glass day" },
      el("span", {},
        el("strong", {}, day.name),
        el("small", {}, day.exercises.length + (day.exercises.length === 1 ? " exercise" : " exercises"))),
      el("span", { className: "chevron", ariaHidden: "true" }, "›"));
    button.addEventListener("click", () => showDayCharts(day));
    screen.append(button);
  });
}

function showDayCharts(day) {
  view = "progress";
  showHeader("Progress", "All charts", showCharts);
  screen.replaceChildren(heading("Progress for", day.name));
  day.exercises.forEach((exercise) => screen.append(chartCard(exercise)));
  window.scrollTo(0, 0);
}

function chartCard(exercise) {
  const points = historyOf(exercise.id);
  const card = el("section", { className: "card glass" }, el("h2", {}, exercise.name));
  if (!points.length) {
    card.append(el("p", { className: "last" }, "No workouts logged yet"));
    return card;
  }

  const best = Math.max(...points.map((p) => p.weight));
  const change = Math.round((points[points.length - 1].weight - points[0].weight) * 100) / 100;
  const stat = (label, value) => el("div", {}, el("small", {}, label), el("strong", {}, value));

  const caption = el("p", { className: "caption" });
  card.append(
    el("div", { className: "stats" },
      stat("Best", best + " lb"),
      stat("Since first workout",
        points.length < 2 ? "Just started" : (change > 0 ? "+" : change < 0 ? "−" : "") + Math.abs(change) + " lb")),
    lineChart(exercise.name, points, caption),
    caption);
  return card;
}

// A small line chart. Tap or drag on it to read any workout.
function lineChart(name, points, caption) {
  const W = 320, H = 150, left = 8, right = 278, top = 12, bottom = 122;
  const svgNode = (tag, attrs, text) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const weights = points.map((p) => p.weight);
  let low = Math.min(...weights), high = Math.max(...weights);
  if (low === high) { low = Math.max(0, low - 5); high += 5; }

  // Dates are spaced by real time, so a long break looks like a long break.
  const time = (p) => Date.parse(p.date);
  const start = time(points[0]), span = time(points[points.length - 1]) - start;
  const x = (p) => span ? left + ((time(p) - start) / span) * (right - left) : (left + right) / 2;
  const y = (weight) => bottom - ((weight - low) / (high - low)) * (bottom - top);

  const svg = svgNode("svg", {
    viewBox: "0 0 " + W + " " + H, class: "chart", role: "img",
    "aria-label": name + " weight over time, from " + points[0].weight + " to " +
      points[points.length - 1].weight + " pounds"
  });

  for (const value of [low, high]) {
    svg.append(
      svgNode("line", { x1: left, x2: right, y1: y(value), y2: y(value), class: "grid" }),
      svgNode("text", { x: W, y: y(value) + 4, "text-anchor": "end" }, value));
  }
  if (span) {
    svg.append(
      svgNode("text", { x: left, y: H - 4 }, shortDate(points[0].date)),
      svgNode("text", { x: right, y: H - 4, "text-anchor": "end" }, shortDate(points[points.length - 1].date)));
  } else {
    svg.append(svgNode("text", { x: x(points[0]), y: H - 4, "text-anchor": "middle" }, shortDate(points[0].date)));
  }

  svg.append(svgNode("polyline", { class: "line", points: points.map((p) => x(p) + "," + y(p.weight)).join(" ") }));
  // With lots of workouts, dots would merge together, so only draw a few.
  if (points.length <= 20) {
    for (const p of points) svg.append(svgNode("circle", { cx: x(p), cy: y(p.weight), r: 4, class: "dot" }));
  }
  const marker = svgNode("circle", { r: 6, class: "dot" });
  svg.append(marker);

  const select = (p) => {
    marker.setAttribute("cx", x(p));
    marker.setAttribute("cy", y(p.weight));
    caption.textContent = p.weight + " lb · " + niceDate(p.date);
  };
  const pick = (event) => {
    const box = svg.getBoundingClientRect();
    const at = ((event.clientX - box.left) / box.width) * W;
    select(points.reduce((a, b) => (Math.abs(x(b) - at) < Math.abs(x(a) - at) ? b : a)));
  };
  svg.addEventListener("pointerdown", pick);
  svg.addEventListener("pointermove", pick);
  select(points[points.length - 1]);
  return svg;
}

/* ---------- History ---------- */

function showHistory() {
  openProgressScreen("history");
  const workouts = allWorkouts();
  if (!workouts.length) {
    screen.append(el("p", { className: "message" }, "No saved workouts yet."));
    return;
  }

  for (const { key, log } of workouts) {
    const list = el("ul", {});
    for (const [id, weight] of Object.entries(log.weights)) {
      list.append(el("li", {}, el("span", {}, exerciseName(id, log)), el("span", {}, weight + " lb")));
    }
    const edit = el("button", { type: "button", className: "same" }, "Edit");
    edit.addEventListener("click", () => showEdit(key));
    const remove = el("button", { type: "button", className: "same danger" }, "Delete");
    remove.addEventListener("click", () => deleteWorkout(key));

    screen.append(el("section", { className: "card glass entry" },
      el("h2", {}, dayName(log)),
      el("p", { className: "last" }, niceDate(log.date)),
      list,
      el("div", { className: "actions" }, edit, remove)));
  }
}

function deleteWorkout(key, back = showHistory) {
  const log = data.logs[key];
  if (!log) return back();
  if (!confirm("Delete " + dayName(log) + " from " + niceDate(log.date) + "? This can't be undone.")) return;
  delete data.logs[key];
  if (!persist()) {
    data.logs[key] = log;
    alert("Couldn't delete on this phone.");
  }
  back();
}

/* ---------- Fixing or adding one workout ---------- */

// "fresh" is an empty workout, used when adding one for a past date.
function showEdit(key, back = showHistory, fresh) {
  const log = data.logs[key] || fresh;
  if (!log) return back();
  const adding = !data.logs[key];
  view = "edit";
  showHeader(adding ? "Add a workout" : "Fix a workout", niceDate(log.date), back);

  const boxes = new Map();
  screen.replaceChildren(heading(adding ? "Add" : "Edit", dayName(log)));
  for (const exercise of loggedExercises(log)) {
    const id = exercise.id;
    const stepper = weightStepper({
      name: exercise.name,
      value: log.weights[id] === undefined ? "" : String(log.weights[id])
    });
    boxes.set(id, stepper.input);
    screen.append(el("section", { className: "card glass" },
      el("h2", {}, exercise.name),
      el("p", { className: "target" }, targetText(exercise)),
      stepper.row));
  }

  const message = el("p", { className: "form-message", role: "status" });
  const keep = el("button", { type: "button", className: "save" }, adding ? "Save workout" : "Save changes");
  keep.addEventListener("click", () => saveEdit(key, log, boxes, message, back));
  screen.append(message, keep);
  if (!adding) {
    const remove = el("button", { type: "button", className: "same danger" }, "Delete workout");
    remove.addEventListener("click", () => deleteWorkout(key, back));
    screen.append(remove);
  }
  window.scrollTo(0, 0);
}

function saveEdit(key, old, boxes, message, back) {
  const adding = !data.logs[key];
  const weights = {};
  const changed = [];

  for (const [id, input] of boxes) {
    const number = parseWeight(input.value);
    if (input.value.trim() !== "" && number === null) {
      message.textContent = "Check the weight for " + exerciseName(id, old) + ".";
      return;
    }
    if (number !== null) weights[id] = number;
    if ((number === null ? undefined : number) !== old.weights[id]) changed.push(id);
  }
  if (!Object.keys(weights).length) {
    message.textContent = adding ? "Enter at least one weight first." : "To remove every weight, use Delete workout.";
    return;
  }

  const bests = adding ? newBests(old, weights) : [];
  const previousExtra = data.extras[old.date];
  data.logs[key] = Object.assign({ savedAt: Date.now() }, old, { weights });
  if (previousExtra && previousExtra.rest) {
    if (previousExtra.cardio) data.extras[old.date] = Object.assign({}, previousExtra, { rest: false });
    else delete data.extras[old.date];
  }
  // Otherwise older unsaved typing would cover up the fix on today's screen.
  const draft = old.date === today() && data.drafts[old.dayId];
  if (draft) {
    changed.forEach((id) => delete draft[id]);
    if (!Object.keys(draft).length) delete data.drafts[old.dayId];
  }
  if (!persist()) {
    if (adding) delete data.logs[key]; else data.logs[key] = old;
    if (previousExtra) data.extras[old.date] = previousExtra;
    message.textContent = "Couldn't save on this phone.";
    return;
  }
  back();
  cheer(bests);
}
