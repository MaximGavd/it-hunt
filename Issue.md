# Confirmed issues

## 1. Application updates do not say what happened when the employer message is empty

- **Status:** [FIXED]
- **Verification (2026-11-28):** Browser MCP on the isolated fix worktree showed Screening,
  Interview, Offer, and Hired on the four empty-message updates. `npm test`, `npm run types`,
  `npx eslint .`, `npm run format:check`, and the production build passed.
- **Environment:** Local application at `http://127.0.0.1:8000`; demo candidate account.
- **Location:** `/applications`, “Messages from employers”.
- **Reproduction:**
  1. Sign in as the demo backend candidate with MAIB application updates that have no message body.
  2. Open `/applications` and inspect the MAIB update cards.
- **Expected:** Each status-change notification identifies the action or stage, even when the employer
  has not written a message. Employer-written text, when present, should be distinguishable from the
  status update.
- **Actual:** Four cards show MAIB, the vacancy title, and a relative time, but no action, stage, or
  message. They cannot be distinguished from one another.
- **Evidence:** The page's Inertia notification data contains four `application.advance` entries
  with empty messages and stages `screening`, `interview`, `offer`, and `hired`; none of these stages
  appears in the corresponding cards. These are advance events, not an explicit `invite` event.
- **Expected behavior source:** `specs/001-it-hunt-mvp/spec.md` FR-010 requires status-change
  notifications; `specs/017-redesign-applications/spec.md` acceptance criterion 4 specifies a type
  chip. `app/Notifications/ApplicationStageChanged.php` also provides action/stage summaries for email.

## 2. Active applications empty state incorrectly says there are no applications

- **Status:** [FIXED]
- **Verification (2026-11-28):** Browser MCP on the isolated fix worktree showed “No active
  applications.” and the hired application under Closed. `npm test`, `npm run types`, `npx eslint .`,
  `npm run format:check`, and the production build passed.
- **Environment:** Local application at `http://127.0.0.1:8000`; demo candidate account.
- **Location:** `/applications`, Active filter.
- **Reproduction:**
  1. Sign in as the demo backend candidate whose only application is in the hired stage.
  2. Open `/applications` with Active selected, then select Closed.
- **Expected:** The Active empty state indicates that there are no active applications, rather than
  claiming that the candidate has never applied.
- **Actual:** Active shows “No applications yet.” even though Closed shows one MAIB application.
- **Evidence:** The filter displays `Active · 0` and `Closed · 1`; selecting Closed reveals the
  MAIB Backend Developer application with the Hired status.
- **Expected behavior source:** `specs/017-redesign-applications/spec.md` distinguishes an empty
  application list from the Active and Closed filters and classifies hired applications as closed.
