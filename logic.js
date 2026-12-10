// logic.js - the rules only.
// This file must not touch the page or localStorage.

function createKhata(savedData) {
  var customers = [];

  function findCustomer(phone) {
    for (var i = 0; i < customers.length; i++) {
      if (customers[i].phone === phone) return customers[i];
    }
    return undefined;
  }

  function isNonEmptyText(value) {
    return typeof value === "string" && value.trim() !== "";
  }

  // R8: remove leading and trailing spaces from a phone number.
  // Non-text values are returned unchanged so the normal checks refuse them.
  function normalizePhone(value) {
    if (typeof value === "string") return value.trim();
    return value;
  }

  function isValidWholeRupees(value) {
    return Number.isInteger(value) && value > 0;
  }

  // R2: the date must look like "2026-12-09".
  function isValidDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    var parts = value.split("-");
    var year = Number(parts[0]);
    var month = Number(parts[1]);
    var day = Number(parts[2]);
    if (month < 1 || month > 12) return false;
    if (day < 1 || day > 31) return false;
    var checked = new Date(Date.UTC(year, month - 1, day));
    return checked.getUTCFullYear() === year &&
      checked.getUTCMonth() + 1 === month &&
      checked.getUTCDate() === day;
  }

  function balanceOf(customer) {
    var balance = 0;
    customer.entries.forEach(function (entry) {
      if (entry.type === "udhaar") balance += entry.amount;
      if (entry.type === "payment") balance -= entry.amount;
    });
    return balance;
  }

  function isValidSavedEntry(entry) {
    return !!entry &&
      typeof entry === "object" &&
      (entry.type === "udhaar" || entry.type === "payment") &&
      isValidWholeRupees(entry.amount) &&
      isValidDate(entry.date);
  }

  // R7: continue from saved data. Keep only valid records; bad records are skipped
  // (or repaired), so corrupt data is never a crash.
  if (savedData && typeof savedData === "object" && Array.isArray(savedData.customers)) {
    savedData.customers.forEach(function (saved) {
      if (!saved || typeof saved !== "object") return;
      if (!isNonEmptyText(saved.name)) return;
      var phone = normalizePhone(saved.phone);
      if (!isNonEmptyText(phone)) return;
      if (!isValidWholeRupees(saved.limit)) return;
      if (findCustomer(phone)) return; // same phone twice: keep the first only

      var entries = [];
      if (Array.isArray(saved.entries)) {
        saved.entries.forEach(function (entry) {
          if (isValidSavedEntry(entry)) {
            entries.push({ type: entry.type, amount: entry.amount, date: entry.date });
          }
        });
      }

      customers.push({
        name: saved.name,
        phone: phone,
        limit: saved.limit,
        entries: entries
      });
    });
  }

  // R1, R6, R8: check everything first, then add. A refusal changes nothing.
  function addCustomer(input) {
    var name = input ? input.name : undefined;
    var phone = normalizePhone(input ? input.phone : undefined);
    var limit = input ? input.limit : undefined;

    if (!isNonEmptyText(name)) {
      return { ok: false, error: "Customer needs a name." };
    }
    if (!isNonEmptyText(phone)) {
      return { ok: false, error: "Customer needs a phone number." };
    }
    if (!isValidWholeRupees(limit)) {
      return { ok: false, error: "Limit must be a whole number of rupees above 0." };
    }
    if (findCustomer(phone)) {
      return { ok: false, error: "This phone number is already used." };
    }

    customers.push({ name: name, phone: phone, limit: limit, entries: [] });
    return { ok: true };
  }

  // R2, R3, R4, R6, R8: check everything first, then add. A refusal changes nothing.
  function addUdhaar(phone, amount, date) {
    var customer = findCustomer(normalizePhone(phone));

    if (!customer) {
      return { ok: false, error: "No customer with this phone number." };
    }
    if (!isValidWholeRupees(amount)) {
      return { ok: false, error: "Amount must be a whole number of rupees above 0." };
    }
    if (!isValidDate(date)) {
      return { ok: false, error: "Date must look like 2026-12-09." };
    }
    if (balanceOf(customer) + amount > customer.limit) {
      return {
        ok: false,
        error: "Udhaar would go above this customer's limit of " + customer.limit + "."
      };
    }

    customer.entries.push({ type: "udhaar", amount: amount, date: date });
    return { ok: true };
  }

  // R2, R3, R5, R6, R8: check everything first, then add. A refusal changes nothing.
  function addPayment(phone, amount, date) {
    var customer = findCustomer(normalizePhone(phone));

    if (!customer) {
      return { ok: false, error: "No customer with this phone number." };
    }
    if (!isValidWholeRupees(amount)) {
      return { ok: false, error: "Amount must be a whole number of rupees above 0." };
    }
    if (!isValidDate(date)) {
      return { ok: false, error: "Date must look like 2026-12-09." };
    }
    var balance = balanceOf(customer);
    if (amount > balance) {
      return {
        ok: false,
        error: "Payment is more than the balance of " + balance + "."
      };
    }

    customer.entries.push({ type: "payment", amount: amount, date: date });
    return { ok: true };
  }

  // R3, R8: a customer with no entries has a balance of 0.
  function getBalance(phone) {
    var customer = findCustomer(normalizePhone(phone));
    if (!customer) return 0;
    return balanceOf(customer);
  }

  // R7: plain data for ui.js to save.
  function getData() {
    return {
      customers: customers.map(function (customer) {
        return {
          name: customer.name,
          phone: customer.phone,
          limit: customer.limit,
          entries: customer.entries.map(function (entry) {
            return { type: entry.type, amount: entry.amount, date: entry.date };
          })
        };
      })
    };
  }

  return {
    addCustomer: addCustomer,
    addUdhaar: addUdhaar,
    addPayment: addPayment,
    getBalance: getBalance,
    getData: getData
  };
}
