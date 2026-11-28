# Regression Log: Live Currency Switch

Every finding diagnosed while independently verifying spec 004, one section per finding, each
carrying five parts: **Symptom**, **Location**, **Reproduction**, **Impact**, **State**. The log is
append-only — an entry's state is updated by the change that resolves it and the entry itself is
never deleted. Latent findings are recorded with the condition that would make them fire.

State vocabulary: `Open` — diagnosed, not yet fixed. `Resolved (<date>)` — fixed, with the change that
did it named. `Latent` — real but unreachable under the current configuration, with its trigger
stated.

## Finding 1 — Mid-tier mobile INP for NFR-300 cannot be measured in this environment

**Symptom**: NFR-300 requires currency change to stay within INP < 200ms on mid-tier mobile. This
verification browser has no Event Timing entries (`performance.getEntriesByType('event')` length 0)
and no mid-tier mobile hardware. The desktop INP proxy on the available search list was 86.2ms from
currency-confirm `keydown` to salary DOM update, on 7 visible vacancy salaries — not 50.

**Location**: NFR-300 mid-tier mobile INP clause. Measurement taken on `http://127.0.0.1:8000/jobs`
after a keyboard currency change (USD → EUR). `VacancySalary` compact rows on search; rate snapshot
845–907 bytes.

**Reproduction**: With the app serving at `http://127.0.0.1:8000`, open `/jobs`, install
`PerformanceObserver({ type: 'event', buffered: true })`, change footer currency. Event Timing
length stays 0. `curl` of `/jobs?per_page=50` returns `meta.total` 7 and `results_len` 7 — there are
not 50 cards to measure without writing vacancies, which this verification must not do. No mid-tier
mobile device is attached.

**Impact**: The testable desktop proxy is under 200ms, so this is not a measured INP failure. The
mid-tier mobile clause of NFR-300 stays unverified. Public vacancy navigation completed in 222ms
(`loadEventEnd`) with an empty Largest Contentful Paint entry list, so LCP < 2.0s was also not
recorded as a Lighthouse figure.

**State**: Latent — fires as a measurement gap whenever mid-tier mobile INP cannot be recorded; the
desktop 7-row proxy passed at 86.2ms on 2026-10-18.
