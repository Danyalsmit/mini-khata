# tasks.md: small steps in order

One task at a time. After each task: open `tests.html`, make sure every test listed passes,
then stop for review. Do not start the next task until it is approved.

Rule about messages: error text must use the **customer's real numbers** — the actual limit and
the actual balance at the time of the action. Never hard-code the example numbers from the
brief (5000, 1000) into a message.

- [ ] **Task 1 (R1, R3, R6)** — `logic.js`: `createKhata(savedData)` (no argument = empty;
  for now a basic copy of `savedData`, validation comes in Task 6), the shared private helpers
  (`findCustomer`, `isNonEmptyText`, `isValidWholeRupees`), and
  `addCustomer({ name, phone, limit })` that checks name, phone, integer limit > 0 and refuses a
  used phone (validate first, then add — nothing changes on refusal). `getBalance(phone)` returns
  0 and `getData()` returns `{ customers: [] }` for now.
  **Check:** T3 passes (same phone twice refused, with a real error message); a valid customer is
  accepted and appears in `getData()`; empty name, `limit: 0` and `limit: 10.5` are refused and
  `getData()` is unchanged.

- [ ] **Task 2 (R1, R2, R6)** — `addUdhaar(phone, amount, date)`: refusal for unknown phone,
  amount not an integer > 0 (0, -100, 10.5, `"100"`), and a date not shaped `"2026-12-09"`;
  accepted udhaar is stored as an entry. `getBalance` = sum of udhaar minus payments.
  **Check:** T1 and T4 pass; a `10.5` udhaar and an udhaar with date `"09/12/2026"` are refused
  with a clear message and the balance does not move.

- [ ] **Task 3 (R2, R3, R6)** — `addPayment(phone, amount, date)` with the same amount and date
  checks as Task 2, and balance = udhaar − payments.
  **Check:** T2 passes (1500 udhaar, 500 payment → 1000); a payment of 0, -100 and 10.5 is
  refused and the balance stays the same.

- [ ] **Task 4 (R4, R6)** — the limit check in `addUdhaar`: accept only if
  `balance + amount <= customer.limit`; exactly at the limit is allowed. Refusal message shows
  the customer's real limit, built from `customer.limit` (never a fixed 5000).
  **Check:** T5 and T6 pass; with a customer whose real limit is 2000, udhaar 2500 is refused,
  the message shows 2000, and the balance stays 0.

- [ ] **Task 5 (R5, R6)** — the balance check in `addPayment`: accept only if
  `amount <= balance` (equal is allowed, leaving 0). Refusal message shows the customer's real
  balance, built from that balance (never a fixed 1000).
  **Check:** T7 passes; payment exactly equal to the balance is accepted and the balance becomes
  0; a payment on a balance of 0 is refused; the message shows the real balance.

- [ ] **Task 6 (R1, R3, R4, R5, R7)** — keep the basic copy of `savedData` already in
  `createKhata` and **add on top of it**: validation of restored customers (non-empty name,
  text phone, whole-rupee limit > 0, `entries` is an array, each entry a valid `type`/`amount`/
  `date`) so a bad saved record is skipped or repaired instead of breaking the khata, and
  corrupt/missing saved data never crashes. Also finish `getData()`, and make sure every
  refusal path is checked before any change.
  **Check:** T8 passes (two customers, separate balances); `createKhata(k.getData())` gives the
  same customers and balances; `createKhata("not json")`, `createKhata({})` and
  `createKhata({ customers: [null, {}, { name: "Ahmed", phone: "0300-1", limit: -5 }] })` do not
  throw and give a usable (empty or cleaned) khata; a refused action leaves `getData()`
  identical (compare JSON before and after).

- [ ] **Task 7 (R7)** — `ui.js` save/load only: read `"miniKhata.v1"` from `localStorage`,
  `JSON.parse` it into `createKhata(savedData)`, save with
  `localStorage.setItem("miniKhata.v1", JSON.stringify(khata.getData()))` after every accepted
  action. Missing or corrupt stored data must start an empty khata, not crash. `logic.js` stays
  free of `localStorage`.
  **Check:** add a customer + udhaar in the page, refresh → customer and balance still there;
  clear `localStorage` → page loads empty; put `"not json"` in the key → page still loads;
  searching `logic.js` for `localStorage` finds nothing.

- [ ] **Task 8 (R6, all)** — `index.html` + `ui.js` forms and list: add-customer form,
  add-udhaar form, receive-payment form, a message area, and a table of every customer with name,
  phone and balance. `ui.js` only shows `{ ok, error }` from `logic.js` and never checks rules
  itself; on refusal nothing changes and the typed values stay in the form so they can be fixed.
  **Check:** all 8 given tests pass (T1–T8, full `tests.html` run); walk through the brief once:
  add a customer, add udhaar, receive a payment, see the balance — then refresh and the data is
  still there; a refused udhaar over the limit shows the real limit and the balance stays put.

- [ ] **Task 9 (R8, R1, R6)** — client change: phone numbers are trimmed. Add the private
  helper `normalizePhone(value)` (trims text; non-text returns unchanged so R1 refuses it) inside
  `logic.js` and use it in:
  - `createKhata(savedData)` — trim each saved phone **before** validating the record, before the
    duplicate check and before storing it (first duplicate kept, as before);
  - `addCustomer` — trim, then R1's non-empty check, duplicate check against trimmed phones, and
    store the trimmed phone;
  - `addUdhaar`, `addPayment` — trim, then `findCustomer`;
  - `getBalance` — trim, then `findCustomer`.
  No new error text: empty after trimming is refused with R1's message
  (`"Customer needs a phone number."`), unknown phone keeps `"No customer with this phone
  number."`. Do not touch `ui.js` or `index.html`.
  **First**, add T9 and T10 at the bottom of `tests.js` (below T8, in the "MY TESTS" section —
  never edit T1–T8):
  - T9 (R8): add a customer with phone `" 0300-1 "`; `getBalance("0300-1")` finds the same
    customer, and adding `"0300-1"` again is refused as a duplicate.
  - T10 (R8, R1): `"   "` is refused as a customer phone, and saved data containing both
    `" 0300-1 "` and `"0300-1"` restores as one customer with one balance.
  **Check:** run `tests.html` — T9 and T10 **FAIL** before the code change (the tests exist but
  R8 is not implemented), then after the change T9 and T10 **PASS** and all of T1–T8 still pass
  (10 of 10). Also by hand: enter a phone with spaces in the page, then look it up without spaces
  for udhaar/payment — it is the same customer, and after refresh the trimmed phone is stored.
