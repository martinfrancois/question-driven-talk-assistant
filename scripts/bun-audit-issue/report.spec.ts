import { describe, expect, it } from "vitest";
import {
  type Finding,
  type OpenIssue,
  ISSUE_MARKER,
  collectFindings,
  parseAuditText,
  planIssueSync,
  renderIssue,
} from "./report.ts";
// Captured with bun 1.4.5 at 58580cf, the commit issue #1216 was checked at.
import auditJson from "./fixtures/58580cf/audit.json";
import auditText from "./fixtures/58580cf/audit.txt?raw";
// GET /advisories/{ghsa_id} for the four advisories, reduced to the fields the report reads.
import githubAdvisories from "./fixtures/58580cf/advisories.json";

const workflowUrl =
  "https://github.com/owner/repo/actions/workflows/dependency-audit.yml";

const minimatchPaths = [
  "@eslint/eslintrc > minimatch",
  "eslint > @eslint/config-array > minimatch",
  "eslint-plugin-react > minimatch",
  "@typescript-eslint/parser > @typescript-eslint/typescript-estree > minimatch",
  "@typescript-eslint/eslint-plugin > @typescript-eslint/utils > @typescript-eslint/typescript-estree > minimatch",
  "vite-plugin-pwa > workbox-build > glob > minimatch",
];

function findingsAt58580cf(): Finding[] {
  return collectFindings(auditJson, auditText, githubAdvisories);
}

describe("collectFindings", () => {
  it("reports the transitive glob and minimatch advisories at 58580cf", () => {
    expect(findingsAt58580cf()).toEqual([
      {
        packageName: "glob",
        installed: ["11.1.0"],
        affected: ">=9.0.0 <13.0.7",
        // The advisory also covers 14.0.0 to 14.0.1, fixed in 14.0.2, which isn't installed.
        fixedIn: ["13.0.7"],
        severity: "moderate",
        title:
          "Glob: AbortSignal cancellation bypass allows post-timeout filesystem traversal",
        url: "https://github.com/advisories/GHSA-3g3m-2fjr-6pw4",
        paths: ["vite-plugin-pwa > workbox-build > glob"],
      },
      {
        packageName: "glob",
        installed: ["11.1.0"],
        affected: "<=14.0.5",
        fixedIn: ["14.0.6"],
        severity: "moderate",
        title:
          "Glob: Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces",
        url: "https://github.com/advisories/GHSA-c6wh-w8c3-cv3g",
        paths: ["vite-plugin-pwa > workbox-build > glob"],
      },
      {
        packageName: "minimatch",
        // bun lists 3.1.5, 11.0.10, 5.1.9 and 10.2.6; only 10.2.6 is in the affected range.
        installed: ["10.2.6"],
        affected: ">=7.0.0 <11.0.1",
        fixedIn: ["11.0.1"],
        severity: "moderate",
        title:
          "minimatch has potential denial of service via globparts amplification",
        url: "https://github.com/advisories/GHSA-g3hv-75wg-m249",
        paths: minimatchPaths,
      },
      {
        packageName: "minimatch",
        installed: ["10.2.6"],
        affected: ">=7.4.0 <=11.0.7",
        fixedIn: ["11.0.8"],
        severity: "moderate",
        title:
          "minimatch: minimatch.escape() output matches more or less than the literal input",
        url: "https://github.com/advisories/GHSA-c859-jr93-m5j4",
        paths: minimatchPaths,
      },
    ]);
  });

  it("finds nothing in a clean audit", () => {
    expect(collectFindings({}, "No vulnerabilities found\n", [])).toEqual([]);
  });

  it("still reports an advisory when the text output has no block for its package", () => {
    const [finding] = collectFindings(auditJson, "", githubAdvisories);

    expect(finding).toMatchObject({
      packageName: "glob",
      installed: [],
      // Without installed versions every fix the advisory lists is a candidate.
      fixedIn: ["14.0.2", "13.0.7"],
      paths: [],
    });
  });

  it("leaves the fixed version open when GitHub's advisory is missing", () => {
    const [finding] = collectFindings(auditJson, auditText, []);

    expect(finding.fixedIn).toBeUndefined();
  });
});

describe("parseAuditText", () => {
  it("reads scoped packages and direct dependencies", () => {
    const text = [
      "@scope/pkg@1.0.0, 2.0.0",
      "  @scope/pkg",
      "  parent > @scope/pkg",
      "  high: Something bad (<2.1.0) - https://github.com/advisories/GHSA-aaaa-bbbb-cccc",
      "",
      "1 vulnerabilities (1 high)",
      "",
      "  bun audit fix           upgrade the vulnerable packages within their ranges",
    ].join("\n");

    expect(parseAuditText(text)).toEqual(
      new Map([
        [
          "@scope/pkg",
          {
            versions: ["1.0.0", "2.0.0"],
            paths: ["@scope/pkg", "parent > @scope/pkg"],
          },
        ],
      ]),
    );
  });
});

describe("renderIssue", () => {
  it("lists every advisory with its package, versions, link, paths and a fix hint", () => {
    const { title, body } = renderIssue(findingsAt58580cf(), workflowUrl);

    expect(title).toBe("bun audit reports 4 advisories in bun.lock");
    expect(body.startsWith(ISSUE_MARKER)).toBe(true);
    expect(body).toContain(workflowUrl);
    expect(body).toContain(
      "| `glob` | 11.1.0 | `>=9.0.0 <13.0.7` | 13.0.7 | moderate | [GHSA-3g3m-2fjr-6pw4](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) Glob: AbortSignal cancellation bypass allows post-timeout filesystem traversal |",
    );
    expect(body).toContain(
      "| `glob` | 11.1.0 | `<=14.0.5` | 14.0.6 | moderate | [GHSA-c6wh-w8c3-cv3g](https://github.com/advisories/GHSA-c6wh-w8c3-cv3g) Glob: Absolute `ignore` pattern silently bypassed when `root`/`cwd` path contains braces |",
    );
    expect(body).toContain(
      "| `minimatch` | 10.2.6 | `>=7.0.0 <11.0.1` | 11.0.1 | moderate | [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) minimatch has potential denial of service via globparts amplification |",
    );
    expect(body).toContain(
      "| `minimatch` | 10.2.6 | `>=7.4.0 <=11.0.7` | 11.0.8 | moderate | [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4) minimatch: minimatch.escape() output matches more or less than the literal input |",
    );
    expect(body).toContain(
      "- `glob`\n  - `vite-plugin-pwa > workbox-build > glob`\n- `minimatch`\n  - `@eslint/eslintrc > minimatch`",
    );
    expect(body).toContain("bun audit fix");
  });

  it("escapes table cells and names a missing fix", () => {
    const { title, body } = renderIssue(
      [
        {
          packageName: "pkg",
          installed: [],
          affected: "<1.0.0 || >=2.0.0 <2.1.0",
          fixedIn: [],
          severity: "low",
          title: "a | b \\ c",
          url: "https://example.com/advisory",
          paths: [],
        },
      ],
      workflowUrl,
    );

    expect(title).toBe("bun audit reports 1 advisory in bun.lock");
    expect(body).toContain(
      "| `pkg` | unknown | `<1.0.0 \\|\\| >=2.0.0 <2.1.0` | none listed | low | [advisory](https://example.com/advisory) a \\| b \\\\ c |",
    );
  });
});

describe("planIssueSync", () => {
  const report = renderIssue(findingsAt58580cf(), workflowUrl);
  const bot = { login: "app/github-actions" };
  const labels = [{ name: "security" }, { name: "dependencies" }];
  const unrelated: OpenIssue = {
    number: 3,
    title: "Unrelated",
    body: "Mentions bun audit",
    author: bot,
    labels: [],
  };
  const tracked: OpenIssue = { number: 7, ...report, author: bot, labels };

  it("opens the issue when the audit finds advisories and none is open", () => {
    expect(planIssueSync(report, [unrelated])).toEqual({
      kind: "create",
      ...report,
    });
  });

  it("leaves an unchanged issue alone, whatever GitHub did to line endings", () => {
    const fetched = {
      ...tracked,
      body: `${tracked.body.replace(/\n/g, "\r\n")}\r\n`,
    };

    expect(planIssueSync(report, [unrelated, fetched])).toEqual({
      kind: "none",
    });
  });

  it("updates the open issue when the report changed", () => {
    const changed = renderIssue(findingsAt58580cf().slice(1), workflowUrl);

    expect(planIssueSync(changed, [tracked])).toEqual({
      kind: "update",
      number: 7,
      ...changed,
    });
  });

  it("restores a removed label", () => {
    const relabelled = { ...tracked, labels: [{ name: "dependencies" }] };

    expect(planIssueSync(report, [relabelled])).toMatchObject({
      kind: "update",
      number: 7,
    });
  });

  it("ignores a marker in an issue someone else opened", () => {
    const copied = { ...tracked, number: 2, author: { login: "someone" } };

    expect(planIssueSync(report, [copied, tracked])).toEqual({ kind: "none" });
    expect(planIssueSync(undefined, [copied])).toEqual({ kind: "none" });
  });

  it("updates the oldest issue when more than one carries the marker", () => {
    const newer = { ...tracked, number: 9, body: `${ISSUE_MARKER} old` };
    const older = { ...tracked, number: 5, body: `${ISSUE_MARKER} old` };

    expect(planIssueSync(report, [newer, older])).toMatchObject({
      kind: "update",
      number: 5,
    });
  });

  it("closes the open issue once the lockfile is clean", () => {
    expect(planIssueSync(undefined, [unrelated, tracked])).toEqual({
      kind: "close",
      number: 7,
    });
  });

  it("does nothing for a clean lockfile without an open issue", () => {
    expect(planIssueSync(undefined, [unrelated])).toEqual({ kind: "none" });
  });
});
