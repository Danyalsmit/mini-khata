// logic.js - the rules only.
// This file must not touch the page or localStorage.

function createKhata(savedData) {
  var customers = [];

  // Optional saved data: continue where we left off.
  if (savedData && Array.isArray(savedData.customers)) {
    savedData.customers.forEach(function (saved) {
      if (!saved) return;
      customers.push({
        name: saved.name,
        phone: saved.phone,
        limit: saved.limit,
        entries: Array.isArray(saved.entries)
          ? saved.entries.map(function (entry) {
              return { type: entry.type, amount: entry.amount, date: entry.date };
            })
          : []
      });
    });
  }

  function findCustomer(phone) {
    for (var i = 0; i < customers.length; i++) {
      if (customers[i].phone === phone) return customers[i];
    }
    return undefined;
  }

  function isNonEmptyText(value) {
    return typeof value === "string" && value.trim() !== "";
  }

  function isValidWholeRupees(value) {
    return Number.isInteger(value) && value > 0;
  }

  function balanceOf(customer) {
    var balance = 0;
    customer.entries.forEach(function (entry) {
      if (entry.type === "udhaar") balance += entry.amount;
      if (entry.type === "payment") balance -= entry.amount;
    });
    return balance;
  }

  // R1, R6: check everything first, then add. A refusal changes nothing.
  function addCustomer(input) {
    var name = input ? input.name : undefined;
    var phone = input ? input.phone : undefined;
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

  // R3: a customer with no entries has a balance of 0.
  function getBalance(phone) {
    var customer = findCustomer(phone);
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
    getBalance: getBalance,
    getData: getData
  };
}
