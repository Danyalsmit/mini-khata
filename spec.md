# spec.md: WHAT we are building

## Goal

A shopkeeper in Karachi keeps udhaar in a paper khata and makes mistakes. We are building a
single page ("Mini Khata") that records customers, their udhaar and their payments, and shows
every customer with the exact amount they owe. It replaces the paper khata for the basic
record-keeping job. It is for one shopkeeper on one device; it is not a multi-user system.

## Features

1. **Add a customer** — name, phone number and udhaar limit. Each phone number identifies one
   customer (the phone number is the key used by every other feature).
2. **Add udhaar** — record an amount owed by an existing customer, with a date
   (`"YYYY-MM-DD"`, e.g. `"2026-12-09"`).
3. **Receive a payment** — record an amount paid back by an existing customer, with a date.
4. **Show all customers with their balance** — a list of every customer with name, phone and
   current balance (all udhaar minus all payments for that customer).

## Program interface (must match tests.js exactly)

`logic.js` defines one factory function:

- `createKhata(savedData)` returns the khata object. `savedData` is optional.
  - `createKhata()` with no arguments starts **empty**: no customers, every balance is 0.
    The tests build a fresh khata this way (`shop()` in `tests.js`).
  - `createKhata(savedData)` continues from previously saved data.
- `logic.js` must **not** use `localStorage` (it cannot touch the page or storage at all).
  Saving and loading is done in `ui.js`: it reads the saved data, passes it to
  `createKhata(savedData)`, and calls `getData()` to get what to save.

Methods on the object returned by `createKhata`:

| Method | Returns |
|--------|---------|
| `addCustomer({ name, phone, limit })` | `{ ok: true }` or `{ ok: false, error: "clear message" }` |
| `addUdhaar(phone, amount, date)` | `{ ok: true }` or `{ ok: false, error: "clear message" }` |
| `addPayment(phone, amount, date)` | `{ ok: true }` or `{ ok: false, error: "clear message" }` |
| `getBalance(phone)` | a **number**: the current balance |
| `getData()` | the data to save (plain data only, no functions) |

`date` looks like `"2026-12-09"` (year-month-day).

Note: `getBalance` is the one exception to the result object — the tests compare its value to a
number with `equal()` (T1, T2, T4, T5, T6, T7, T8), so it must return a number, not
`{ ok: ... }`.

## Rules

Each rule is written as a clear, testable statement. All rules live in `logic.js` only.

- **R1 — Customer details.** A customer can be added only if: `name` is a non-empty text,
  `phone` is a non-empty text, and `limit` is a whole number of rupees greater than 0
  (no decimals, not 0, not negative). A phone number already used by another customer is
  refused. *Testable:* adding a customer with any missing/invalid field, or with a phone that
  already exists, returns `{ ok: false, error: ... }` and adds no customer.
- **R2 — Valid amounts.** `amount` for udhaar and for payment must be a whole number of rupees
  greater than 0 (no decimals, not 0, not negative). *Testable:* `addUdhaar` or `addPayment`
  with amount `0`, `-100`, `10.5` or `"100"` returns `{ ok: false, error: ... }`.
- **R3 — Balance.** The balance of a customer = (sum of all their udhaar) − (sum of all their
  payments). Each customer has a separate balance; one customer's entries never affect
  another's balance. *Testable:* udhaar 1500 → balance 1500; then payment 500 → balance 1000;
  two customers keep separate balances.
- **R4 — Limit.** New udhaar is accepted only if it keeps the balance at or below the
  customer's limit. A new balance exactly equal to the limit is allowed. *Testable:* if balance
  is 4000 and limit is 5000, adding 1000 is accepted (balance 5000); adding 1 more rupee is
  refused and the balance stays 5000.
- **R5 — Payment cap.** A payment is accepted only if it is less than or equal to the current
  balance. *Testable:* with balance 1000, a payment of 1001 is refused and the balance stays
  1000; a payment of 1000 is accepted (balance 0).
- **R6 — Refusal changes nothing.** If an action is refused, the data does not change at all
  (no customer, udhaar or payment is added and no balance moves), and the page shows a clear
  message explaining why. *Testable:* after a refused action, `getBalance` and `getData()` are
  identical to before the attempt; the UI displays the returned `error` text.
- **R7 — Data survives refresh.** Data is saved in the browser via `localStorage` by `ui.js`
  (never by `logic.js`), and is still there after the page is refreshed with the same balances.
  On load, `ui.js` reads the saved data and passes it to `createKhata(savedData)`; it then calls
  `getData()` to get what to save. *Testable:* after a reload (or by building
  `createKhata(savedData)` from the saved data) the same customers and balances appear.
- **R8 — Phone numbers are trimmed.** Leading and trailing spaces are removed from a phone
  number before it is saved or looked up, so `"0300-1"` and `" 0300-1 "` are the same customer.
  This applies to `addCustomer`, `addUdhaar`, `addPayment`, `getBalance` and to restoring saved
  data. A phone that is empty after trimming is refused (R1). *Testable:* adding `" 0300-1 "`
  then calling `getBalance("0300-1")` finds the same customer; adding `"0300-1"` afterwards is
  refused as a duplicate; `"   "` is refused with R1's message; `" 0300-1 "` and `"0300-1"`
  cannot both exist in saved data.
- **Unknown phone.** Udhaar or payment for a phone number that is not a customer is refused with
  a clear message (needed so R3/R6 can always be satisfied). This supports R1 and R6.

## Edge cases

(What can go wrong? What should the app do then?)

- Amount or limit given as text (`"100"`), a decimal (`10.5`), `NaN`, `0` or negative → refused
  with a clear message; nothing saved. (R1, R2)
- Missing name, or name/phone that is only spaces → refused. (R1)
- Duplicate phone number, including the same phone with a different name → refused. (R1)
- Phone number unknown when adding udhaar or payment → refused. (R6)
- Udhaar that would push the balance above the limit → refused; exactly at the limit is allowed.
  (R4, R6)
- Payment greater than the balance → refused; payment equal to the balance is allowed and leaves
  balance 0. (R5, R6)
- Payment on a customer with balance 0 → refused. (R5)
- Invalid or missing date → refused (the date must look like `"2026-12-09"`).
- Refused action → no partial change; the page shows the error, and the form keeps the user's
  input so it can be corrected. (R6)
- First run: no saved data → the page passes nothing (or nothing valid) to
  `createKhata(savedData)`, so it starts empty; the customer list is empty, not an error. (R7)
- Saved data is missing or corrupt → `ui.js` starts an empty khata instead of crashing. (R7)

## Not included

- Login, accounts or passwords (single shopkeeper, one device).
- Online payments or any payment gateway; payments are only recorded.
- SMS, WhatsApp or any notification to customers.
- Editing or deleting customers, udhaar or payments (v1 records only).
- Multiple shops, multiple users, or syncing between devices.
- Reports, exports, printing, interest, discounts.
- Currency other than rupees; decimals are never allowed.

## Rule → test map (given tests T1–T8)

| Rule | Covered by | What the test checks |
|------|------------|----------------------|
| R1   | T3         | Same phone number twice is refused |
| R2   | T4         | Udhaar of 0 and −100 refused; balance stays 0 |
| R3   | T1, T2, T8 | Udhaar 1500 → 1500; payment 500 → 1000; two customers separate |
| R4   | T5, T6     | Exactly at limit accepted (5000); 1 rupee over refused, balance unchanged |
| R5   | T7         | Payment 1001 against balance 1000 refused; balance stays 1000 |
| R6   | T6, T7     | Refused actions leave the balance unchanged |
| R7   | — (none)   | **Not covered by T1–T8.** Must be checked by hand (refresh the page) or by a new test added below T8. |

**Coverage gaps in the given tests** (to be checked by hand or by new tests, not by changing
T1–T8):
- R1: missing name, missing phone, limit ≤ 0, and decimal limit are not tested (only duplicate
  phone is, in T3).
- R2: decimal amounts and amounts as text are not tested; payments are not tested for invalid
  amounts (only udhaar is, in T4).
- R5: payment exactly equal to the balance is not tested (only the over-payment case, in T7).
- R7: persistence has no test at all.

Note: a phone number that does not exist is refused (see "Unknown phone" above); no given test
checks this, so it also needs a hand check or a new test.

## Change log

- Version 1: first version
- Version 2: filled in from `client-brief.md` (features, R1–R7 as testable statements,
  not-included list, rule → test map; flagged R7 as untested by T1–T8).
- Version 3: program interface aligned with `tests.js` / `test-tool.js`: factory is
  `createKhata(savedData)` (starts empty with no arguments); the five methods are
  `addCustomer`, `addUdhaar`, `addPayment`, `getBalance`, `getData`; the three "add" methods
  return `{ ok: true }` / `{ ok: false, error }`; `logic.js` must not use `localStorage` —
  saving/loading is in `ui.js` (R7 rewritten). Date format kept.
- Version 4: added R8 — phone numbers are trimmed before saving and lookup, so `"0300-1"` and
  `" 0300-1 "` are the same customer; applies to `addCustomer`, `addUdhaar`, `addPayment`,
  `getBalance` and to restoring saved data; a phone that is empty after trimming is refused
  under R1.
