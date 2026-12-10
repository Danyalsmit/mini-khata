// ui.js - the page and saving. The rules stay in logic.js.
// Saving/loading is the only place that touches localStorage (R7).

var STORAGE_KEY = "miniKhata.v1";

// Save the khata. Only call this after an accepted action (ok: true),
// never after a refused one.
function save(khata) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(khata.getData()));
    return true;
  } catch (e) {
    // Storage blocked or full: the page keeps working, it just cannot save.
    return false;
  }
}

// Load the khata. Missing or bad data gives an empty khata, never a crash.
function load() {
  var raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    return createKhata();
  }
  if (!raw) {
    return createKhata();
  }
  try {
    return createKhata(JSON.parse(raw));
  } catch (e) {
    return createKhata();
  }
}
