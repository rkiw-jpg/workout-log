/* Offline support and updates. You don't need to edit this file.

   The app always opens from the copy saved on the phone, so it is instant even
   with a weak gym signal. Then, if there is a connection, it downloads the
   files again. If you changed anything, the new copy is saved and the app
   reloads. You do NOT need to change a version number after editing plan.js. */
const CACHE = "workout-log";
const FILES = ["./", "styles.css", "app.js", "progress.js", "backup.js", "calendar.js",
  "plan.js",
  "manifest.webmanifest", "apple-touch-icon.png"];

// Gets one file, and refuses anything that looks wrong (such as a Wi-Fi
// sign-in page, or a plan.js with a typing mistake).
async function download(file) {
  const response = await fetch(file, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  const type = response.headers.get("content-type") || "";
  const expected = file === "./" ? "html" : file.endsWith(".js") ? "javascript"
    : file.endsWith(".css") ? "css" : file.endsWith(".png") ? "image" : "";
  if (!response.ok || response.redirected || !type.includes(expected) ||
      (file !== "./" && type.includes("html"))) {
    throw new Error("Bad download: " + file);
  }
  if (file === "./" && !(await response.clone().text()).includes('id="savebar"')) {
    throw new Error("That is not the app's page");
  }
  if (file === "plan.js") new Function(await response.clone().text()); // throws on a typo
  return response;
}

// All files are replaced together, or none, so versions never get mixed.
async function refresh() {
  const fresh = await Promise.all(FILES.map(download));
  const cache = await caches.open(CACHE);
  let changed = false;
  for (let i = 0; i < FILES.length; i++) {
    const old = await cache.match(FILES[i]);
    const before = old ? new Uint8Array(await old.arrayBuffer()) : null;
    const after = new Uint8Array(await fresh[i].clone().arrayBuffer());
    if (!before || before.length !== after.length || before.some((byte, n) => byte !== after[n])) {
      changed = true;
    }
  }
  if (changed) await Promise.all(FILES.map((file, i) => cache.put(file, fresh[i])));
  return changed;
}

self.addEventListener("install", (event) => {
  event.waitUntil(refresh());
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

// The app asks for this each time it is opened.
self.addEventListener("message", (event) => {
  if (event.data !== "check") return;
  event.waitUntil(refresh()
    .then((changed) => { if (changed) event.source.postMessage("updated"); })
    .catch(() => {})); // no signal: keep using the saved copy
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const saved = event.request.mode === "navigate"
    ? caches.match("./")
    : caches.match(event.request, { ignoreSearch: true });
  event.respondWith(saved.then((response) => response || fetch(event.request)));
});
