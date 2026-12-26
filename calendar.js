/* Cardio, rest days and the monthly calendar. You don't need to edit this file. */
"use strict";

const CARDIO_TYPES = ["Walk", "Run", "Bike", "Stairs", "Elliptical", "Other"];

// Fixed drawings, one shape per kind so they can be told apart without color.
const ICONS = {
  lift: '<path d="M7 12h10M6 7v10M18 7v10M3 9v6M21 9v6"/>',
  cardio: '<path d="M12 20S3 15 3 8.8C3 6 5 4 7.5 4c1.9 0 3.5 1 4.5 2.700C13 5 14.600 4 16.500 4 19 4 21 6 21 8.800 21 15 12 20 12 20Z"/>',
  rest: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z"/>'
};
const LABELS = { lift: "Lifting", cardio: "Cardio", rest: "Full rest" };

function icon(kind) {
  const span = el("span", { className: "icon " + kind });
  span.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONS[kind] + "</svg>";
  return span;
}

/* ---------- What happened on a date ---------- */

function dayInfo(date) {
  const lifts = Object.entries(data.logs)
    .filter(([, log]) => log.date === date)
    .sort((a, b) => a[1].savedAt - b[1].savedAt);
  const extra = data.extras[date] || {};
  const cardio = extra.cardio || null;
  // Anything she actually did wins over a rest mark.
  const rest = Boolean(extra.rest) && !lifts.length && !cardio;
  const kinds = [lifts.length && "lift", cardio && "cardio", rest && "rest"].filter(Boolean);
  return { lifts, cardio, rest, kinds };
}

// Changes the cardio or rest entry for a date. Returns false if it can't save.
function setExtra(date, changes) {
  const before = data.extras[date];
  const next = Object.assign({}, before, changes);
  if (next.cardio || next.rest) data.extras[date] = next;
  else delete data.extras[date];
  if (persist()) return true;
  if (before) data.extras[date] = before;
  else delete data.extras[date];
  alert("Couldn't save on this phone.");
  return false;
}

function cardioText(cardio) {
  return (cardio.type || "Cardio") + (cardio.minutes ? " · " + cardio.minutes + " min" : "");
}

function fullDate(date) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
}

/* ---------- Cardio form ----------
   Shown when she taps a date on the calendar. */
function cardioForm(date, onSaved) {
  const saved = (data.extras[date] || {}).cardio;
  const isToday = date === today();
  // Unsaved choices are kept for today's form, like unsaved weights.
  const draft = isToday && data.cardioDraft && data.cardioDraft.date === date ? data.cardioDraft : null;
  const start = draft || saved || {};
  let type = start.type || "";

  const minutes = el("input", {
    type: "text", inputMode: "numeric", maxLength: 3, autocomplete: "off", placeholder: "–",
    value: start.minutes ? String(start.minutes) : "", ariaLabel: "Cardio minutes"
  });
  const message = el("p", { className: "form-message", role: "status" });
  const keepDraft = () => {
    message.textContent = "Not saved yet";
    if (!isToday) return;
    data.cardioDraft = { date, type, minutes: minutes.value };
    persist();
  };
  minutes.addEventListener("input", keepDraft);

  const chips = el("div", { className: "chips" });
  for (const name of CARDIO_TYPES) {
    const chip = el("button", { type: "button", className: "chip", ariaPressed: String(name === type) }, name);
    chip.addEventListener("click", () => {
      type = type === name ? "" : name;
      for (const other of chips.children) other.ariaPressed = String(other.textContent === type);
      keepDraft();
    });
    chips.append(chip);
  }

  const save = el("button", { type: "button", className: "same strong" }, saved ? "Update cardio" : "Save cardio");
  save.addEventListener("click", () => {
    const text = minutes.value.trim();
    if (text && !(/^\d+$/.test(text) && Number(text) > 0)) {
      message.textContent = "Minutes should be a whole number.";
      return;
    }
    if (data.cardioDraft && data.cardioDraft.date === date) delete data.cardioDraft;
    if (setExtra(date, { cardio: { type, minutes: text ? Number(text) : null }, rest: false })) onSaved();
  });

  const card = el("section", { className: "card glass" },
    el("h2", { className: "with-icon" }, icon("cardio"), "Cardio"),
    el("p", { className: "last" }, saved ? "Saved: " + cardioText(saved) : "Type and minutes are optional"),
    chips,
    el("label", { className: "minutes" }, el("span", {}, "Minutes"), minutes),
    save);
  if (saved) {
    const remove = el("button", { type: "button", className: "same danger" }, "Delete cardio");
    remove.addEventListener("click", () => {
      if (confirm("Delete cardio from " + niceDate(date) + "?") && setExtra(date, { cardio: null })) onSaved();
    });
    card.append(remove);
  }
  card.append(message);
  return card;
}

// Mark or remove a full rest day. Hidden if something was done that day.
function restControl(date, onSaved) {
  const info = dayInfo(date);
  if (info.lifts.length || info.cardio) return "";
  const button = el("button", { type: "button", className: "card glass rest-button", ariaPressed: String(info.rest) },
    icon("rest"), info.rest ? "Full rest day ✓ (tap to undo)" : "Mark as full rest day");
  button.addEventListener("click", () => {
    if (setExtra(date, { rest: !info.rest })) onSaved();
  });
  return button;
}

/* ---------- Calendar screen ---------- */

let shownMonth = null; // the first day of the month on screen

function monthStart(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function dateKey(d) {
  const pad = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

function openCalendar() {
  shownMonth = monthStart(new Date());
  showCalendar();
}

function showCalendar() {
  view = "calendar";
  currentDayId = null;
  data.openDay = null;
  persist();
  showHeader("Workout log", "Today", showDays);
  setSaveBar(false);
  if (!shownMonth) shownMonth = monthStart(new Date());

  const year = shownMonth.getFullYear(), month = shownMonth.getMonth();
  const now = today();
  const arrow = (step, label, symbol, disabled) => {
    const button = el("button", { type: "button", className: "chevron", ariaLabel: label, disabled }, symbol);
    button.addEventListener("click", () => {
      shownMonth = new Date(year, month + step, 1);
      showCalendar();
    });
    return button;
  };
  const isThisMonth = dateKey(shownMonth) === dateKey(monthStart(new Date()));

  const grid = el("div", { className: "grid" });
  for (const letter of ["S", "M", "T", "W", "T", "F", "S"]) {
    grid.append(el("span", { className: "weekday", ariaHidden: "true" }, letter));
  }
  for (let i = 0; i < shownMonth.getDay(); i++) grid.append(el("span", {}));

  const length = new Date(year, month + 1, 0).getDate();
  for (let n = 1; n <= length; n++) {
    const date = dateKey(new Date(year, month, n));
    const { kinds } = dayInfo(date);
    const cell = el("button", {
      type: "button",
      className: "date" + (date === now ? " is-today" : ""),
      disabled: date > now, // nothing can be logged in the future
      ariaLabel: fullDate(date) + (kinds.length ? ": " + kinds.map((k) => LABELS[k]).join(" and ") : "")
    }, el("span", {}, String(n)), el("span", { className: "marks" }, ...kinds.map(icon)));
    cell.dataset.date = date;
    cell.addEventListener("click", () => showDate(date));
    grid.append(cell);
  }

  const todayButton = el("button", { type: "button", className: "same" }, "Today");
  todayButton.addEventListener("click", openCalendar);

  screen.replaceChildren(
    heading("Your", "Calendar"),
    el("section", { className: "card glass calendar" },
      el("div", { className: "month" },
        arrow(-1, "Previous month", "‹", false),
        el("h2", {}, shownMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })),
        arrow(1, "Next month", "›", isThisMonth)),
      grid,
      todayButton),
    el("div", { className: "legend card glass" },
      ...["lift", "cardio", "rest"].map((k) => el("span", {}, icon(k), LABELS[k]))));
}

/* ---------- One date ---------- */

function showDate(date) {
  if (date > today()) return showCalendar();
  view = "date";
  showHeader("Calendar", "Back to month", showCalendar);
  const again = () => showDate(date);
  const info = dayInfo(date);
  screen.replaceChildren(heading(date === today() ? "Today" : "Logged on", fullDate(date)));

  if (!info.kinds.length) screen.append(el("p", { className: "message spaced" }, "Nothing logged."));
  if (info.rest) {
    screen.append(el("section", { className: "card glass" },
      el("h2", { className: "with-icon" }, icon("rest"), "Full rest day")));
  }

  for (const [key, log] of info.lifts) {
    const list = el("ul", {});
    for (const exercise of loggedExercises(log)) {
      const weight = log.weights[exercise.id];
      list.append(el("li", {},
        el("span", {}, exercise.name),
        el("span", {}, weight === undefined ? "—" : weight + " lb")));
    }
    const edit = el("button", { type: "button", className: "same" }, "Edit");
    edit.addEventListener("click", () => showEdit(key, again));
    const remove = el("button", { type: "button", className: "same danger" }, "Delete");
    remove.addEventListener("click", () => deleteWorkout(key, again));
    screen.append(el("section", { className: "card glass entry" },
      el("h2", { className: "with-icon" }, icon("lift"), dayName(log)),
      list,
      el("div", { className: "actions" }, edit, remove)));
  }

  // Adding a lifting day she forgot. Today's lifting is logged from the Today
  // screen and shows up here by itself.
  const choices = el("div", { className: "chips" });
  for (const day of PLAN) {
    const key = date + "|" + day.id;
    if (date === today() || data.logs[key]) continue;
    const chip = el("button", { type: "button", className: "chip" }, day.name);
    chip.addEventListener("click", () => showEdit(key, again, {
      date, dayId: day.id, dayName: day.name, exercises: snapshot(day), weights: {}, names: {}
    }));
    choices.append(chip);
  }
  if (choices.children.length) {
    screen.append(el("section", { className: "card glass" },
      el("h2", { className: "with-icon" }, icon("lift"), "Add lifting"),
      choices));
  }

  screen.append(cardioForm(date, again), restControl(date, again));
  window.scrollTo(0, 0);
}
