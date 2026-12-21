import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { collectEvidence, evidenceSummary, missingScripts, readmeScripts } from "../src/evidence.mjs";
import { modelProvider, runPass, verdictLine, overnight } from "../src/shift.mjs";

test("readmeScripts finds npm run + npm test", () => {
  assert.deepEqual(readmeScripts("`npm run demo` `npm run build:prod` `npm test`"), ["build:prod", "demo", "test"]);
});

test("missingScripts flags only undefined", () => {
  assert.deepEqual(missingScripts("npm run demo; npm test", { scripts: { "demo:local": "x", test: "y" } }), ["demo"]);
  assert.deepEqual(missingScripts("npm run demo", { scripts: { demo: "x" } }), []);
});

test("collectEvidence: drift, markers, sonar issues", () => {
  const dir = mkdtempSync(join(tmpdir(), "crew-"));
  writeFileSync(join(dir, "README.md"), "run `npm run go`");
  writeFileSync(join(dir, "package.json"), JSON.stringify({ scripts: { go: "node ." }, dependencies: { leftpad: "^1.0.0", ghost: "2.0.0" } }));
  mkdirSync(join(dir, "node_modules", "leftpad"), { recursive: true });
  writeFileSync(join(dir, "node_modules", "leftpad", "package.json"), JSON.stringify({ version: "1.1.0" }));
  writeFileSync(join(dir, "index.js"), "// TODO later\n// FIXME now\n");
  writeFileSync(join(dir, "sonar-issues.json"), JSON.stringify({ issues: [{ rule: "js:S123", severity: "MAJOR", component: "index.js", message: "bad" }] }));
  const ev = collectEvidence(dir);
  assert.deepEqual(ev.missingScripts, []);
  assert.equal(ev.dependencyDrift.length, 2);
  assert.equal(ev.markers.todo, 1);
  assert.equal(ev.markers.fixme, 1);
  assert.match(evidenceSummary(ev), /SonarQube issues: 1/);
});

test("modelProvider free paths only", () => {
  assert.match(modelProvider({}).label, /echo/);
  assert.match(modelProvider({ NIGHT_MODEL: "ollama:qwen2.5:3b" }).label, /ollama:qwen2.5:3b/);
  assert.match(modelProvider({ NIGHT_MODEL: "custom", NIGHT_BASE_URL: "https://example.invalid/v1", NIGHT_MODEL_NAME: "free-model" }).label, /custom:free-model/);
  assert.throws(() => modelProvider({ NIGHT_MODEL: "custom" }), /needs NIGHT_BASE_URL/);
  assert.throws(() => modelProvider({ NIGHT_MODEL: "paid-thing" }), /Unknown NIGHT_MODEL/);
});

test("verdictLine summarises deterministic evidence only", () => {
  const line = verdictLine({
    missingScripts: ["demo"], dependencyDrift: [{ name: "x" }],
    markers: { todo: 2, fixme: 1 }, sonarIssues: null,
  });
  assert.equal(line, "1 missing script (demo) · 1 dependency drift · 3 TODO/FIXME markers");
  assert.match(verdictLine({
    missingScripts: [], dependencyDrift: [], markers: { todo: 0, fixme: 0 }, sonarIssues: [],
  }), /no missing scripts · no dependency drift · no TODO\/FIXME markers · no SonarQube issues/);
});

test("echo pass succeeds end-to-end and writes report+log", async () => {
  const runId = `test-${Date.now()}`;
  const { result, report } = await runPass({ runId, targetDir: join(process.cwd(), "sample-service"), env: {} });
  assert.equal(result.status, "succeeded");
  assert.match(report, /Missing scripts: demo/);
  const log = readFileSync(join(process.cwd(), "runs", `${runId}.jsonl`), "utf8");
  assert.match(log, /checkpoint_saved/);
  assert.match(log, /pass_finished/);
});

test("overnight persists pass result files across passes", async () => {
  const targetDir = mkdtempSync(join(tmpdir(), "overnight-target-"));
  const runsDir = mkdtempSync(join(tmpdir(), "overnight-runs-"));
  try {
    const { summary } = await overnight({
      targetDir,
      env: { NIGHT_MODEL: "echo", DURATION_MS: "1300", INTERVAL_MS: "400", NIGHT_RUNS_DIR: runsDir },
    });
    assert.match(summary, /Passes: \d+ \(\d+ succeeded, \d+ failed\)/);
    const files = readdirSync(runsDir).filter((f) => /-pass-\d+\.json$/.test(f));
    assert.ok(files.length >= 2, `expected persisted pass results, found: ${files}`);
    for (const file of files) {
      const parsed = JSON.parse(readFileSync(join(runsDir, file), "utf8"));
      assert.match(parsed.runId, /-pass-\d+$/);
      assert.equal(parsed.status, "succeeded");
    }
    assert.ok(readdirSync(runsDir).some((f) => f.endsWith("-summary.md")));
  } finally {
    rmSync(targetDir, { recursive: true, force: true });
    rmSync(runsDir, { recursive: true, force: true });
  }
});
