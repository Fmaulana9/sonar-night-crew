# SUBMISSION — Night Shift (WeMakeDevs) — Sonar Night Crew

Deadline: **24 Dec 2026 01:29 WIB** (23 Dec 23:59 IST). Prizes $1,500/$1,000/$1,000
+ AirPods morning-report bonus + Keychron social bonus.
Official: https://www.wemakedevs.org/hackathons/nightshift
Status (18 Dec 2026 sore): scaffold lokal selesai, test 5/5, repo publik
https://github.com/Fmaulana9/sonar-night-crew, registrasi WeMakeDevs solo
SELESAI (tim Sonar Night Crew, kode VHZFXK, profil wemakedevs.org/fmaulana),
SonarQube Cloud SELESAI: proyek sonar-night-crew, quality gate **OK/hijau**
18 Dec (reliability/security/maintainability A, 0 bugs, diverifikasi via API
publik). Form submit proyek belum dibuka situs. Run 6 jam asli + sesi Tirion
asli **belum** dilakukan. Model gratis yang dicoba
18 Dec: Milionseek suspended, Xingchi chat-completions disabled (Responses
only), OpenRouter free upstream 429, pull model Ollama ditolak policy.
Jangan klaim sebaliknya di form/video.
Update 19 Dec malam: poles morning report selesai (judul + tanggal, baris
verdict deterministik di atas, summary shift hitung pass sukses/gagal),
tes 6/6 hijau. Probe jalur model gratis dijadwalkan 20 Dec ~09:43 WIB
(cron night-shift-model-probe) supaya jalur yang hidup terbukti jauh
sebelum run 6 jam 22 Dec 21:00 WIB.
Update 20 Dec 09:43 WIB — probe jalur model gratis SELESAI, ada jalur hidup:
(a) Milionseek MASIH MATI: `test_chat.py` HTTP 403 Forbidden (suspended
sejak 18 Dec, belum pulih). (b) OpenRouter free HIDUP: satu pass penuh
`probe-2026-12-20` di `./sample-service` status **succeeded** (~31 detik,
02:45 UTC) dengan model `nvidia/nemotron-3.5-lightning:free` via
`launch-with-openrouter.py` (key disuntikkan launcher ke env, tidak
dicetak/di-commit); report `runs/probe-2026-12-20.md` berisi teks model
asli (reviewer "VERDICT: ok"), bukan echo. (c) Ollama lokal tidak dicoba
(probe berhenti di jalur pertama yang berhasil; pull model juga masih
ditolak policy sejak 18 Dec — jangan route-around).
**Jalur untuk run 6 jam 22 Dec 21:00 WIB:** OpenRouter free, model
`nvidia/nemotron-3.5-lightning:free`, env `NIGHT_MODEL=custom
NIGHT_BASE_URL=https://openrouter.ai/api/v1
NIGHT_MODEL_NAME=nvidia/nemotron-3.5-lightning:free` +
`NIGHT_API_KEY` dari `OPENAI_API_KEY` yang disuntikkan
`~/workspace/makefun/launch-with-openrouter.py`, target `./sample-service`
(atau repo target final). PERINGATAN KUOTA: model `:free` OpenRouter
dibatasi 50 request/hari UTC (akun tanpa pembelian kredit ≥$10; request
gagal ikut terhitung) — run 6 jam interval 15 menit ≈ 24 pass × 2 call
(inspector+reviewer) = ±48 call, mepet di bawah 50. Jadi: jangan pakai
OpenRouter free untuk apa pun lain pada 22 Dec (UTC), dan pertimbangkan
`INTERVAL_MS=1200000` (20 menit → ±18 pass/36 call) supaya ada margin
untuk retry/429 upstream; durasi tetap 6 jam. Cadangan bila model ini
429/mati saat run: model `:free` lain dari daftar live
`https://openrouter.ai/api/v1/models` (mis. `google/gemma-4-26b-a4b-it:free`,
belum diuji — kuota harian tetap satu counter untuk semua model free),
lalu Milionseek bila sudah pulih. Report probe belum ter-push: repo lokal
tidak punya git remote terkonfigurasi (`git remote` kosong 20 Dec),
jadi push menunggu remote/akses GitHub dipasang lagi.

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

Update 20 Dec 14:50 WIB — user minta run sekarang: run 6 jam DIMULAI 20 Dec ~14:50 WIB via OpenRouter free nvidia/nemotron-3.5-lightning:free, INTERVAL_MS=1200000 (20m), DURATION 6h, target sample-service. Log runs/shift-2026-12-20.jsonl + pass-*.md, stdout runs/overnight-2026-12-20.log. ETA selesai ~20:50 WIB 20 Dec. Cron run 22 Dec tidak diperlukan lagi.

---

## Update 21 Dec 2026 15:30 WIB — run belum tuntas, submit digeser ke 22 Dec

Verifikasi run: TIDAK ada run 6 jam yang selesai. Percobaan 20 Dec mulai
14:50 WIB mati di pass 2 (15:43 WIB); restart 19:46 WIB hanya pass 1 sukses
19:48 WIB lalu mati. Restart 21 Dec: 08:45 WIB pass 1–2, lalu 09:24, 11:19,
dan 13:20 WIB masing-masing hanya sampai pass 6 (terakhir selesai 15:08 WIB)
sebelum proses hilang; tidak ada `shift-2026-12-2*-summary.md`, tidak ada
proses berjalan. Total 20 pass sukses hari ini (21 Dec) = minimal 40 call
model gratis, jadi kuota OpenRouter free hari ini (50/hari UTC) tidak cukup
lagi untuk satu run bersih 18 pass/36 call. Keputusan: JANGAN submit hari
ini dengan bukti setengah; run bersih 22 Dec 07:05 WIB (setelah reset kuota
00:00 UTC = 07:00 WIB) interval 20 menit, selesai ~13:05 WIB, submit
22 Dec 13:30 WIB, deadline 24 Dec 01:29 WIB (buffer revisi ~36 jam, form
bisa diedit sampai deadline — terverifikasi di form 21 Dec, masih 0/9).
Log percobaan 21 Dec diamankan di `runs/attempts-2026-12-21-incomplete/`.
Repo lokal belum ter-push ulang (tidak ada git remote; GitHub connector
belum terhubung) — push lewat browser sebelum submit, termasuk log run
bersih di `runs/` dan README terbaru (daftar AI tools).

## Paste-ready form answers (verifikasi ulang angka run sebelum submit)

- **Project title:** Sonar Night Crew
- **Demo video:** (link YouTube unlisted ≤3 menit — isi setelah upload)
- **GitHub repository:** https://github.com/Fmaulana9/sonar-night-crew
- **SonarQube Cloud project:** https://sonarcloud.io/project/overview?id=sonar-night-crew
  (quality gate OK/hijau di main, reliability/security/maintainability A, 0 bugs)
- **Run log:** https://github.com/Fmaulana9/sonar-night-crew/blob/main/runs/shift-2026-12-22-summary.md
  (ganti dengan file summary run bersih yang sebenarnya ter-push)
- **What chore / how they work:** Sonar Night Crew watches a Node.js repo
  overnight for docs drift (README `npm run` scripts missing from
  package.json), dependency drift, TODO/FIXME markers, and SonarQube issues.
  Deterministic code collects the evidence first; an Omega `inspector` agent
  explains what drifted, then a `reviewer` agent checks every claim against
  the original evidence and returns a verdict. Facts in the morning report
  come from code, never the model; model text is in a separate labelled
  section. Tirion is the build-side coding agent on this repo and
  SonarQube Cloud gates `main`. Omega checkpoints after every superstep and
  we persist each checkpoint atomically to disk with a timestamped JSONL
  log, so after a pull-the-plug kill, `resume` continues from the checkpoint
  and finished steps are not re-run (verified in the drill log:
  `inspect` finished exactly once).
- **Level:** Good — built with Tirion and runs on Omega.
- **Tirion feedback:** Liked: the offline `tirion help` guides, the provider
  catalog (`tirion providers list` made the free OpenRouter/local routes
  discoverable without guessing), and headless `--prompt --format jsonl`.
  Improve: first headless setup took several attempts — the built-in
  `openrouter` profile needs a `[provider_profiles.openrouter]` record plus
  an explicit environment auth source, a checked-in workspace
  `tirion-settings.toml` is ignored until trusted interactively, and a home
  directory permission check stopped the run with no headless workaround.
  A one-command `tirion doctor --fix`-style setup for env-key providers
  would help a lot.
- **Omega feedback:** Liked: the workflow/checkpoint model is small and
  predictable — `input → inspect → review → output`, checkpoint after every
  superstep, and resume after SIGKILL genuinely did not re-run finished
  steps. Improve: `workflow.model.stream` events flood the JSONL log
  (hundreds of KB per pass, mostly empty stream events), and the reviewer
  occasionally answered as if no evidence/inspector note was provided even
  though both were in the workflow input, so we had to keep deterministic
  facts outside the model text. A log verbosity option and clearer
  step-input plumbing in reports would help.
- **Morning report (optional):** link ke report pass terakhir run bersih di repo.
- **Sesi Tirion asli 21 Dec 15:32–15:40 WIB** (headless `--prompt --format jsonl`,
  OpenRouter free, sesi `sess_ba1fbb41d776cac3`): Tirion menambahkan persistensi
  hasil per pass (`runs/<runId>.json`) + test-nya; test awalnya menimpa report
  pass 21 Dec di `runs/` (616 pass echo) sehingga log `.jsonl` per pass hari itu
  hilang — report `.md` + `shift-2026-12-21.jsonl` selamat dari salinan
  `attempts-2026-12-21-incomplete/`, artefak test dibersihkan, dan isolasi
  `NIGHT_RUNS_DIR` ditambahkan supaya test tidak bisa menimpa bukti run asli.
  Tes sekarang 7/7. Sesi berakhir 429 `free-models-per-day` pada memory pass —
  konfirmasi kuota gratis hari ini habis; jangan pakai OpenRouter free lagi
  sampai reset 22 Dec 07:00 WIB, dan run bersih besok harus jadi pemakai
  pertama (36 dari 50 call; sesi Tirion tambahan hanya setelah run selesai).
