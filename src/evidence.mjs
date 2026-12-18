// Deterministic evidence collection. The agents only explain/review this;
// the facts in the morning report come from here, never from the model.
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

export function readmeScripts(readme) {
  const found = new Set();
  for (const m of readme.matchAll(/npm run ([A-Za-z0-9:_-]+)/g)) found.add(m[1]);
  for (const m of readme.matchAll(/npm (test|start)\b/g)) found.add(m[1]);
  return [...found].sort((a, b) => a.localeCompare(b));
}

export function missingScripts(readme, pkg) {
  const defined = new Set(Object.keys(pkg.scripts ?? {}));
  return readmeScripts(readme).filter((s) => !defined.has(s));
}

export function dependencyDrift(pkg, targetDir) {
  const drift = [];
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  for (const [name, wanted] of Object.entries(deps)) {
    const installedPath = join(targetDir, "node_modules", name, "package.json");
    if (!existsSync(installedPath)) {
      drift.push({ name, wanted, installed: null, note: "not installed" });
      continue;
    }
    try {
      const installed = JSON.parse(readFileSync(installedPath, "utf8")).version;
      const pinned = wanted.replace(/^[\^~>=< ]+/, "");
      if (installed !== pinned) drift.push({ name, wanted, installed, note: "installed differs from pinned" });
    } catch {
      drift.push({ name, wanted, installed: null, note: "unreadable installed package.json" });
    }
  }
  return drift;
}

export function countMarkers(targetDir, limit = 200) {
  let todo = 0, fixme = 0, files = 0;
  const skip = new Set(["node_modules", ".git", "runs"]);
  const walk = (dir) => {
    if (files >= limit) return;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (skip.has(entry.name)) continue;
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (/\.(mjs|js|ts|md|json)$/.test(entry.name) && statSync(p).size < 512_000) {
        files++;
        const text = readFileSync(p, "utf8");
        todo += (text.match(/\bTODO\b/g) ?? []).length;
        fixme += (text.match(/\bFIXME\b/g) ?? []).length;
      }
    }
  };
  walk(targetDir);
  return { todo, fixme, filesScanned: files };
}

export function collectEvidence(targetDir) {
  const readmePath = join(targetDir, "README.md");
  const pkgPath = join(targetDir, "package.json");
  const readme = existsSync(readmePath) ? readFileSync(readmePath, "utf8") : "";
  const pkg = existsSync(pkgPath) ? JSON.parse(readFileSync(pkgPath, "utf8")) : {};
  const sonarPath = join(targetDir, "sonar-issues.json");
  let sonarIssues = null;
  if (existsSync(sonarPath)) {
    try {
      const raw = JSON.parse(readFileSync(sonarPath, "utf8"));
      const issues = Array.isArray(raw) ? raw : raw.issues ?? [];
      sonarIssues = issues.map((i) => ({
        rule: i.rule ?? "unknown", severity: i.severity ?? "unknown",
        component: i.component ?? "", message: String(i.message ?? "").slice(0, 200),
      }));
    } catch { sonarIssues = [{ rule: "parse-error", severity: "unknown", component: "", message: "sonar-issues.json unreadable" }]; }
  }
  return {
    targetDir,
    collectedAt: new Date().toISOString(),
    readmeScripts: readmeScripts(readme),
    definedScripts: Object.keys(pkg.scripts ?? {}).sort((a, b) => a.localeCompare(b)),
    missingScripts: missingScripts(readme, pkg),
    dependencyDrift: dependencyDrift(pkg, targetDir),
    markers: countMarkers(targetDir),
    sonarIssues,
  };
}

export function evidenceSummary(ev) {
  const lines = [
    `Missing scripts: ${ev.missingScripts.length ? ev.missingScripts.join(", ") : "none"}`,
    `README scripts: ${ev.readmeScripts.join(", ") || "none"}`,
    `Defined scripts: ${ev.definedScripts.join(", ") || "none"}`,
    `Dependency drift: ${ev.dependencyDrift.length ? ev.dependencyDrift.map((d) => `${d.name} wanted ${d.wanted} installed ${d.installed ?? "none"} (${d.note})`).join("; ") : "none"}`,
    `Markers: TODO=${ev.markers.todo} FIXME=${ev.markers.fixme} in ${ev.markers.filesScanned} files`,
    ev.sonarIssues === null
      ? "SonarQube issues: no sonar-issues.json supplied"
      : `SonarQube issues: ${ev.sonarIssues.length}${ev.sonarIssues.length ? " — " + ev.sonarIssues.map((i) => `[${i.severity}] ${i.rule}: ${i.message}`).join("; ") : ""}`,
  ];
  return lines.join("\n");
}
