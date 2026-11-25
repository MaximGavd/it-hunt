# hunt decisions

Open items the unattended run cannot settle. The run appends here and skips every phase that depends
on the item. Answer by editing the status and the answer; then re-run.

Source: "Implementation plan: the AI model on IT-Hunt", stage 2.

## D1 Provider for matching and parsing
Status: OPEN
Options: Anthropic, OpenAI, local model through Ollama (config/ai.php lists all three).
Recommendation: Anthropic. Already wired for translation (key, driver binding, privacy rules).
Blocks: AI model tasks 3.1 to 3.6.

## D2 Model per task
Status: OPEN
Options: small fast model, or a stronger one.
Recommendation: claude-haiku-5-5 for scoring and parsing; move a task to claude-sonnet-5-5 only where
the eval set shows a gap. Check current pricing first.
Blocks: cost.

## D3 Embeddings
Status: OPEN
Options: same provider, a separate embedding vendor, or skip vector search for now.
Recommendation: check whether the chosen provider offers embeddings; if not, pick another or defer.
The keyword path already works and is labelled.
Blocks: 3.7.

## D4 Database for vectors
Status: OPEN
Options: Postgres with pgvector, or no vectors. The vector migration is Postgres-only.
Recommendation: confirm production runs Postgres.
Blocks: 3.7.

## D5 What the model sees
Status: OPEN
Options: full resume text, or masked text only.
Recommendation: masked text only (reuse TextMasker). No names, emails, phones or user ids. Log
metadata, never content.
Blocks: all of stage 3.

## D6 Budget and caps
Status: OPEN
Options: none, or a daily cap with a hard stop.
Recommendation: a daily cap in config like the translation budget. At the cap, fall back.
Blocks: 3.3.

## D7 "For you" threshold and wording
Status: OPEN
Options: keep AI_FOR_YOU_CONFIDENCE=0.75 or change it; label scores as AI or keyword.
Recommendation: keep 0.75 until the eval set says otherwise; always show which kind of score it is.
Blocks: 3.8.

## Redesign items (frame 3, "queued for a human")
- Q10 "For you" tag logic: product behaviour the boards do not define.
- Role choice at sign-up, notification content, profile strength formula, save and share, AI-drafted
  descriptions: behaviour the boards do not define.
- A provider key and the production database: missing access.
