# household-budget-site

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/mama780909-lgtm/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/mama780909-lgtm/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

**Household Budget Book** — a working household budget site that runs in a web browser from its own static files, with no build step and no network request. It opens on the Miller family's book for November 2026, with real figures already in place: $6,611.40 of income, $3,000.66 of spending, and two categories already over their caps, flagged on the dashboard.

Four pages, each reached from the nav:

- **Dashboard** — the month at a glance: income, spending, what's left over and the savings rate; a donut of where the money went with a per-category legend; budget-watch alerts for any category at 80% of its cap or over it; and the most recent entries.
- **Transactions** — add an income or spending entry (type, category, note, amount, date), filter the month's list to income or spending, and delete entries. The month switcher at the top walks the book backwards and forwards.
- **Budgets** — a monthly cap per spending category, with a progress bar, what's left (or how far over) and an inline form to change the cap; the dashboard alerts follow the same numbers.
- **Insights** — a six-month income-versus-spending trend with each month's leftover, and the biggest spending categories since the book began.

Everything is saved in the browser's localStorage, so the book persists between visits and works fully offline. The site's source is split by job under `app/`: `data.js` (categories, the seeded book, storage and the totals), `views.js` (the four pages and their SVG charts) and `main.js` (routing, the month switcher and the forms), styled by `style.css`.

## Run it

Serve `app/` with the small development server and open it in a browser:

```sh
node serve.ts          # http://localhost:8080
```

Or rehearse the hand-in exactly as the grader runs it (copies `app/` and `screenshots/` out and writes `dossier.json` with the vendored make.fun library in `vendor/`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The screenshots in `screenshots/` are real renders of this site's own code (three desktop views at 1280×800 and the Insights page at a 390×844 phone size); `shots.json` lists which view each one shows.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
