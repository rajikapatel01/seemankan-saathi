# सीमांकन साथी · Seemankan Saathi

A Hindi-first workflow tool for the **Patwari** and the **Tehsildar** who handle
land demarcation (सीमांकन) applications in a Madhya Pradesh tehsil.

- **Live:** https://seemankan-saathi.vercel.app
- **Demo logins** (also shown on the login screen — tap a card to fill it in):

  | Role | Username | Password | Does |
  |---|---|---|---|
  | पटवारी (field officer) | `patwari` | `demo1234` | scrutiny, notice, field demarcation |
  | तहसीलदार (deciding officer) | `tehsildar` | `demo1234` | final order: approve / reject / return |

- The interface is in Hindi; the **English** button in the header switches it.
- All people, khasra numbers and phone numbers in the demo are invented.
  **प्रभाव → डेमो रीसेट करें** reloads the sample cases at any time.

![Work list](docs/screenshots/worklist.png)

---

## 1. The problem, and who it affects

When a farmer is not sure where their land ends — a neighbour has ploughed over
the bund, a wall is going up, the land is being sold — they apply for
**सीमांकन** under section 129 of the M.P. Land Revenue Code, 1959. The Patwari
checks the papers, fixes a date, notifies the adjoining landholders (सरहदी
कृषक), measures the land on site in front of them, writes a report with a
panchnama, and the Tehsildar passes the order.

It is a notified service under the M.P. Public Services Guarantee Act with a
time limit of 30 working days (the monsoon and standing-crop periods are
excluded). The measuring itself takes a morning. The delay builds up around
it:

- **The Patwari's pending work lives in a paper register and in their head.**
  One Patwari covers several villages. Nothing tells them which case crosses its
  time limit this week or which site visit is today.
- **Writing is the bottleneck, not measuring.** The notice to every neighbour
  and the field report are written by hand in formal Hindi, usually later, at
  the office, from memory. That is where days are lost and where details go
  missing.
- **Incomplete reports bounce.** If the report does not say the affected
  neighbour was notified and present, the Tehsildar must send it back and the
  farmer waits for a second visit.
- **The applicant is told "come back later"** when a paper is missing, without
  anything in writing they can act on.
- **Nobody can answer "where is my application and why?"** without finding the
  file.

Who it affects: the farmer (often in an active dispute with a neighbour, where
delay turns into a fight or a court case), the Patwari (blamed for pendency they
cannot see), and the Tehsildar (accountable for a time limit with no view of the
queue).

## 2. What the application does

A case moves through **four steps**. The first three belong to the Patwari, the
last to the Tehsildar.

| # | Step | Who | What they do | Possible actions |
|---|---|---|---|---|
| 1 | **आवेदन जाँच** Scrutiny | Patwari | Tick three checks: documents complete, fee paid or exempt, name/khasra/area match the land record | Forward · Return to applicant |
| 2 | **सूचना व तिथि** Notice & date | Patwari | Fix the visit date and time, issue the notice to the applicant and every adjoining landholder | Issue notice |
| 3 | **स्थल सीमांकन** Field demarcation | Patwari | On site: measured area, encroachment, who was present, witnesses, the report, and a recommendation | Send report to Tehsildar · Return to applicant |
| 4 | **तहसीलदार आदेश** Order | Tehsildar | Read the report and the checks, write the order | **Approve · Reject · Return to Patwari for re-survey** |

Around that:

- **Work list.** Opens on "पहले ये देखें" (attend to these first): overdue
  cases, cases the Tehsildar sent back, today's site visits, then by days left.
  Every row shows *why* it is where it is. Counters for pending, overdue, due
  within 5 days and visits today.
- **Return to applicant** pauses a case with a written reason; the Patwari
  resumes it when the applicant complies.
- **Automatic checks** (plain rules, not AI): missing documents, unpaid fee and
  the SC/ST-under-10-acres exemption, standing crop, measured area vs. recorded
  area, encroachment, and any adjoining landholder not named as present.
- **Case history.** Every action is a row: who, role, when, what, their written
  reason, and whether the text started from an AI draft and was edited. History
  rows are only ever added.
- **The officer always decides.** Every action is a button the officer presses
  and then confirms. Reject, return and approve all require written reasons.
- **Impact page**, computed live from the history (section 4).

**Deliberate simplifications.** Applications arrive already filed (in reality
through a Lok Seva Kendra), so there is no applicant-side portal. The Revenue
Inspector, who in many tehsils does or supervises the measurement, is folded
into the Patwari role to keep two logins. Documents are a checklist, not
uploads. The map (नक्शा) and field-book sketch are not digitised. The time limit
is stored per case rather than computed from a working-day calendar.

## 3. Where AI helps, and why

AI is used for **language**, never for the decision and never for anything a
rule can do.

| Step | AI does | Why it genuinely helps |
|---|---|---|
| Scrutiny | Summarises the applicant's free-text statement, points out what the form fields do not show (e.g. "name is not in the record — mutation pending"), and drafts the deficiency note in plain Hindi | The statement is where the real story is; a clear written note means the applicant comes back once, with the right paper |
| Notice | Drafts the formal notice naming every adjoining landholder with khasra, date, time, plus a short SMS version | Pure boilerplate assembled from data already in the case; today it is copied out by hand per neighbour |
| Field | Turns the Patwari's **spoken or typed rough notes** into a structured report/panchnama draft, and lists what is missing (basis of measurement, a neighbour's presence, witnesses, objections) **while they are still on site** | The biggest time sink, and the main reason reports bounce. Hindi dictation (🎙 बोलकर लिखें) means no typing in a field |
| Order | Gives the Tehsildar a case brief and points to verify; drafts the order text for the action **the Tehsildar has chosen** | Faster reading of a long report; the brief is explicitly told not to suggest a decision |

Guard-rails, all enforced in code:

- The model has **no tools and no write access**. Its output only ever appears
  as a draft; the officer must press "put this draft in the box below", can edit
  it, and then presses and confirms the action themselves.
- It is told to use only facts from the case record and to leave `[____]` where
  something is unknown rather than invent it.
- The applicant's statement and the officer's notes are passed as quoted data,
  and the model is told not to follow instructions inside them.
- The server re-reads the case from the database for every AI request and only
  answers for the step that is on that officer's desk.
- **AI is optional at every step.** If it is slow or down, the officer sees one
  line ("AI is unavailable, you can write it yourself") and carries on.
- Prioritisation and compliance checks are deliberately **not** AI, so an
  officer can always see exactly why a case is flagged.

## 4. Measuring impact

Everything below is computed from the app's own history table — no extra
reporting by staff. The **प्रभाव** page shows it live.

| Metric | What it shows | Direction |
|---|---|---|
| % of cases closed within the time limit | The outcome the Act actually demands | ↑ |
| Average days from application to order | End-to-end speed for the farmer | ↓ |
| Average days spent at each step | *Where* the time goes — tells you what to fix next | ↓ at Notice and Field |
| % of field reports returned by the Tehsildar | Report quality; each return costs the farmer a second visit | ↓ |
| Returns to applicant per case | Whether deficiency notes are clear enough to be fixed once | ↓ |
| Share of officer texts that started from an AI draft, and how many were edited | Whether the AI is actually useful (used) and actually reviewed (edited) | used ↑, edited not ≈ 0 |
| AI response time and failure rate | Whether it is usable on a field phone | ↓ |

How I would run it: record one month of baseline from the paper register in two
or three halkas, then compare the same halkas after rollout, against
neighbouring halkas that have not switched. I have not invented a baseline
number here because I do not have one.

Why I think it will work:

1. **It removes writing, not judgement.** The Patwari already knows what
   happened on site; the tool turns two minutes of speaking into the report.
2. **It moves the completeness check to the field.** Being told "you have not
   recorded whether the southern neighbour was present" while standing in the
   field is worth more than being told a week later by the Tehsildar.
3. **The queue is finally visible** to both officers, ordered by the deadline
   they are legally held to.
4. **It asks for nothing new.** Same steps, same roles, same documents as the
   paper process — on the phone the Patwari already carries.

What would make it fail: no signal in the field (it needs a connection today),
dictation quality in noisy conditions, and officers accepting AI drafts
unread — which is exactly why the used/edited ratio is tracked.

## 5. Main technical decisions

| Decision | Why |
|---|---|
| **Next.js 16 (App Router) + TypeScript, one deployable** | Server Components read the database directly, Server Actions handle every mutation; no separate API or client state library to keep in sync |
| **The workflow is one pure function** (`src/lib/workflow.ts`) | Who may do what at which step, and what each action requires, lives in one file with no database or framework. The server runs it inside the transaction, the UI uses it to decide which buttons to show, and 9 unit tests cover it |
| **State change + history row in one transaction, with an optimistic version lock** (`src/lib/repo.ts`) | A case can never change without a history entry; two officers acting on a stale screen cannot overwrite each other |
| **Postgres (Neon) in production, PGlite locally** | Real relational integrity for an audit trail; PGlite is Postgres compiled to WASM, so a fresh clone runs with zero setup on the same SQL |
| **Rules for facts, AI for language** | Deadlines, fee exemption and area mismatch are deterministic, instant and explainable; the LLM only drafts and summarises |
| **A small fast model, typed outputs** (Vercel AI SDK, `Output.object` + Zod) | Each AI task returns a validated object, not free text to parse; a Haiku-class model keeps latency and cost low on a phone. Provider is chosen by whichever key is set |
| **Own minimal auth** (scrypt password hashes, HMAC-signed httpOnly cookie) | Two fixed roles; a full identity provider would be more code than the app. In production this would be the department's SSO |
| **Hindi-first with a small typed dictionary** (`src/lib/i18n.ts`) | Every string is `[hindi, english]`; a missing key is a compile error. Case data and AI drafts stay in Hindi in both modes because that is the language of the record |
| **Mobile-first, light, large targets** | Read outdoors on a mid-range Android phone: 48px tap targets, 17px Mukta with generous line-height for Devanagari, one accent colour, red/amber reserved for urgency |
| **No caching** | Every screen is live, per-officer case data |

What I would do next: offline capture for the field step with sync on
reconnect, document and panchnama photo upload, SMS delivery of notices, the
Revenue Inspector as a third role, a working-day calendar for the time limit,
and rate limiting on the AI endpoint.

## 6. Run it locally

Needs Node 20+.

```bash
git clone https://github.com/rajikapatel01/seemankan-saathi.git
cd seemankan-saathi
npm install
npm run dev          # http://localhost:3000
```

That is all: with no environment variables the app creates an embedded
Postgres in `./.data`, loads the sample cases, and runs. Log in as `patwari` or
`tehsildar` with `demo1234`.

For AI drafts, copy `.env.example` to `.env.local` and set **one** of
`ANTHROPIC_API_KEY`, `GOOGLE_GENERATIVE_AI_API_KEY` or `AI_GATEWAY_API_KEY`.
Without a key the whole workflow still works; the AI buttons just report that AI
is unavailable.

```bash
npm test             # workflow rules (node:test)
npm run typecheck
npm run lint
```

## 7. Code map

```
src/lib/workflow.ts     the state machine (pure) + workflow.test.ts
src/lib/repo.ts         all database reads/writes; performAction() is the only writer
src/lib/priority.ts     "what needs attention first" rules
src/lib/checks.ts       automatic (non-AI) checks
src/lib/ai.ts           the five AI tasks: prompts + output schemas
src/lib/schema.ts       tables, seeding, demo reset      src/lib/seed.ts  sample cases
src/lib/db.ts           pg / PGlite behind one interface
src/lib/auth.ts         session cookie                   src/lib/i18n.ts  all strings
src/app/actions.ts      server actions (login, act, reset)
src/app/api/ai/route.ts AI endpoint
src/app/(app)/page.tsx          work list
src/app/(app)/a/[id]/page.tsx   case page
src/app/(app)/impact/page.tsx   impact
src/components/StepPanel.tsx    the step form, AI box, dictation
```

More detail on the reasoning, written as questions and answers:
[docs/EXPLAINER.md](docs/EXPLAINER.md).

## Sources for the process

- M.P. Revenue Department — Land Revenue Code and the Demarcation Rules, 2018:
  https://revenue.mp.gov.in/page/madhya-pradesh-land-revenue-code-
- Circular on demarcation as a Lok Seva Guarantee service (30 working days,
  documents, fee exemption): https://www.indianemployees.com/circular/details/भूमि-का-सीमांकन-करना
- M.P. Land Revenue Code (Demarcation) Rules, 2018:
  https://www.indianemployees.com/acts-rules/details/madhya-pradesh-land-revenue-code-demarcation-rules-2018
- M.P. Vidhan Sabha replies describing the section 129 procedure:
  https://mpvidhansabha.nic.in/house%20proceedings/ques300725.htm

The step-by-step field practice (notice to adjoining holders, panchnama,
Tehsildar's confirmation) is modelled on how the process is commonly described;
I have not verified it with a serving Patwari, and that conversation is the
first thing I would do before a pilot.
