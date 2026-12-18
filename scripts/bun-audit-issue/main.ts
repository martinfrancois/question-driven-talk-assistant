// Runs `bun audit` and keeps one GitHub issue in step with it. Started by
// .github/workflows/dependency-audit.yml, which sets the environment read below.
// Without SYNC_ISSUE=true it leaves the issue alone. To see the report for an older commit,
// set AUDIT_DIR to a checkout of it, GITHUB_STEP_SUMMARY=/dev/stdout, and GITHUB_SERVER_URL,
// GITHUB_REPOSITORY, GITHUB_WORKFLOW_REF and GITHUB_RUN_ID as Actions would. Fixed versions
// need a signed-in gh.
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import {
  type AuditJson,
  type GithubAdvisory,
  type IssueAction,
  type IssueContent,
  type OpenIssue,
  ISSUE_LABELS,
  closeComment,
  collectFindings,
  ghsaId,
  parseAuditText,
  planIssueSync,
  renderIssue,
} from "./report.ts";

// Errors go straight to the job log through the inherited stderr.
function run(
  command: string,
  args: string[],
  options: {
    cwd?: string;
    input?: string;
    okExitCodes?: number[];
    env?: NodeJS.ProcessEnv;
  } = {},
): string {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    input: options.input,
    encoding: "utf8",
    stdio: ["pipe", "pipe", "inherit"],
    env: { ...(options.env ?? process.env), NO_COLOR: "1" },
  });
  if (result.error) {
    throw result.error;
  }
  if (!(options.okExitCodes ?? [0]).includes(result.status ?? -1)) {
    throw new Error(
      `${command} ${args.join(" ")} exited with ${result.status}`,
    );
  }
  return result.stdout;
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
}

// The audited commit's bunfig.toml can read environment variables, so bun doesn't get the token.
function withoutToken(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([name]) => name !== "GH_TOKEN"),
  );
}

function audit(cwd: string): { json: AuditJson; text: string } {
  // bun audit exits with 1 when it finds advisories, and also when the request fails.
  const options = { cwd, okExitCodes: [0, 1], env: withoutToken() };
  const jsonOutput = run("bun", ["audit", "--json"], options);
  const text = run("bun", ["audit"], options);
  // A failed request also exits with 1, but prints its error to stderr and nothing to stdout.
  if (jsonOutput.trim() === "") {
    throw new Error("bun audit --json printed nothing; see its error above");
  }
  const json = JSON.parse(jsonOutput) as AuditJson;
  const listed = parseAuditText(text);
  const missing = Object.keys(json).filter((name) => !listed.has(name));
  if (missing.length > 0) {
    throw new Error(
      `bun audit printed no versions or paths for ${missing.join(", ")}`,
    );
  }
  return { json, text };
}

// A missing fixed version shouldn't hold back the report of the advisory itself.
function githubAdvisory(id: string): GithubAdvisory | undefined {
  try {
    return JSON.parse(
      run("gh", ["api", `/advisories/${id}`]),
    ) as GithubAdvisory;
  } catch (error) {
    console.log(`::warning::Couldn't read ${id} from GitHub: ${String(error)}`);
    return undefined;
  }
}

function githubAdvisories(json: AuditJson): GithubAdvisory[] {
  const ids = new Set(
    Object.values(json)
      .flat()
      .flatMap((advisory) => ghsaId(advisory.url) ?? []),
  );
  return [...ids].flatMap((id) => githubAdvisory(id) ?? []);
}

function openIssues(): OpenIssue[] {
  return JSON.parse(
    run("gh", [
      "issue",
      "list",
      "--state",
      "open",
      "--limit",
      "1000",
      "--json",
      "number,title,body,author,labels",
    ]),
  ) as OpenIssue[];
}

function labelArgs(flag: string): string[] {
  return ISSUE_LABELS.flatMap((label) => [flag, label]);
}

function apply(action: IssueAction, runUrl: string): string {
  switch (action.kind) {
    case "create":
      return run(
        "gh",
        [
          "issue",
          "create",
          "--title",
          action.title,
          "--body-file",
          "-",
          ...labelArgs("--label"),
        ],
        {
          input: action.body,
        },
      ).trim();
    case "update":
      run(
        "gh",
        [
          "issue",
          "edit",
          String(action.number),
          "--title",
          action.title,
          "--body-file",
          "-",
          ...labelArgs("--add-label"),
        ],
        {
          input: action.body,
        },
      );
      return `Updated issue #${action.number}`;
    case "close":
      run("gh", [
        "issue",
        "close",
        String(action.number),
        "--comment",
        closeComment(runUrl),
      ]);
      return `Closed issue #${action.number}`;
    case "none":
      return "Nothing to change on GitHub";
  }
}

function summary(report: IssueContent | undefined, outcome: string): string {
  return [
    `## Dependency audit`,
    "",
    outcome,
    "",
    report?.body ?? "`bun audit` reports no advisories.",
  ].join("\n");
}

const repositoryUrl = `${requiredEnv("GITHUB_SERVER_URL")}/${requiredEnv("GITHUB_REPOSITORY")}`;
// GITHUB_WORKFLOW_REF is owner/repo/.github/workflows/<file>@<ref>.
const workflowFile =
  requiredEnv("GITHUB_WORKFLOW_REF").split("@")[0].split("/").pop() ?? "";
const workflowUrl = `${repositoryUrl}/actions/workflows/${workflowFile}`;
const runUrl = `${repositoryUrl}/actions/runs/${requiredEnv("GITHUB_RUN_ID")}`;

const { json, text } = audit(process.env.AUDIT_DIR ?? ".");
console.log(text);
const findings = collectFindings(json, text, githubAdvisories(json));
const report =
  findings.length > 0 ? renderIssue(findings, workflowUrl) : undefined;
const outcome =
  process.env.SYNC_ISSUE === "true"
    ? apply(planIssueSync(report, openIssues()), runUrl)
    : "Dry run: the issue stays as it is.";
console.log(outcome);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary(report, outcome));
}
