# plan.md: HOW we will build it

## Files

Plain HTML, CSS and JavaScript only. No installs, no build step, normal `<script>` tags
(not `type="module"`).

- `index.html` — the page: form to add a customer, form to add udhaar, form to receive a
  payment, a message area, and the customer list table. Loads `logic.js` then `ui.js` with
  normal script tags. No rule checks here.
- `logic.js` — the rules only (R1–R6 plus "unknown phone" and date format). Pure logic: it
  never touches the DOM, the page or `localStorage`. It defines `createKhata(savedData)` and
  returns the khata object with `addCustomer`, `addUdhaar`, `addPayment`, `getBalance`,
  `getData`.
- `ui.js` — buttons, reading form values, showing messages, drawing the customer list, and
  saving/loading with `localStorage` (R7). It calls `logic.js` and shows the returned
  `{ ok, error }`. It contains no rule checks — it just shows what `logic.js` decides.
- `tests.html` — opens the tests in a browser (already exists).
- `tests.js` — the given tests T1–T8 (already exists; must not be changed; new tests may be
  added only *below* T8, at the "MY TESTS" comment).
- `test-tool.js` — the test helpers (already exists; must not be changed).

## Data

One object, returned by `getData()` and accepted by `createKhata(savedData)`. Plain data only
(no functions), so it can go straight into `localStorage` as JSON.

```js
{
  customers: [
    {
      name: "Ahmed",          // text, not empty
      phone: "0300-1",        // text, not empty, unique; also the key for lookups
      limit: 5000,            // whole rupees, > 0
      entries: [              // oldest first
        { type: "udhaar",  amount: 1500, date: "2026-12-01" },
        { type: "payment", amount: 500,  date: "2026-12-02" }
      ]
    }
  ]
}
```

- Saved by `ui.js` under one `localStorage` key (e.g. `"miniKhata.v1"`), via
  `JSON.stringify(khata.getData())`.
- Loaded by `ui.js`: `JSON.parse` the key → `createKhata(savedData)`. If the key is missing or
  the JSON is bad, call `createKhata()` and start empty (no crash).
- Balance is never stored; it is always computed from `entries` (a single source of truth).
- All money values are integers. Amounts and limits are validated before anything is stored.
- Phone numbers are stored trimmed (R8), so lookups always compare the same text.

## Functions

Public (names are fixed by `tests.js`):

| Function | Rule(s) | What it does |
|----------|---------|--------------|
| `createKhata(savedData)` | R7 (input), R8, all | Builds the khata. No argument → empty list. With `savedData` → restores customers and entries exactly, with each saved phone trimmed by `normalizePhone` before validation, duplicate check and restore (R8). Returns the object below. |
| `addCustomer({ name, phone, limit })` | R1, R6, R8 | Trims the phone first (R8), then checks name/phone are non-empty text and `limit` is a whole number > 0; refuses a phone already used (compared trimmed) and stores the trimmed phone. Adds the customer with `entries: []`. Returns `{ ok: true }` or `{ ok: false, error }`. |
| `addUdhaar(phone, amount, date)` | R2, R3, R4, R6, R8 | Trims the phone first (R8), then checks the customer exists, `amount` is a whole number > 0, `date` is `"YYYY-MM-DD"`, and `balance + amount <= limit`. Adds an `udhaar` entry. Returns a result object. |
| `addPayment(phone, amount, date)` | R2, R3, R5, R6, R8 | Trims the phone first (R8), then checks the customer exists, `amount` is a whole number > 0, `date` is `"YYYY-MM-DD"`, and `amount <= balance`. Adds a `payment` entry. Returns a result object. |
| `getBalance(phone)` | R3, R8 | Trims the phone first (R8), then returns a number: sum of that customer's udhaar − sum of their payments. `0` for a customer with no entries. Not a result object. |
| `getData()` | R7 | Returns the data object above, ready for `ui.js` to save (phones already trimmed). Not a result object. |

Private helpers inside `logic.js` (not used by the tests):

- `normalizePhone(value)` — R8: removes leading and trailing spaces from text
  (`value.trim()`); a non-text value is returned unchanged so the normal R1 checks refuse it.
  Empty after trimming stays empty, which R1 refuses.
- `findCustomer(phone)` — the customer with that (already trimmed) phone, or `undefined`.
- `isNonEmptyText(value)` — R1.
- `isValidWholeRupees(value)` — `Number.isInteger(value) && value > 0` — R1, R2.
- `isValidDate(value)` — matches `"YYYY-MM-DD"` — R2 (date requirement).
- `balanceOf(customer)` — R3.

Where `normalizePhone` is used (R8):

- `createKhata(savedData)` — trims every saved `phone` before validating the record, before the
  duplicate check, and stores the trimmed value. `" 0300-1 "` and `"0300-1"` in saved data
  become one customer (first one kept, as already planned).
- `addCustomer` — trims, then R1 checks the trimmed phone is not empty, checks duplicates
  against trimmed phones, and stores the trimmed phone.
- `addUdhaar` / `addPayment` — trim, then `findCustomer`; a phone that is empty or unknown after
  trimming is still refused with `"No customer with this phone number."`.
- `getBalance` — trims, then `findCustomer`; an unknown phone still returns `0`.
- `getData()` — no extra call needed: it returns what was stored, which is already trimmed.

Order of work inside each "add" function: **validate everything first, then change the data**
so a refusal never leaves a partial change (R6). Return the first clear error message found.

Error messages (shown by `ui.js` on the page):

- `"Customer needs a name."` / `"Customer needs a phone number."`
- `"Limit must be a whole number of rupees above 0."`
- `"This phone number is already used."`
- `"Amount must be a whole number of rupees above 0."`
- `"Date must look like 2026-12-09."`
- `"No customer with this phone number."`
- `"Udhaar would go above this customer's limit of <limit>."`
- `"Payment is more than the balance of <balance>."`
- `<limit>` and `<balance>` are the real values at that moment.

## How we will test

1. Open `tests.html` in a browser after every change. All 8 given tests (T1–T8) must pass
   before a task is called done.
2. Manual checks for what the given tests do not cover (see spec.md "coverage gaps"):
   - R7: add a customer + udhaar, refresh the page, confirm the customer and balance are still
     there; clear `localStorage` and confirm the page starts empty; corrupt the stored value and
     confirm the page still loads.
   - R1: missing name, missing phone, limit `0`, limit `-100`, limit `10.5`.
   - R2: decimal amount `10.5`, amount as text `"100"`, amount `0`/`-100` on a *payment*.
   - R5: payment exactly equal to the balance → accepted, balance `0`; payment on balance `0`
     → refused.
   - Unknown phone for udhaar/payment → refused, message shown, nothing changed.
3. Only if a gap needs a permanent guard: add new tests **below** T8 (T9, T10, …) in the
   "MY TESTS" section. Never edit T1–T8, `tests.js` top half, `test-tool.js` or `tests.html`.
4. Do one task from `tasks.md` at a time and stop for review after each.
