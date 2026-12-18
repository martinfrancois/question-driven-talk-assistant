import semver from "semver";

/** Output of `bun audit --json`: the advisories per package name. */
export type AuditJson = Record<string, AuditAdvisory[]>;

export interface AuditAdvisory {
  url: string;
  title: string;
  severity: string;
  vulnerable_versions: string;
}

/** The fields read from GitHub's `GET /advisories/{ghsa_id}`. */
export interface GithubAdvisory {
  ghsa_id: string;
  vulnerabilities: {
    package: { ecosystem: string; name: string };
    vulnerable_version_range: string;
    first_patched_version: string | null;
  }[];
}

export interface Finding {
  packageName: string;
  /** Installed versions inside the affected range. */
  installed: string[];
  affected: string;
  /** Undefined when GitHub's copy of the advisory couldn't be read. */
  fixedIn: string[] | undefined;
  severity: string;
  title: string;
  url: string;
  /** Every path `bun audit` prints for the package, across all its installed versions. */
  paths: string[];
}

export interface IssueContent {
  title: string;
  body: string;
}

export interface OpenIssue extends IssueContent {
  number: number;
  author: { login: string };
  labels: { name: string }[];
}

export type IssueAction =
  | ({ kind: "create" } & IssueContent)
  | ({ kind: "update"; number: number } & IssueContent)
  | { kind: "close"; number: number }
  | { kind: "none" };

/** Finds the issue this workflow maintains, whatever its labels or title. */
export const ISSUE_MARKER = "<!-- bun-audit-issue -->";

/** The workflow's GITHUB_TOKEN creates the issue, so other people's issues never match. */
const ISSUE_AUTHOR = "app/github-actions";

export const ISSUE_LABELS = ["security", "dependencies"];

interface InstalledPackage {
  versions: string[];
  paths: string[];
}

// `name@1.0.0, 2.0.0` starts a package block in `bun audit` output; scoped names start with @.
const PACKAGE_HEADER = /^(@?[^@\s]+)@(\S.*)$/;
// `  moderate: <title> (<range>) - <url>` is an advisory line, not a dependency path.
const ADVISORY_LINE = /^[a-z]+: /;
const GHSA_ID = /GHSA(?:-[0-9a-z]{4}){3}$/;

/**
 * Reads the installed versions and dependency paths from the human-readable `bun audit` output,
 * which `bun audit --json` leaves out.
 */
export function parseAuditText(text: string): Map<string, InstalledPackage> {
  const packages = new Map<string, InstalledPackage>();
  let current: InstalledPackage | undefined;
  for (const line of text.split("\n")) {
    const header = PACKAGE_HEADER.exec(line);
    if (header) {
      current = { versions: header[2].split(", "), paths: [] };
      packages.set(header[1], current);
    } else if (!line.startsWith("  ")) {
      current = undefined;
    } else if (current && !ADVISORY_LINE.test(line.trim())) {
      current.paths.push(line.trim());
    }
  }
  return packages;
}

export function ghsaId(url: string): string | undefined {
  return GHSA_ID.exec(url)?.[0];
}

// GitHub writes `>= 7.0.0, < 11.0.1` where semver expects `>= 7.0.0 < 11.0.1`.
function githubRange(range: string): string {
  return range.replace(/,/g, " ");
}

function fixedVersions(
  advisory: GithubAdvisory | undefined,
  packageName: string,
  installed: string[],
): string[] | undefined {
  if (advisory === undefined) {
    return undefined;
  }
  const ranges = advisory.vulnerabilities.filter(
    (vulnerability) =>
      vulnerability.package.ecosystem === "npm" &&
      vulnerability.package.name === packageName,
  );
  // One advisory can cover several major versions with a fix for each; keep the ones installed.
  const installedRanges = ranges.filter((vulnerability) =>
    installed.some((version) =>
      semver.satisfies(
        version,
        githubRange(vulnerability.vulnerable_version_range),
      ),
    ),
  );
  const relevant = installedRanges.length > 0 ? installedRanges : ranges;
  return [
    ...new Set(
      relevant.flatMap((vulnerability) =>
        vulnerability.first_patched_version === null
          ? []
          : [vulnerability.first_patched_version],
      ),
    ),
  ];
}

function toFinding(
  packageName: string,
  advisory: AuditAdvisory,
  installedPackage: InstalledPackage | undefined,
  advisoriesById: Map<string, GithubAdvisory>,
): Finding {
  const installed = (installedPackage?.versions ?? []).filter((version) =>
    semver.satisfies(version, advisory.vulnerable_versions),
  );
  const id = ghsaId(advisory.url);
  return {
    packageName,
    installed,
    affected: advisory.vulnerable_versions,
    fixedIn: fixedVersions(
      id === undefined ? undefined : advisoriesById.get(id),
      packageName,
      installed,
    ),
    severity: advisory.severity,
    title: advisory.title,
    url: advisory.url,
    paths: installedPackage?.paths ?? [],
  };
}

export function collectFindings(
  audit: AuditJson,
  auditText: string,
  githubAdvisories: GithubAdvisory[],
): Finding[] {
  const installedPackages = parseAuditText(auditText);
  const advisoriesById = new Map(
    githubAdvisories.map((advisory) => [advisory.ghsa_id, advisory]),
  );
  return Object.entries(audit).flatMap(([packageName, advisories]) =>
    advisories.map((advisory) =>
      toFinding(
        packageName,
        advisory,
        installedPackages.get(packageName),
        advisoriesById,
      ),
    ),
  );
}

function tableCell(text: string): string {
  return text.replace(/[\\|]/g, "\\$&");
}

function listOrFallback(values: string[], fallback: string): string {
  return values.length > 0 ? values.join(", ") : fallback;
}

function advisoryRow(finding: Finding): string {
  const cells = [
    `\`${finding.packageName}\``,
    listOrFallback(finding.installed, "unknown"),
    `\`${finding.affected}\``,
    finding.fixedIn === undefined
      ? "see advisory"
      : listOrFallback(finding.fixedIn, "none listed"),
    finding.severity,
    `[${ghsaId(finding.url) ?? "advisory"}](${finding.url}) ${finding.title}`,
  ];
  return `| ${cells.map(tableCell).join(" | ")} |`;
}

function pathList(findings: Finding[]): string[] {
  const pathsByPackage = new Map(
    findings.map((finding) => [finding.packageName, finding.paths]),
  );
  return [...pathsByPackage].flatMap(([packageName, paths]) => [
    `- \`${packageName}\``,
    ...paths.map((path) => `  - \`${path}\``),
  ]);
}

export function renderIssue(
  findings: Finding[],
  workflowUrl: string,
): IssueContent {
  const count = `${findings.length} ${findings.length === 1 ? "advisory" : "advisories"}`;
  const body = [
    ISSUE_MARKER,
    `\`bun audit\` reports ${count} for packages in \`bun.lock\`. The [dependency audit workflow](${workflowUrl}) updates this issue when the list changes and closes it once \`bun audit\` reports nothing.`,
    "",
    "| Package | Installed | Affected | Fixed in | Severity | Advisory |",
    "| --- | --- | --- | --- | --- | --- |",
    ...findings.map(advisoryRow),
    "",
    "## Dependency paths",
    "",
    ...pathList(findings),
    "",
    "## How to fix",
    "",
    "Run `bun audit fix` and commit what it changes in `package.json` and `bun.lock`. When a parent pins a vulnerable major version, add an entry to `overrides` in `package.json`, with a test that fails once the parent allows a fixed version so the override gets removed again.",
    "",
    "If bun won't install a fix because it is younger than `minimumReleaseAge` in `bunfig.toml`, add the package to `minimumReleaseAgeExcludes` there.",
  ].join("\n");
  return { title: `bun audit reports ${count} in bun.lock`, body };
}

export function closeComment(runUrl: string): string {
  return `\`bun audit\` reports no advisories for \`bun.lock\` any more, see [this workflow run](${runUrl}). The workflow opens a new issue if an advisory turns up.`;
}

// GitHub can return a body with CRLF line endings or without the trailing newline it was sent with.
function normalized(text: string): string {
  return text.replace(/\r\n/g, "\n").trim();
}

function isUnchanged(issue: OpenIssue, report: IssueContent): boolean {
  return (
    issue.title === report.title &&
    normalized(issue.body) === normalized(report.body) &&
    ISSUE_LABELS.every((label) =>
      issue.labels.some((issueLabel) => issueLabel.name === label),
    )
  );
}

/**
 * Decides how the one issue follows the audit: open it, update it only when the report or its
 * labels changed, or close it once the report is empty.
 */
export function planIssueSync(
  report: IssueContent | undefined,
  openIssues: OpenIssue[],
): IssueAction {
  const [existing] = openIssues
    .filter(
      (issue) =>
        issue.author.login === ISSUE_AUTHOR &&
        issue.body.includes(ISSUE_MARKER),
    )
    .sort((a, b) => a.number - b.number);
  if (report === undefined) {
    return existing === undefined
      ? { kind: "none" }
      : { kind: "close", number: existing.number };
  }
  if (existing === undefined) {
    return { kind: "create", ...report };
  }
  return isUnchanged(existing, report)
    ? { kind: "none" }
    : { kind: "update", number: existing.number, ...report };
}
