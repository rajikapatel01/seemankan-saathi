# Explaining the project: questions you may be asked

Short, honest answers to the questions a reviewer is likely to ask, with the
file to open if they want to see the code.

## The idea in one breath

A farmer asks the tehsil to mark the boundary of their land (सीमांकन). The
Patwari checks the papers, notifies the neighbours, measures on site and writes
a report; the Tehsildar passes the order. The slow part is the queue nobody can
see and the writing done by hand. This app gives both officers one prioritised
work list, walks each case through four steps, and uses AI to draft the notice,
the field report and the order from what the officer says — while the officer
makes every decision and every action is recorded.

## Choosing the problem

**Why demarcation and not an income or caste certificate?**
I first looked at the income certificate. In Madhya Pradesh it is now issued on
self-declaration in about three working days with no field inquiry, so there is
little workflow left to improve. Demarcation is the opposite: a real field job,
several people to notify, a written report, a second officer who decides, and a
statutory time limit. It fits "field and extension level workers" exactly.

**How does the real process work?**
Application (usually via a Lok Seva Kendra) with khasra copy, map copy and fee
challan → Patwari/Revenue Inspector checks it against the record → date fixed
and notice given to the applicant and adjoining landholders → measurement on
site in their presence, panchnama signed → report to the Tehsildar → order.
Legal basis: section 129, M.P. Land Revenue Code 1959, and the Demarcation
Rules 2018. Time limit: 30 working days, excluding monsoon and standing crop.

**What did you simplify?**
No applicant portal (cases arrive already filed). The Revenue Inspector is
merged into the Patwari role. Documents are a checklist, not uploads. No map or
field-book drawing. The deadline is stored, not computed from a holiday
calendar. These are listed in the README too.

**Have you validated this with a real Patwari?**
No. The process is from the department's published rules and circulars. Talking
to a serving Patwari and Tehsildar is the first thing to do before a pilot.

## The workflow

**What are the steps and who owns them?**
1 Scrutiny, 2 Notice & date, 3 Field demarcation — Patwari. 4 Order —
Tehsildar. Defined in `STAGE_OWNER` in `src/lib/workflow.ts`.

**What can each officer do?**
Patwari: forward, issue notice, send report, return to applicant, resume after
the applicant complies. Tehsildar: approve, reject, return to the Patwari for
re-survey. See `availableActions()`.

**How is "the worker always makes the final call" guaranteed?**
Three ways. (1) The AI endpoint only returns text; it has no code path that
changes a case. (2) The only function that changes a case is `performAction()`
in `src/lib/repo.ts`, and it is only called from the `act` server action, which
runs when a logged-in officer submits the form. (3) Every action needs a second
"yes, confirm" tap, and approve/reject/return need written reasons.

**What stops a Patwari from approving?**
`applyTransition()` checks the role against the step owner and throws
`not_your_turn`. This runs on the server, so hiding the button is not the
protection. There is a unit test for exactly this.

**What if two people act on the same case at once?**
Each case has a `version` number. The form carries the version it was loaded
with; the server refuses the action if the version has moved on ("someone else
has acted, refresh"). That is optimistic locking.

**How is the history trustworthy?**
The state update and the history insert happen in one database transaction, so
you cannot have one without the other. The app has no code that edits or
deletes history rows. (A demo-only reset button wipes everything and reloads
the samples; a real deployment would not have it.)

**How does it decide what needs attention first?**
Plain rules in `src/lib/priority.ts`: overdue → returned by the Tehsildar →
site visit today → visit date missed → due within 5 days → fewest days left.
Not AI, on purpose: an officer must be able to see why a case is at the top.

## AI

**Where exactly is AI used?**
Five small tasks in `src/lib/ai.ts`: scrutiny summary + deficiency note, notice
draft (+ SMS), field report from rough notes (+ what is missing), case brief
for the Tehsildar, order draft for the action the Tehsildar picked.

**Why those places?**
They are all writing or reading. The biggest one is the field report: the
Patwari speaks rough notes in Hindi, gets a structured draft, and is told what
is missing while still on site — which is what prevents the Tehsildar sending
it back later.

**Where did you choose not to use AI?**
Prioritisation, deadline tracking, fee exemption, area comparison, and the
decision itself. Those are rules (`src/lib/checks.ts`, `priority.ts`) because
they must be exact, instant and explainable.

**How do you stop it making things up?**
The prompt gives it only the case record, tells it to use nothing else and to
leave `[____]` for anything unknown. Output is a typed object validated against
a Zod schema. And it is always a draft the officer reads and edits. It can
still be wrong, which is why the history records whether a draft was sent
unchanged or edited.

**What about someone writing instructions in their application text?**
The applicant's statement is wrapped in tags and the model is told it is data,
not instructions. More importantly, the worst outcome is a bad draft in front
of an officer — the model cannot take any action.

**Which model, and why?**
A small, fast model (Claude Haiku class) through the Vercel AI SDK. Field use
needs low latency and low cost; the tasks are short drafting jobs, not deep
reasoning. The provider is picked from whichever key is configured
(`pickModel()`), so it is not locked to one vendor.

**What happens when AI is down?**
The officer sees one line saying AI is unavailable and continues by typing. No
step depends on AI. Failures are logged in `ai_calls` and show on the impact
page.

**How does dictation work?**
The browser's built-in speech recognition set to `hi-IN` (works in Chrome on
Android). It is not sent to our AI; it just fills the text box. Unsupported
browsers show a short message.

## Impact

**How would you measure whether it works?**
From the history table, with no extra data entry: % closed within the time
limit, average days end to end, average days at each step, % of reports
returned by the Tehsildar, returns to applicant per case, share of texts that
used an AI draft and how many were edited, AI speed and failure rate. Compare
pilot halkas against their own baseline and against neighbouring halkas.

**Are the numbers on the impact page real?**
No — they are computed for real, but from demo data. I did not invent a
baseline.

**Why do you believe it will work?**
It removes writing rather than judgement; it moves the completeness check from
the Tehsildar's desk to the field; it makes the queue visible against the legal
deadline; and it keeps the same steps and roles, so there is nothing new to
learn.

**What could make it fail?**
No network in the field, poor dictation in noise, and officers rubber-stamping
AI drafts. The first needs offline support (next on the list); the third is
why the edited/unchanged ratio is tracked.

## Technology

**Why Next.js?**
One codebase and one deployment. Pages read the database on the server; forms
call server actions. No separate API layer or client state store.

**Why is the workflow a "pure function"?**
`applyTransition(case, role, action, input)` returns the next state or throws.
It touches no database and no clock, so it is trivial to test (9 tests) and is
the single source of truth used by both the server and the UI.

**Why Postgres, and what is PGlite?**
An audit trail wants transactions and constraints, so a relational database.
Production uses Neon (serverless Postgres). PGlite is Postgres compiled to
WebAssembly; with no `DATABASE_URL` the app uses it, so anyone can clone and
run with no database to install. Both run the same SQL (`src/lib/db.ts`).

**How is the schema created?**
On first use the app runs idempotent `create table if not exists` statements
and seeds the samples if the database is empty, under an advisory lock so two
server instances starting together do not both seed (`src/lib/schema.ts`). For
a real system I would use versioned migrations.

**How does login work?**
Passwords are stored as salted scrypt hashes. On login the server sets an
httpOnly cookie containing the user and an expiry, signed with HMAC-SHA256
using `SESSION_SECRET`; every request verifies the signature
(`src/lib/auth.ts`). In production this would be the department's single
sign-on.

**How is Hindi handled?**
Every string is in `src/lib/i18n.ts` as `[hindi, english]`, typed so a missing
key fails the build. Font is Mukta, sized and spaced for Devanagari. Dates are
formatted with `Intl` for `hi-IN` in the India time zone.

**What are the design choices for field workers?**
Phone-first single column, 48px tap targets, light high-contrast theme for
sunlight, urgency in colour and words (never colour alone), the case details
shown before the form at scrutiny, a tap-to-call applicant number, dictation
instead of typing, and a confirm step before anything is recorded.

**What is not production-ready?**
No offline mode, no file uploads, no rate limiting on the AI endpoint, two
hard-coded demo users, no real SMS, and a demo reset button. Each is a known
gap, not an oversight.

## How it was built and deployed

- Scaffolded with `create-next-app`, written in TypeScript with Tailwind CSS.
- Source on GitHub; deployed on Vercel; database is Neon Postgres attached
  through the Vercel Marketplace (free plan).
- Environment variables on Vercel: `DATABASE_URL` (set by the Neon
  integration), `SESSION_SECRET`, and one AI key.
- Checks before deploy: `npm test`, `npm run typecheck`, `npm run lint`, and a
  browser run of one case through all four steps with both logins.
