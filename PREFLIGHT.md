# PREFLIGHT — Night Shift (WeMakeDevs) — 17 Dec 2026

Deadline: 23 Dec 2026 23:59 IST = **24 Dec 2026 01:29 WIB**. Prizes $1,500 / $1,000 / $1,000
cash + AirPods morning-report bonus + Keychron social bonus. Solo, worldwide, online.
Official: https://www.wemakedevs.org/hackathons/nightshift

## Verdict: FEASIBLE on free model paths (no card, no KYC, no paid model)

### Tirion (build side)
- Installed and verified: `tirion 0.5.0.983` at `~/.local/bin/tirion`.
  Installer script was read before running (6,928 lines): no sudo, installs to
  `~/.local/bin`, verifies SHA-256 + SonarSource GPG signature of the release
  archive. Ran with `--no-app --no-shell-update`. Output: "Verified the release
  signature… Installed Tirion 0.5.0.983".
- Free model routes proven from the binary itself (`tirion providers list`,
  `tirion help providers`):
  - `ollama` preset → `http://localhost:11434/api`, no auth for local server.
  - `lmstudio`, `llamacpp`, `vllm`, `omlx` local presets, status `ok`.
  - `openai_compatible` — "OpenAI-compatible (custom)": set `base_url` in
    `[provider_profiles.openai_compatible]`, key via environment source or
    `tirion auth set openai_compatible`. So an existing free OpenAI-compatible
    endpoint (e.g. the Milionseek/Xingchi access already on this machine) can
    power Tirion **without extracting/printing any key** — the key must be wired
    in via env/secure flow by the owner side, not copied out of Codex config.
- Official page confirms: "Tirion is free while it's in beta… You pay for your
  own AI model usage, or you can run a free local model with Ollama or LM Studio."

### Omega (run side)
- Installed from npm: `@future-agi/omega-core`, `-sdk`, `-memory` **1.4.2**
  (official scope; never `@omega/*`). Node v24.22.1 ≥ 22.18 ✔.
- Free model routes proven in code + docs:
  - `chatCompletionsModel({ baseUrl, model, apiKey? })` — any Chat Completions
    server (docs.futureagi.com "Use a local model": Ollama `qwen2.5:3b` recorded run).
  - `ollama:<model>` native provider; CLI gateway via `OMEGA_MODEL_BASE_URL`.
  - `echoModel()` keyless deterministic provider (used for tests/drill; honest
    label in every report — **not** a substitute for a real model in the 6h run).

### Local Ollama feasibility on this VM
- RAM 7.8 GiB total, ~1.3 GiB available at check time, 1 GiB swap, 4 CPU,
  disk 136 GiB free. Ollama not installed yet.
- `qwen2.5:3b` (the model in WeMakeDevs' own walkthrough, ~1.9 GB) is borderline
  but plausible; `qwen2.5:1.5b` is safer. Tool-calling quality at that size is
  weak — our design does not depend on it (deterministic evidence, model only
  explains/reviews).
- Preferred path: custom free endpoint for both Tirion and Omega (better model,
  zero RAM cost), Ollama as fallback.

## Built so far (~/workspace/night-shift/)
Chore: **Sonar Night Crew** — docs-drift (README scripts vs package.json) +
dependency drift + TODO/FIXME + SonarQube issue digest, overnight.
- `src/evidence.mjs` — deterministic evidence collector (facts never from model).
- `src/shift.mjs` — Omega workflow `input → inspect → review → output`, two agent
  roles (inspector/reviewer), checkpoint-to-disk (atomic rename) on every
  `workflow.checkpointed`, timestamped `runs/<id>.jsonl`, morning report
  `runs/<id>.md`, `start|resume|overnight` CLI, `PAUSE_FOR_DRILL` pull-the-plug hook.
- `overnight.sh` — 6h shift, pass every 15 min, shift summary with failures kept.
- `sample-service/` — README promises `npm run demo`, package.json has `demo:local`.
- `README.md`, `.env.example`, `sonar-project.properties`,
  `tirion-settings.example.toml` (shape only, no key).

### Verified by running
- `npm test` — **5/5 pass** (evidence parsing, drift/markers/Sonar digest,
  free-model provider selection, end-to-end echo pass).
- `node src/shift.mjs start first-pass` — succeeded; report flags
  `Missing scripts: demo`.
- **Pull-the-plug drill**: started with `PAUSE_FOR_DRILL=1`, SIGKILLed after the
  `inspect` checkpoint, then `resume recovery-demo` — succeeded, and the log
  shows `inspect` finished **exactly once**, `review` once. No repeated work.
- Overnight smoke (5s/2s overrides): 3 passes succeeded + summary written.
  (Smoke only — the real 6h run is still to do, with a real free model.)

Note: the scaffold above was written before Tirion had a model wired in. To
satisfy "built with Tirion" credibly, the next build iterations (improvements,
fixes from SonarQube findings) must be done **in Tirion** once its free model is
configured, and shown in the demo video. Do not claim otherwise.

## Remaining steps (in order)
1. **Wire free model into Tirion** — either (a) owner-side env/secure wiring of the
   existing free OpenAI-compatible endpoint into `openai_compatible` profile, or
   (b) install Ollama + `qwen2.5:1.5b/3b`. Then do a real Tirion build session on
   this repo (screen-recordable for the demo).
2. **GitHub public repo** (browser/account step, separate): create, push `main`.
   Repo must be started during the hackathon — it was (17 Dec).
3. **SonarQube Cloud**: sign up with GitHub (free for public), import repo,
   quality gate passing on `main`; connect Tirion via `/config vortex`.
4. **WeMakeDevs registration** + project page (browser step).
5. **Real 6-hour unattended run** with the free model: `./overnight.sh <repo>`,
   keep `runs/` logs + summary in the repo. Start no later than ~23 Dec morning WIB.
6. **Demo video ≤3 min**: Tirion building + SonarQube checks, agents working,
   pull-the-plug test, 6h timestamps + morning report.
7. **Feedback form** on Tirion + Omega (required submission item).
8. Optional bonuses: X + LinkedIn posts tagging Sonar/Future AGI/WeMakeDevs
   (Keychron), star Omega on GitHub (HomeView draw), morning-report polish (AirPods).

## Gates / blockers
- No paid gate found. Registration/SonarQube/GitHub are account steps (browser),
  free for public projects; winners may face payout KYC later — that is a
  decision for the user only if we win.
- Only real risk: model quality if forced onto tiny local Ollama, and RAM pressure
  on this VM during a 6h local-model run. Custom-endpoint path avoids both.
