/* Backup and restore. You don't need to edit this file. */
"use strict";

function backupSection() {
  const message = el("p", { className: "form-message", role: "status" });

  const save = el("button", { type: "button", className: "same" }, "Back up");
  save.addEventListener("click", () => exportBackup(message));

  // The real file picker is hidden; the button opens it.
  const picker = el("input", { type: "file", id: "restore-file", hidden: true });
  picker.addEventListener("change", () => {
    if (picker.files[0]) restoreBackup(picker.files[0], message);
    picker.value = ""; // lets her pick the same file again
  });
  const restore = el("button", { type: "button", className: "same" }, "Restore");
  restore.addEventListener("click", () => picker.click());

  return el("section", { className: "card glass backup" },
    el("h2", {}, "Backup"),
    el("p", { className: "last" },
      data.lastBackup ? "Last backup: " + niceDate(data.lastBackup) : "Not backed up yet"),
    el("div", { className: "actions" }, save, restore),
    picker, message);
}

async function exportBackup(message) {
  const contents = JSON.stringify(
    { app: "workout-log", version: 2, logs: data.logs, extras: data.extras, drafts: data.drafts }, null, 2);
  const file = new File([contents], "workout-backup-" + today() + ".json", { type: "application/json" });

  try {
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] }); // the iPhone share sheet
    } else {
      // Computers without a share sheet download the file instead.
      const link = el("a", { href: URL.createObjectURL(file), download: file.name });
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }
  } catch (error) {
    if (error.name !== "AbortError") message.textContent = "The backup didn't work. Please try again.";
    return; // she closed the share sheet, or it failed
  }
  data.lastBackup = today();
  persist();
  showDays();
}

// Checks every value, so a wrong or damaged file can't break the app.
function readBackup(text) {
  const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  const file = JSON.parse(text);
  if (!isObject(file) || file.app !== "workout-log" || !isObject(file.logs)) throw new Error("not a backup");

  for (const [key, log] of Object.entries(file.logs)) {
    const good = isObject(log) && /^\d{4}-\d{2}-\d{2}$/.test(log.date) &&
      key === log.date + "|" + log.dayId && Number.isFinite(log.savedAt) && isObject(log.weights) &&
      Object.values(log.weights).every((w) => Number.isFinite(w) && w >= 0 && w <= 2000) &&
      (log.dayName === undefined || typeof log.dayName === "string") &&
      (log.exercises === undefined || (Array.isArray(log.exercises) &&
        log.exercises.every((e) => isObject(e) && typeof e.id === "string" && typeof e.name === "string")));
    if (!good) throw new Error("damaged backup");
  }
  // Cardio and rest days (older backups don't have any).
  const extras = isObject(file.extras) ? file.extras : {};
  for (const [date, extra] of Object.entries(extras)) {
    const cardio = isObject(extra) ? extra.cardio : undefined;
    const good = /^\d{4}-\d{2}-\d{2}$/.test(date) && isObject(extra) &&
      (!cardio || (typeof cardio.type === "string" &&
        (cardio.minutes === null || Number.isFinite(cardio.minutes))));
    if (!good) throw new Error("damaged backup");
  }
  const drafts = {};
  for (const [dayId, boxes] of Object.entries(isObject(file.drafts) ? file.drafts : {})) {
    if (isObject(boxes) && Object.values(boxes).every((v) => typeof v === "string")) drafts[dayId] = boxes;
  }
  return { logs: file.logs, extras, drafts };
}

async function restoreBackup(file, message) {
  let backup;
  try {
    backup = readBackup(await file.text());
  } catch (error) {
    message.textContent = "That file isn't a workout backup. Nothing was changed.";
    return;
  }
  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");
  const count = plural(Object.keys(backup.logs).length, "workout") + " and " +
    plural(Object.keys(backup.extras).length, "cardio or rest day");
  const question = "Restore " + count +
    "? Other entries on this phone are kept. If the same one is in both, the backup is used.";
  if (!confirm(question)) return;

  const before = data;
  data = Object.assign({}, data, {
    logs: Object.assign({}, data.logs, backup.logs),
    extras: Object.assign({}, data.extras, backup.extras),
    drafts: Object.assign({}, backup.drafts, data.drafts)
  });
  freezeLogs(data);
  if (!persist()) {
    data = before;
    message.textContent = "Couldn't save on this phone. Nothing was changed.";
    return;
  }
  showDays();
  document.querySelector(".backup .form-message").textContent =
    "Restored " + count + " ✓";
}
