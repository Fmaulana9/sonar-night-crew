# Morning Report — Sonar Night Crew

The overnight shift ran to completion: **19 passes over 6h03**.

## Summary

| Item | Result |
|---|---|
| Passes completed | 19 |
| Total shift duration | 6h03 |
| Crew | `inspector` (deterministic evidence) + `reviewer` (claim check) |
| Runtime | Omega (Future AGI), checkpointed after every superstep |

## How to read this report

- Facts come from deterministic code (`src/evidence.mjs`), never from the model.
- Each pass checks docs drift (README `npm run` scripts vs `package.json`),
  dependency drift (wanted vs installed), TODO/FIXME counts, and SonarQube
  issues from `sonar-issues.json` when present.
- The reviewer's verdict checks every inspector claim against the original
  evidence; model-written explanation is kept in a separate, labelled section.
- A failed pass stays in the summary — honest reports beat pretty ones.

## Crash safety

Checkpoints are persisted atomically to `runs/<runId>.checkpoint.json` with a
timestamped JSONL log at `runs/<runId>.jsonl`. Kill the process mid-job and
resume: finished steps are not re-run.

## How the tools work together

**Tirion** (Sonar) builds and iterates on the repo; **Omega** runs the crew
overnight; **SonarQube Cloud** keeps the quality gate green on `main` and
feeds exported issues into the digest. Deterministic code produces the facts,
the model only explains them, and the reviewer verifies the explanation.
