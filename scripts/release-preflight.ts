/**
 * Release preflight: everything a tree must pass before it is tagged.
 *
 * Run `pnpm run release:preflight` (inside `nix develop .#default`) on the
 * pushed commit that carries the new version. It stops at the first unmet
 * condition, prints the problem and its fix, and exits 1. Only the last
 * part never fails: open dependency pull requests are listed as a warning,
 * because they will not be in the release.
 */

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const repoRoot = path.join(import.meta.dirname, "..");
const videoDir = path.join(repoRoot, "website", "video");
const pinnedTypeScript = "6.0.3";
const manifests = ["package.json", "website/package.json"];
const gateArguments: string[][] = [
  ["run", "verify"],
  ["run", "check-examples"],
  ["--filter", "typespec-asyncapi-website", "run", "check"],
];

interface Step {
  name: string;
  run: () => string | null;
}

interface CommandResult {
  code: number;
  stdout: string;
  stderr: string;
}

interface Manifest {
  version?: unknown;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

interface PullRequest {
  number: number;
  title: string;
  author: { login: string } | null;
}

function capture(
  command: string,
  args: string[],
  cwd: string = repoRoot,
): CommandResult {
  const proc = spawnSync(command, args, { cwd, encoding: "utf8" });
  return {
    code: proc.status ?? -1,
    stdout: proc.stdout ?? "",
    stderr: proc.error?.message ?? proc.stderr ?? "",
  };
}

function commandLine(command: string, args: string[], cwd: string): string {
  const dir = path.relative(repoRoot, cwd);
  const prefix = dir === "" ? "" : `(cd ${dir}) `;
  return `${prefix}${command} ${args.join(" ")}`;
}

function run(command: string, args: string[], cwd: string = repoRoot): number {
  console.log(`  $ ${commandLine(command, args, cwd)}`);
  const proc = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (proc.error !== undefined) {
    throw new Error(`could not start "${command}": ${proc.error.message}`);
  }
  return proc.status ?? -1;
}

function runChecked(
  command: string,
  args: string[],
  fix: string,
  cwd: string = repoRoot,
): string | null {
  const code = run(command, args, cwd);
  if (code === 0) {
    return null;
  }
  return failure(
    `\`${commandLine(command, args, cwd)}\` exited with code ${code}`,
    fix,
  );
}

function git(args: string[]): string {
  const result = capture("git", args);
  if (result.code !== 0) {
    throw new Error(
      `git ${args.join(" ")} failed (exit ${result.code}): ${result.stderr.trim()}`,
    );
  }
  return result.stdout.trim();
}

function failure(problem: string, fix: string): string {
  return `Problem: ${problem}\nFix: ${fix}`;
}

function indent(text: string): string {
  return text
    .split("\n")
    .map((line) => `    ${line}`)
    .join("\n");
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function shortSha(sha: string): string {
  return sha.trim().slice(0, 7);
}

function readManifest(relativePath: string): Manifest {
  const raw = readFileSync(path.join(repoRoot, relativePath), "utf8");
  return JSON.parse(raw) as Manifest;
}

function readVersion(): string {
  const { version } = readManifest("package.json");
  if (typeof version !== "string" || version === "") {
    throw new Error('package.json has no "version"');
  }
  return version;
}

function checkCleanTree(): string | null {
  const status = git(["status", "--porcelain"]);
  if (status === "") {
    return null;
  }
  return failure(
    `the working tree has uncommitted changes:\n${indent(status)}`,
    "commit or stash them, then rerun",
  );
}

function checkBranch(): string | null {
  const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);
  if (branch !== "master") {
    const problem =
      branch === "HEAD"
        ? "HEAD is detached, and releases are cut from master"
        : `the current branch is "${branch}", not "master"`;
    return failure(problem, "run `git checkout master`, then rerun");
  }
  const fetched = run("git", ["fetch", "origin"]);
  if (fetched !== 0) {
    return failure(
      "`git fetch origin` failed",
      "check network access and git credentials, then rerun",
    );
  }
  const head = capture("git", ["rev-parse", "HEAD"]);
  const remote = capture("git", ["rev-parse", "origin/master"]);
  if (head.code !== 0 || remote.code !== 0) {
    return failure(
      "HEAD or origin/master could not be resolved after the fetch",
      'check that the remote is named "origin" and has a "master" branch',
    );
  }
  if (head.stdout.trim() !== remote.stdout.trim()) {
    return failure(
      `HEAD is at ${shortSha(head.stdout)}, but origin/master is at ${shortSha(
        remote.stdout,
      )}`,
      "bring them back in sync (`git pull --ff-only` when master is behind, `git push` when it is ahead), then rerun",
    );
  }
  return null;
}

function declaredTypeScript(relativePath: string): string {
  const manifest = readManifest(relativePath);
  return (
    manifest.devDependencies?.typescript ??
    manifest.dependencies?.typescript ??
    "not declared"
  );
}

function checkTypeScriptPin(): string | null {
  const declared = manifests.map((file) => ({
    file,
    version: declaredTypeScript(file),
  }));
  const wrong = declared.filter(
    (entry) => entry.version !== pinnedTypeScript,
  );
  if (wrong.length === 0) {
    return null;
  }
  const lines = wrong.map(
    (entry) => `${entry.file}: typescript ${entry.version}`,
  );
  return failure(
    `typescript must be exactly ${pinnedTypeScript}, but is not in:\n${indent(
      lines.join("\n"),
    )}`,
    `pin it back in those manifests (astro check refuses TypeScript 7), run \`pnpm install --lockfile-only\`, commit, then rerun`,
  );
}

function tagLocations(inClone: boolean, onOrigin: boolean): string {
  if (inClone && onOrigin) {
    return "in this clone and on origin";
  }
  return inClone ? "in this clone" : "on origin";
}

function fixForExistingTag(
  tag: string,
  version: string,
  onOrigin: boolean,
): string {
  const bump =
    'bump "version" in package.json and add the CHANGELOG entry for the next release, commit, push, then rerun';
  if (onOrigin) {
    return `version ${version} was released already: ${bump}`;
  }
  return `when ${version} was released already, ${bump}; when the tag is the leftover of an aborted release, delete it with \`git tag -d ${tag}\`, then rerun`;
}

function checkTagIsNew(): string | null {
  const version = readVersion();
  const tag = `v${version}`;
  console.log(`  package.json is at ${version}, so the release tag is ${tag}`);
  const local = capture("git", [
    "rev-parse",
    "-q",
    "--verify",
    `refs/tags/${tag}`,
  ]);
  const remote = capture("git", [
    "ls-remote",
    "--tags",
    "origin",
    `refs/tags/${tag}`,
  ]);
  if (remote.code !== 0) {
    return failure(
      `origin could not be asked whether tag ${tag} exists (exit ${remote.code}): ${remote.stderr.trim()}`,
      "check network access and git credentials, then rerun",
    );
  }
  const inClone = local.code === 0;
  const onOrigin = remote.stdout.trim() !== "";
  if (inClone || onOrigin) {
    return failure(
      `tag ${tag} already exists ${tagLocations(inClone, onOrigin)}`,
      fixForExistingTag(tag, version, onOrigin),
    );
  }
  return null;
}

function checkLockfile(): string | null {
  const regenerate = runChecked(
    "pnpm",
    ["install", "--lockfile-only"],
    "fix the error pnpm reported above, then rerun",
  );
  if (regenerate !== null) {
    return regenerate;
  }
  const status = git(["status", "--porcelain"]);
  if (status !== "") {
    // The rewritten lockfile stays in the tree on purpose: reviewed and
    // committed, it is the fix.
    return failure(
      `pnpm-lock.yaml does not match the manifests; \`pnpm install --lockfile-only\` changed:\n${indent(
        status,
      )}`,
      "review that diff and commit it, then rerun (CI installs with --frozen-lockfile and fails on the same drift)",
    );
  }
  return runChecked(
    "pnpm",
    ["install", "--frozen-lockfile"],
    "fix the error pnpm reported above, then rerun",
  );
}

function checkAudit(): string | null {
  return runChecked(
    "pnpm",
    ["audit"],
    "upgrade or override the vulnerable packages pnpm listed above, then rerun. The only accepted dismissals are the documented ones under auditConfig.ignoreGhsas in pnpm-workspace.yaml",
  );
}

function checkVideoInstall(): string | null {
  return runChecked(
    "npm",
    ["ci", "--ignore-scripts"],
    "website/video is npm-managed: when package-lock.json is out of sync with package.json, regenerate it there with `npm install --package-lock-only`, commit it, then rerun",
    videoDir,
  );
}

function checkGates(): string | null {
  for (const args of gateArguments) {
    const failed = runChecked(
      "pnpm",
      args,
      "fix the failure in the output above, then rerun",
    );
    if (failed !== null) {
      return failed;
    }
  }
  return null;
}

// GitHub reports the Dependabot account as "dependabot[bot]" or as
// "app/dependabot", depending on the gh version, so compare the bare name.
function isDependabot(login: string): boolean {
  const bare = login.replace(/^app\//, "").replace(/\[bot\]$/, "");
  return bare === "dependabot";
}

function isDependencyPullRequest(pr: PullRequest): boolean {
  return (
    pr.title.startsWith("Bump") ||
    pr.title.startsWith("chore(deps)") ||
    isDependabot(pr.author?.login ?? "")
  );
}

function reportDependencyPullRequests(): void {
  const result = capture("gh", [
    "pr",
    "list",
    "--state",
    "open",
    "--json",
    "number,title,author",
  ]);
  if (result.code !== 0) {
    throw new Error(
      `gh pr list failed (exit ${result.code}): ${result.stderr.trim()}`,
    );
  }
  const open = JSON.parse(result.stdout) as PullRequest[];
  const dependency = open.filter((pr) => isDependencyPullRequest(pr));
  if (dependency.length === 0) {
    console.log(
      "No open dependency pull requests, nothing is left out of the release.",
    );
    return;
  }
  console.error(
    `WARNING: ${dependency.length} open dependency pull request(s) will NOT be in this release:`,
  );
  for (const pr of dependency) {
    console.error(
      `    #${pr.number} ${pr.title} (${pr.author?.login ?? "unknown author"})`,
    );
  }
  console.error(
    "Merge them and rerun to include them, or tag knowing they are left out.",
  );
}

function warnAboutDependencyPullRequests(): void {
  try {
    reportDependencyPullRequests();
  } catch (error) {
    console.error(
      `WARNING: open dependency pull requests could not be checked (${messageOf(
        error,
      )}). Review them by hand: none of them will be in the release.`,
    );
  }
}

const steps: Step[] = [
  { name: "working tree is clean", run: checkCleanTree },
  { name: "branch is master and matches origin/master", run: checkBranch },
  {
    name: `typescript ${pinnedTypeScript} is pinned in both manifests`,
    run: checkTypeScriptPin,
  },
  { name: "release tag does not exist yet", run: checkTagIsNew },
  { name: "lockfile matches the manifests", run: checkLockfile },
  { name: "pnpm audit is clean", run: checkAudit },
  { name: "website/video installs with npm ci", run: checkVideoInstall },
  {
    name: "verify, check-examples and website check pass",
    run: checkGates,
  },
];

function runStep(step: Step): string | null {
  try {
    return step.run();
  } catch (error) {
    return failure(
      messageOf(error),
      "this step could not run; fix the error, then rerun",
    );
  }
}

function main(): number {
  console.log(
    `Release preflight: ${steps.length} checks, stopping at the first failure.`,
  );
  for (const [index, step] of steps.entries()) {
    console.log(`\n==> [${index + 1}/${steps.length}] ${step.name}`);
    const failed = runStep(step);
    if (failed !== null) {
      console.error(
        `\nFAILED at step ${index + 1} of ${steps.length} (${step.name})\n`,
      );
      console.error(indent(failed));
      console.error(
        "\nNothing was tagged or published. Fix it, then rerun `pnpm run release:preflight`.",
      );
      return 1;
    }
  }
  warnAboutDependencyPullRequests();
  const version = readVersion();
  console.log(
    `\nRelease preflight PASSED for ${version}: all ${steps.length} checks are green and tag v${version} does not exist yet.`,
  );
  return 0;
}

if (import.meta.main) {
  process.exit(main());
}
