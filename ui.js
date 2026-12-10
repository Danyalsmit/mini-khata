// ui.js - the page and saving. The rules stay in logic.js.
// This file only reads the form, calls logic.js, shows the result and saves.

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

var khata;
var messageEl;
var customersEl;

// Form text to a number for logic.js to check. Empty stays undefined.
function numberOf(input) {
  return input.value === "" ? undefined : Number(input.value);
}

function money(amount) {
  return "Rs " + amount;
}

function showMessage(text, kind) {
  messageEl.textContent = text;
  messageEl.className = kind || "";
}

function drawCustomers() {
  var customers = khata.getData().customers;

  customersEl.innerHTML = "";

  if (customers.length === 0) {
    var emptyRow = document.createElement("tr");
    var emptyCell = document.createElement("td");
    emptyCell.colSpan = 4;
    emptyCell.textContent = "No customers yet.";
    emptyRow.appendChild(emptyCell);
    customersEl.appendChild(emptyRow);
    return;
  }

  customers.forEach(function (customer) {
    var row = document.createElement("tr");

    var nameCell = document.createElement("td");
    nameCell.textContent = customer.name;

    var phoneCell = document.createElement("td");
    phoneCell.textContent = customer.phone;

    var limitCell = document.createElement("td");
    limitCell.className = "money";
    limitCell.textContent = money(customer.limit);

    var balanceCell = document.createElement("td");
    balanceCell.className = "money";
    balanceCell.textContent = money(khata.getBalance(customer.phone));

    row.appendChild(nameCell);
    row.appendChild(phoneCell);
    row.appendChild(limitCell);
    row.appendChild(balanceCell);
    customersEl.appendChild(row);
  });
}

// One place for "accepted or refused". The rules are all in logic.js.
function finish(form, result, successText) {
  if (!result.ok) {
    // Refused: do not save, do not redraw, keep what the user typed.
    showMessage(result.error, "error");
    return;
  }

  var saved = save(khata);
  form.reset();
  drawCustomers();

  if (saved) {
    showMessage(successText, "ok");
  } else {
    showMessage(successText + " But this browser blocked saving, so it will be lost on refresh.", "error");
  }
}

function onAddCustomer(event) {
  event.preventDefault();
  var result = khata.addCustomer({
    name: document.getElementById("c-name").value,
    phone: document.getElementById("c-phone").value,
    limit: numberOf(document.getElementById("c-limit"))
  });
  finish(document.getElementById("customer-form"), result, "Customer added.");
}

function onAddUdhaar(event) {
  event.preventDefault();
  var result = khata.addUdhaar(
    document.getElementById("u-phone").value,
    numberOf(document.getElementById("u-amount")),
    document.getElementById("u-date").value
  );
  finish(document.getElementById("udhaar-form"), result, "Udhaar added.");
}

function onAddPayment(event) {
  event.preventDefault();
  var result = khata.addPayment(
    document.getElementById("p-phone").value,
    numberOf(document.getElementById("p-amount")),
    document.getElementById("p-date").value
  );
  finish(document.getElementById("payment-form"), result, "Payment received.");
}

function start() {
  khata = load();
  messageEl = document.getElementById("message");
  customersEl = document.getElementById("customers");

  document.getElementById("customer-form").addEventListener("submit", onAddCustomer);
  document.getElementById("udhaar-form").addEventListener("submit", onAddUdhaar);
  document.getElementById("payment-form").addEventListener("submit", onAddPayment);

  drawCustomers();
}

document.addEventListener("DOMContentLoaded", start);
