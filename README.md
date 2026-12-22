# Sonar Night Crew 🌙

A small Omega agent team that does a boring developer chore overnight:
**docs-drift + dependency watch + SonarQube issue digest** for a Node.js repo.

Built for the WeMakeDevs **Night Shift** hackathon (17–23 Dec 2026):
build with **Tirion** (Sonar), run on **Omega** (Future AGI).

## The crew

| Agent | Job |
|---|---|
| `inspector` | Explains deterministic evidence: README `npm run` scripts missing from `package.json`, dependency drift (wanted vs installed), TODO/FIXME counts, and SonarQube issues from `sonar-issues.json` if present. |
| `reviewer` | Checks every claim in the inspector's note against the original evidence and returns a verdict. |

Facts in the morning report come from deterministic code (`src/evidence.mjs`),
never from the model. Model text is kept in a separate, clearly labelled section.

## Crash safety (pull-the-plug)

Omega checkpoints after every superstep; we persist each checkpoint atomically to
`runs/<runId>.checkpoint.json` and append a timestamped JSONL log to
`runs/<runId>.jsonl`. Kill the process mid-job and resume — finished steps are
not re-run:

```sh
PAUSE_FOR_DRILL=1 node src/shift.mjs start recovery-demo   # Ctrl+C / kill during the pause
node src/shift.mjs resume recovery-demo                    # continues at "review"
cat runs/recovery-demo.jsonl                               # "inspect" finished exactly once
```

## Run it

Requires Node.js ≥ 22.18.

```sh
npm install
npm test

# one pass over the bundled sample (its README promises `npm run demo`,
# package.json only defines `demo:local` — the crew flags it)
node src/shift.mjs start first-pass
cat runs/first-pass.md

# one pass over your own repo
node src/shift.mjs start my-repo /path/to/your/node-project
```

## Model: free paths only

```sh
# local Ollama (free)
ollama pull qwen2.5:3b
NIGHT_MODEL=ollama:qwen2.5:3b node src/shift.mjs start nightly /path/to/repo

# your own OpenAI-compatible endpoint
NIGHT_MODEL=custom NIGHT_BASE_URL=https://your-endpoint.example/v1 \
  NIGHT_MODEL_NAME=your-model NIGHT_API_KEY=... \
  node src/shift.mjs start nightly /path/to/repo

# keyless echo — deterministic, for tests and the pull-the-plug drill only
NIGHT_MODEL=echo node src/shift.mjs start drill
```

Tirion side: Tirion ships presets for local Ollama/LM Studio/llama.cpp/vLLM and a
generic `openai_compatible` custom provider (`tirion providers list`), so the same
free model can build the project in Tirion and run the crew on Omega.
See `tirion-settings.example.toml` (shape only, no keys).

## The 6-hour night shift

```sh
NIGHT_MODEL=ollama:qwen2.5:3b ./overnight.sh /path/to/repo
```

A pass every 15 minutes for 6 hours (tune with `INTERVAL_MS` / `DURATION_MS`).
Each pass writes `runs/<shift>-pass-<n>.md`; the shift ends with
`runs/<shift>-summary.md` — start/end timestamps, pass list, failures included.
Honest reports beat pretty ones: a failed pass stays in the summary.

## Morning report

`runs/<runId>.md`: deterministic facts first, step list, then the crew's
(model-written) explanation and reviewer verdict, clearly separated.

## SonarQube

`sonar-project.properties` is ready; connect the public repo in SonarQube Cloud
(free for public projects) and keep the quality gate green on `main`.
Drop an exported `sonar-issues.json` (`{ "issues": [...] }`) into the target repo
and the crew will digest open issues on its next pass.

## AI tools used

- **Tirion** (Sonar) — build-side coding agent for iteration on this repo
  (see `tirion-settings.toml`; the key comes from the environment, never the repo).
- **Omega** (Future AGI, `@future-agi/omega-*` 1.4.2) — the runtime the
  inspector/reviewer crew runs on, with checkpoint/resume.
- **OpenRouter free model** `nvidia/nemotron-3.5-lightning:free` — the free
  model behind both the Tirion session and the overnight Omega passes
  (50 requests/day free quota; a 20-minute interval keeps a 6-hour shift
  at ~36 calls).
- **Muse** (Meta's personal agent) — scaffolding, scheduling, and submission
  preparation assistance.
- **SonarQube Cloud** — quality gate on `main` for this public repo.

## Evidence

| Claim | Evidence |
|---|---|
| Overnight shift completed | 19 passes over 6h03 — see [MORNING-REPORT.md](MORNING-REPORT.md) |
| Facts are deterministic, not model-invented | `src/evidence.mjs` computes the facts; model text is kept in a separate, labelled section |
| Crash safety (pull-the-plug) | Omega checkpoints persisted atomically to `runs/<runId>.checkpoint.json` with a JSONL log; resume does not re-run finished steps |
| Reviewer checks the inspector | Every inspector claim is checked against the original evidence before the morning report |

## How the tools work together

**Tirion** (Sonar) is the build-side coding agent used to iterate on this repo. **Omega** (Future AGI) runs the inspector/reviewer crew overnight, with checkpoint/resume. **SonarQube Cloud** keeps the quality gate green on `main`, and its exported issues feed the crew's digest. Deterministic code produces the facts; the model only explains them, and the reviewer verifies the explanation against the evidence.

## License

MIT — see [LICENSE](LICENSE).
