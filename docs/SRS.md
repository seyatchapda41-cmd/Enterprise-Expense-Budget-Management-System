# Enterprise Expense and Budget Management System — Software Requirements Specification

**Product:** Enterprise Expense and Budget Management System  
**Version:** 1.0  
**Date:** 29 November 2026  
**Status:** Concept adopted for this project

This document replaces the personal-finance specification. The product is no longer a private tracker for one person. It is a system one company uses to record expenses, hold departments to a budget, and keep a record of every decision.

---

## 1. Purpose

A company needs to know who spent money, which department it belongs to, whether it was approved, and whether it was paid. Spreadsheets do not keep a status, a receipt, or the name of the person who decided.

The system lets:

1. An employee submit an expense claim for their own department.
2. An admin set departments, categories, employees, and budgets.
3. An admin approve, reject, or record payment of a claim.
4. The company see what is waiting, what is approved, what is paid, and what budget remains.

The currency is Central African CFA francs (FCFA, code XAF). There is one company in this version.

---

## 2. Scope

### 2.1 In scope

- One company record, with a name and one currency.
- Two roles: Admin and Employee.
- Departments, expense categories, and employees created by the admin.
- Budgets for a department, a category, and a month or a quarter.
- Expense claims with a draft, a receipt, and a decision.
- A warning when a claim is above the remaining budget.
- Reports by department and period.
- An audit log that the product does not allow anyone to edit.
- Sign-in that can stay active on more than one device.

### 2.2 Out of scope

- A manager role or a separate finance role.
- Public signup for employees.
- Payroll, invoices to customers, tax returns, and a general ledger.
- Bank or mobile-money sync.
- More than one currency, or more than one company.
- Live card payments. "Paid" means the admin recorded that the company paid the claim.
- A native phone app and a public REST API.
- Password reset, renaming a department, and deleting an employee. Those can be added later.

---

## 3. Definitions

| Term | Meaning |
| --- | --- |
| Company | The single organization using the system. |
| Admin | The person who sets up the company and decides claims. |
| Employee | A person who submits claims for one department. |
| Claim | One expense: date, category, amount, note, optional receipt, and a status. |
| Budget line | An amount allowed for one department, one category, and one period. |
| Remaining budget | The budget line minus claims in that period whose status is paid. |
| Receipt | A file stored privately and opened only by the owning employee or an admin. |

Amounts are stored as positive numbers. The category says what the money was for. The status says where the claim is in the decision.

---

## 4. Actors

| Actor | Access |
| --- | --- |
| First admin | Created once, from a setup page, before any other admin exists. |
| Admin | All departments, categories, employees, budgets, claims, reports, and the audit log. Cannot decide their own claim. |
| Employee | Own claims only. Can save a draft and submit. Cannot approve, reject, or mark paid. |

An employee account is created by an admin. There is no open registration after the first admin exists.

---

## 5. Product surface

One web application. The role chooses the desk after sign-in.

| Desk | Route | Who |
| --- | --- | --- |
| Welcome and sign-in | `/`, `/login` | Anyone |
| First admin | `/setup` | Used once, while no admin exists |
| Employee desk | `/app` | Employees |
| New or open claim | `/app/claims/new`, `/app/claims/{id}` | The employee who owns it |
| Admin desk | `/admin` | Admins |
| Admin work | `/admin/claims`, `/admin/budgets`, `/admin/departments`, `/admin/categories`, `/admin/people`, `/admin/audit` | Admins |

An employee who opens `/admin` is sent back to `/app`. An admin who opens `/app` is sent to `/admin`. Signing out of one device leaves other devices signed in.

---

## 6. Functional requirements

### 6.1 Company and access

- **FR-1** The first visitor who opens setup creates the only initial admin: name, email, password of at least 8 characters, and an optional company name. The password is stored by the authentication service, not in the application tables.
- **FR-2** After one admin exists, setup closes. Further people are created by an admin.
- **FR-3** Sign-in uses email and password. A wrong pair is refused without extra detail.
- **FR-4** The admin creates a department with a name.
- **FR-5** The admin creates an expense category. The category says whether a receipt is required.
- **FR-6** The admin creates an employee with a name, email, password, and one department. The new account's role is employee.
- **FR-7** An employee with no department cannot be stored.

### 6.2 Budgets

- **FR-8** The admin sets a budget line: department, category, period, and an amount of zero or more.
- **FR-9** A period is a calendar month or a calendar quarter, chosen by year and index.
- **FR-10** One line exists for a department, category, and period. Saving again updates that line.
- **FR-11** Remaining budget is the line amount minus paid claims whose expense date falls inside the period and whose department and category match the line. Submitted and approved claims do not reduce the remaining amount.

### 6.3 Claims

- **FR-12** An employee creates a claim with an expense date, a category, an amount greater than zero, and a description. It starts as a draft.
- **FR-13** The employee can edit a claim while it is a draft or rejected. A submitted, approved, or paid claim is locked for the employee.
- **FR-14** Submitting a claim whose category requires a receipt, when no receipt is attached, keeps the claim as a draft and tells the employee why.
- **FR-15** On submit, the system compares the amount with the remaining budget for that department, category, and date. If no budget line covers it, or the amount is above what remains, the claim is still submitted and a warning is stored on the claim.
- **FR-16** The employee can open their own receipt. Another employee cannot.
- **FR-17** Status moves only along this path:
  - Draft → Submitted
  - Submitted → Approved, or Submitted → Rejected
  - Rejected → Draft, when the employee edits and later submits again
  - Approved → Paid
- **FR-18** The admin approves or rejects only from Submitted. A rejection requires a note.
- **FR-19** The admin marks paid only from Approved.
- **FR-20** An admin cannot decide a claim they submitted themselves.

### 6.4 Reports and audit

- **FR-21** The admin dashboard shows, in the company currency: total budget, amount waiting for approval, amount approved but not paid, amount paid, and remaining.
- **FR-22** The same figures are listed by department and period. Paid claims reduce only the period that contains the expense date.
- **FR-23** The employee dashboard shows their own counts by status, the amount waiting on the admin, the amount paid to them, and their recent claims.
- **FR-24** Each important change writes an audit event: admin created, department created, category created, employee created, budget set, claim submitted, claim approved, claim rejected, claim paid. The event stores who did it, what it was, and a detail payload.
- **FR-25** Audit rows can be read by an admin. The product offers no update and no delete of an audit row.

---

## 7. Data

Stored in Supabase (Postgres). Authentication accounts live in Supabase Auth. The application tables are:

| Table | What it holds |
| --- | --- |
| `organization` | One row: company name and currency, default XAF |
| `departments` | Name |
| `expense_categories` | Name, and whether a receipt is required |
| `profiles` | Person, email, role (`admin` or `employee`), and department for an employee |
| `budgets` | Department, category, period start, period end, amount. The four keys are unique together |
| `claims` | Employee, department, category, date, amount, description, receipt path, status, budget warning, decision note |
| `audit_events` | Actor, action, entity, entity id, detail |

Claim status is one of `draft`, `submitted`, `approved`, `rejected`, `paid`.

Receipt files live in a private storage bucket named `receipts`. A signed link is issued only to an admin or to the employee who owns the claim, and the link expires.

Row-level security:

- An employee reads and inserts only their own claims, and only as drafts.
- An employee updates their own claim only while it is draft or rejected, and the new status may only be draft or submitted.
- An admin reads and updates claims.
- An employee cannot set their own role to admin.
- Audit rows are readable by admins. Writes to the audit log and creation of users use the service role on the server.

The service-role key never goes to the browser.

---

## 8. Quality and security

- **NFR-1** Production is served over HTTPS.
- **NFR-2** Passwords are handled by Supabase Auth. The application does not store a password column.
- **NFR-3** Queries go through the database client. User text is not concatenated into SQL.
- **NFR-4** Page text is rendered as text, not as HTML from the user.
- **NFR-5** Receipts are not public files.
- **NFR-6** The employee desk and the admin desk are separate layouts. A person sees only the desk for their role.
- **NFR-7** The welcome and desk pages stay inside the phone screen: no continuous background motion, and no sideways slide.
- **NFR-8** A page should become usable within a few seconds on an ordinary connection. This is a target, not a measured guarantee.

---

## 9. Assumptions

- One company, one currency.
- The admin who creates an employee chooses the starting password and gives it to that person.
- "Paid" is a record in this system. It does not move money at a bank.
- A claim counts against the budget of the employee's department, the claim's category, and the period that contains the expense date.
- Existing personal-finance rows in the database are a previous product. Loading this schema replaces those tables. That replacement is a separate, explicit step. This document does not by itself delete them.

---

## 10. Acceptance

### Access

1. Setup creates the first admin once. A second attempt is refused.
2. That admin signs in and lands on the admin desk.
3. An employee created by the admin signs in and lands on the employee desk, and cannot open the admin pages.
4. Signing out on one device leaves a second device signed in.

### Claims and budget

5. The employee saves a draft and submits it.
6. A category that requires a receipt refuses submit until a file is attached, and the draft remains.
7. A claim above the remaining budget is submitted with the warning stored on it.
8. The admin approves, then marks it paid. The remaining budget falls by that amount.
9. A submitted claim that is not yet paid does not reduce the remaining budget.
10. Rejecting a claim requires a note. The employee can edit it and submit again.
11. The admin cannot approve their own claim.
12. One employee cannot open another employee's claim or receipt.

### Records

13. Reports show company totals and a row per department and period.
14. Creating a department, an employee, a budget, and deciding a claim each add an audit event.
15. The audit list has no edit and no delete action.
