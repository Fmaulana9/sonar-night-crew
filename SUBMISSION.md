# SUBMISSION — Night Shift (WeMakeDevs) — Sonar Night Crew

Deadline: **24 Dec 2026 01:29 WIB** (23 Dec 23:59 IST). Prizes $1,500/$1,000/$1,000
+ AirPods morning-report bonus + Keychron social bonus.
Official: https://www.wemakedevs.org/hackathons/nightshift
Status saat file ini ditulis (18 Dec 2026): scaffold lokal selesai, test 5/5
(re-verified 18 Dec), repo publik https://github.com/Fmaulana9/sonar-night-crew
(commit 075a85dc1f60), **belum** registrasi WeMakeDevs/SonarQube Cloud, run
6 jam asli + sesi Tirion asli **belum** dilakukan. Model gratis yang dicoba
18 Dec: Milionseek suspended, Xingchi chat-completions disabled (Responses
only), OpenRouter free upstream 429, pull model Ollama ditolak policy.
Jangan klaim sebaliknya di form/video.

---

## Paste-ready (English, untuk form WeMakeDevs)

**Project title:** Sonar Night Crew

**Tagline:** A crash-safe Omega agent crew that watches docs drift, dependency
drift, and SonarQube issues overnight — and leaves an honest morning report.

**Description:**

Sonar Night Crew does one boring developer chore while you sleep: it checks
whether your repo still matches its own documentation and dependencies.
Every 15 minutes it collects deterministic evidence from a Node.js repo —
`npm run` scripts promised in the README but missing from `package.json`,
dependency drift (wanted vs installed), TODO/FIXME markers, and open
SonarQube issues (from an exported `sonar-issues.json` when present) — then
two Omega agents work over that evidence: an `inspector` that explains what
drifted, and a `reviewer` that checks every claim in the inspector's note
against the original evidence and returns a verdict.

The design rule: facts never come from the model. The morning report
(`runs/<runId>.md`) lists deterministic facts first, then the model-written
explanation and reviewer verdict in a clearly separated, labelled section —
so a hallucinating model can never invent a missing script or hide a real one.

Crash safety is built in, not bolted on: Omega checkpoints after every
superstep, each checkpoint is persisted atomically to disk with a timestamped
JSONL log. We verified this with a pull-the-plug drill — kill the process
mid-job, resume, and finished steps are not re-run (the log shows `inspect`
finished exactly once). Failed passes stay in the shift summary; honest
reports beat pretty ones.

Free-model only: the crew runs on a local Ollama model or any
OpenAI-compatible endpoint you control. A keyless deterministic "echo" model
exists for tests and the crash drill only, and is labelled as such in every
report — it is not a substitute for a real model in the overnight run.

**Tech stack:** Node.js ≥22.18 (ES modules, zero build step), Omega
(`@future-agi/omega-core` / `-sdk` / `-memory` 1.4.2) for the agent workflow
`input → inspect → review → output` with checkpoint/resume, Tirion (Sonar)
as the build-side coding agent, SonarQube Cloud (`sonar-project.properties`
included, free for public repos), `node --test` (5 tests).

**What's built (verified by running, 17–18 Dec):**
- `src/evidence.mjs` — deterministic evidence collector (docs drift,
  dependency drift, TODO/FIXME, SonarQube issue digest).
- `src/shift.mjs` — Omega workflow, inspector+reviewer roles, atomic
  checkpoint-to-disk, timestamped JSONL log, morning report,
  `start|resume|overnight` CLI, pull-the-plug drill hook.
- `overnight.sh` — 6-hour shift, one pass every 15 minutes, shift summary
  with failures kept.
- `sample-service/` — demo repo whose README promises `npm run demo` while
  `package.json` only defines `demo:local`; the crew flags it.
- Tests 5/5 pass; one echo pass and the kill/resume drill verified locally;
  overnight smoke (short overrides) produced 3 passes + summary.

**Not yet done (do not claim otherwise):** real 6-hour unattended run with a
real free model, a real Tirion build session on this repo, public GitHub
repo, SonarQube Cloud quality gate, WeMakeDevs registration, demo video,
feedback forms.

---

## Remaining steps — urutan + aksi persis

1. **Wire free model** (pilih satu, gratis, tanpa kartu):
   - (a) Endpoint OpenAI-compatible gratis yang sudah ada → Tirion profile
     `openai_compatible` (base_url + key via environment source /
     `tirion auth set openai_compatible`; bentuknya di
     `tirion-settings.example.toml`) dan Omega via `NIGHT_MODEL=custom`
     + `NIGHT_BASE_URL` / `NIGHT_MODEL_NAME` / `NIGHT_API_KEY` di `.env`
     lokal (gitignored, jangan commit). Key di-wire lewat env/secure flow,
     tidak pernah dicetak/di-commit.
   - (b) Fallback lokal: install Ollama + `ollama pull qwen2.5:1.5b`
     (lebih aman di RAM VM ~7.8 GiB; `qwen2.5:3b` borderline), lalu
     `NIGHT_MODEL=ollama:qwen2.5:1.5b`. Tirion punya preset `ollama` bawaan.
   - Lalu **sesi build asli di Tirion** di repo ini (perbaikan dari temuan
     SonarQube / iterasi berikutnya) — ini yang membuktikan "built with
     Tirion" dan harus terekam untuk video. Scaffold awal ditulis sebelum
     model Tirion terpasang; jangan klaim sebaliknya.
2. **GitHub public repo** (langkah akun/browser): buat repo publik
   `sonar-night-crew`, push `main`. Repo dimulai 17 Dec (di dalam periode
   hackathon) — commit awal `058b6d2` membuktikannya, jangan squash/rewrite
   history. Sebelum push: `.gitignore` sudah menutup `node_modules/`,
   `.env*` (kecuali `.env.example`), `*.pem`, `*.key`, checkpoint runs;
   grep secret di tracked files bersih (18 Dec).
3. **SonarQube Cloud**: signup pakai GitHub (gratis untuk repo publik),
   import repo, pastikan quality gate hijau di `main`
   (`sonar-project.properties` sudah siap); hubungkan Tirion via
   `/config vortex`. Ekspor issue ke `sonar-issues.json` di repo target
   supaya crew bisa mendigest-nya di pass berikutnya.
4. **Registrasi WeMakeDevs** + halaman proyek: paste title/tagline/
   description/tech stack di atas, tautkan repo publik.
5. **Run 6 jam asli tanpa pengawasan** dengan model gratis asli:
   `NIGHT_MODEL=... ./overnight.sh <repo>` — simpan `runs/` (log JSONL,
   report per pass, `*-summary.md`) dan commit ke repo sebagai bukti.
   **Mulai paling lambat 23 Dec 09:00 WIB** (selesai ~15:00 WIB, sisa sore
   untuk video + submit); batas keras 23 Dec 15:00 WIB (selesai 21:00 WIB,
   buffer ~4,5 jam sebelum deadline 24 Dec 01:29 WIB). Jangan pakai echo
   model untuk run ini.
6. **Demo video ≤3 menit** (outline di bawah), upload, tautkan di form.
7. **Feedback form Tirion + Omega** — item submission wajib, isi jujur dari
   pengalaman sesi build + run asli.
8. **Bonus opsional:** post X + LinkedIn tag Sonar/Future AGI/WeMakeDevs
   (Keychron), star Omega di GitHub (HomeView draw), poles morning report
   (AirPods — catatan di bawah).

## Demo video ≤3 min — script outline

| Waktu | Isi |
|---|---|
| 0:00–0:20 | Hook: "My README lied to me overnight." Tampilkan sample-service: README janji `npm run demo`, `package.json` cuma `demo:local`. |
| 0:20–0:50 | Build side: sesi Tirion asli di repo ini + SonarQube Cloud quality gate hijau di `main`. |
| 0:50–1:30 | Run side: satu pass Omega live — evidence deterministik masuk, inspector menjelaskan, reviewer memberi verdict; tunjukkan morning report (fakta dulu, teks model terpisah berlabel). |
| 1:30–2:10 | Pull-the-plug: kill proses di tengah job, `resume`, tunjukkan log JSONL — `inspect` selesai tepat sekali, tidak ada kerja diulang. |
| 2:10–2:45 | Bukti 6 jam: timestamp awal/akhir `*-summary.md`, daftar pass (termasuk yang gagal kalau ada), report pagi final. |
| 2:45–3:00 | Penutup: free-model only (Ollama/endpoint sendiri), link repo, "facts never come from the model." |

## Morning-report bonus (AirPods) — catatan

- Report sudah memisahkan fakta deterministik dari teks model berlabel —
  itu nilai jual utamanya; tonjolkan di video (1:10–1:30) dan deskripsi.
- Poles sebelum run asli (kecil, aman): judul report berisi tanggal +
  verdict satu baris di paling atas ("1 missing script, 0 failed passes"),
  supaya terbaca sekilas di pagi hari. Jangan tambah klaim yang tidak
  didukung evidence.
- Summary shift mempertahankan pass yang gagal — sebut eksplisit sebagai
  kejujuran report, bukan disembunyikan.
- Screenshot report pagi asli (dari run 6 jam, bukan echo) untuk halaman
  proyek + post sosial bonus.
