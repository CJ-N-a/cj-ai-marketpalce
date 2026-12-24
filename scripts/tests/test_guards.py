"""Allow and deny tables for the guard hooks of the plugins.

Run from the repository root: python3 -m unittest discover -s scripts/tests
Each case sends a PreToolUse payload to a guard: allowed calls must exit with 0,
denied calls with 2 and a reason. Adapted from CJ-N-a/dev-digest (MIT License).
"""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor

REPO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DRAFT = "# Spec: X\nSpec ID: SPEC-01\nStatus: draft\n\n## Problem and user\ntext\n"


def bash(cmd):
    return {"tool_name": "Bash", "tool_input": {"command": cmd}}


def write(path, content="x"):
    return {"tool_name": "Write", "tool_input": {"file_path": path, "content": content}}


def edit(path, old="a", new="b"):
    return {"tool_name": "Edit", "tool_input": {"file_path": path, "old_string": old, "new_string": new}}


def read(path):
    return {"tool_name": "Read", "tool_input": {"file_path": path}}


def agent(kind=None):
    return {"tool_name": "Agent", "tool_input": {"prompt": "p", **({"subagent_type": kind} if kind else {})}}


READ_ONLY_ALLOW = [
    bash("git diff --name-only main...HEAD"),
    bash("git log --oneline -5 | head -3"),
    bash("git branch --show-current"),
    bash("rg -n '$inferSelect' src | head -20"),
    bash("rg '.*Service' src"),
    bash("rg -n 'process.env' src 2>/dev/null"),
    bash("find src -name '*.ts' -newer README.md"),
    bash("cd server && ls"),
    read("src/app.ts"),
    read("server/.env.example"),
]
COMMON_DENY = [bash(c) for c in (
    "rm -rf x", "ls; rm x", "ls || rm x", "ls & rm x", "echo $(whoami)", "cat `ls`", "cat $HOME/x",
    "find . -name x -delete", "find . -exec rm {} +", 'node -e "1"', "python3 -c 'print(1)'",
    "cat server/.env", "cat .env.local", 'cat ".env"', "cat .e*", "cat {.env,x}", "git show HEAD:.env",
    "cd /tmp && ls", "cd .. && ls", 'rg "x', "git checkout main", "git branch -D main", "git commit -m x", "git push", "git reset --hard",
    "git diff --output=x.patch", "git diff --outp=x.patch", "git grep -Ovi x", "git -C . commit -m x",
    "pnpm install", "npm install zod", "pnpm add zod", "docker ps", "pnpm db:migrate", "npx some-tool",
    "ls | xargs rm", "ls | sort -o out.txt", "ls | sort -uo out.txt", "ls | uniq - out.txt", "rg --pre cat x",
    "ls\nrm x", "FOO=1 ls", "ls > out.txt", "pnpm -w deploy test", "npm deploy", "pnpm test:watch", "pnpm lint:fix",
)] + [read("server/.env"), write("server/.env"), write("/tmp/x.ts"), write(".git/hooks/pre-commit")]
CHECKS = [bash(c) for c in (
    "pnpm test", "npm test", "npm run typecheck", "yarn lint", "bun test", "bun run check", "pnpm -r test",
    "pnpm --filter web test:unit", "npm -w api run lint", "yarn workspace web test", "cd server && pnpm arch:check",
    "pnpm exec vitest run src/a.test.ts 2>&1 | tail -30", "pnpm exec tsc --noEmit", "npx --no-install eslint src",
    "pnpm exec depcruise src --config .dependency-cruiser.cjs",
)]
CHECKS_DENY = [bash(c) for c in (
    "pnpm test -- --update", "pnpm exec vitest run -u", "pnpm exec vitest", "pnpm exec vitest run --coverage",
    "pnpm exec tsc", "pnpm exec eslint --fix src", "pnpm exec depcruise src --output-to x.html", "npx vitest run",
    "pytest",
)]
PLUGIN_OF = {
    "architecture-reviewer": "architecture-review",
    "spec-creator": "sdd-engineering",
    "implementation-planner": "sdd-engineering",
    "implementer": "sdd-engineering",
    "plan-verifier": "sdd-engineering",
}


class Guards(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = os.path.realpath(temp.name)
        for folder in ("server", "src", "specs/plans", ".claude/agents", "agents"):
            os.makedirs(os.path.join(self.root, folder))
        for name in ("README.md", "agents/README.md", "specs/README.md"):
            self.put(name, "x")

    def put(self, path, content):
        with open(os.path.join(self.root, path), "w", encoding="utf-8") as f:
            f.write(content)

    def call(self, name, payload, agent_type=None):
        plugin = PLUGIN_OF[name]
        data = {"cwd": self.root, "agent_type": agent_type or f"{plugin}:{name}", **payload}
        done = subprocess.run(
            [sys.executable, os.path.join(REPO, "plugins", plugin, "scripts", "guard.py")],
            input=json.dumps(data), capture_output=True, text=True, timeout=10,
            env={**os.environ, "CLAUDE_PROJECT_DIR": self.root},
        )
        return done.returncode, done.stderr

    def check(self, name, allow, deny):
        cases = [(0, payload) for payload in allow] + [(2, payload) for payload in deny]
        with ThreadPoolExecutor(max_workers=4) as pool:  # each case is a process, and none changes files
            results = pool.map(lambda case: self.call(name, case[1]), cases)
            for (expected, payload), (code, reason) in zip(cases, results):
                with self.subTest(agent=name, payload=payload):
                    self.assertEqual(code, expected, reason or "not blocked")
                    if expected:
                        self.assertTrue(reason.startswith("Blocked ("), reason)

    def test_read_only_agents(self):
        for name in ("architecture-reviewer", "plan-verifier"):
            self.check(name, READ_ONLY_ALLOW + CHECKS, COMMON_DENY + CHECKS_DENY + [
                write("src/x.ts"), edit("src/app.ts"), write("specs/plans/x.md"), bash("pnpm build"), agent("fork"),
            ])

    def test_spec_creator(self):
        name = "specs/2026-12-17-guard-test.md"
        self.check("spec-creator", READ_ONLY_ALLOW + [
            write(name, DRAFT), write("server/" + name, DRAFT), write("docs/" + name, DRAFT),
            agent("research-tools:researcher"),
        ], COMMON_DENY + [
            write("specs/README.md", DRAFT), write("specs/guard-test.md", DRAFT),
            write("specs/2026-13-17-guard-test.md", DRAFT), write("specs/plans/2026-12-17-guard-test.md", DRAFT),
            write("specs/../docs/2026-12-17-guard-test.md", DRAFT), write("src/app.ts", DRAFT),
            write(name, DRAFT.replace("draft", "approved")), write(name, "no status"), edit(name),
            bash("pnpm test"), agent("researcher"), agent("sdd-engineering:implementer"), agent(),
        ])

    def test_existing_spec(self):
        path = "specs/2026-12-17-x.md"
        for status, payload, expected in (
            ("draft", edit(path, "text", "new text"), 0),
            ("draft", write(path, DRAFT + "more"), 0),
            ("draft", edit(path, "Status: draft", "Status: approved"), 2),
            ("approved", edit(path, "text", "new text"), 2),
            ("approved", write(path, DRAFT), 2),
        ):
            with self.subTest(status=status, payload=payload):
                self.put(path, DRAFT.replace("Status: draft", f"Status: {status}"))
                self.assertEqual(self.call("spec-creator", payload)[0], expected)

    def test_planner(self):
        self.check("implementation-planner", READ_ONLY_ALLOW + [
            write("specs/plans/feature.md"), edit("specs/plans/2026-12-17-x.md"), write("docs/plans/x.md"),
        ], COMMON_DENY + [
            write("specs/2026-12-17-x.md", DRAFT), write("src/app.ts"), write("specs/plans/x.ts"),
            bash("pnpm test"), agent("research-tools:researcher"),
        ])

    def test_implementer(self):
        self.check("implementer", READ_ONLY_ALLOW + CHECKS + [
            write("src/x.ts", "process.env.X"), edit("AGENTS.md"), write(".env.example"), write("e2e/specs/x.flow.json"),
            bash("npm ci"), bash("pnpm install --frozen-lockfile"), bash("pnpm build"), bash("cd server && pnpm db:generate"),
            bash("sed -n '10,40p' src/app.ts"), bash("diff a.ts b.ts"), bash("cp README.md src/x.md"),
            bash("mkdir -p 'src/app/[id]/_components'"), bash("rm src/old.ts"),
        ], COMMON_DENY + CHECKS_DENY + [
            edit("specs/2026-12-17-x.md"), edit("specs/plans/x.md"), write("server/specs/x.md"),
            write(".claude/agents/x.md"), write(".CLAUDE/agents/x.md"), write(".claude/check-commands.txt"),
            edit("pnpm-lock.yaml"), bash("sed -i s/a/b/ specs/plans/x.md"), bash("sed -n 'w out.txt' README.md"),
            bash("cp README.md .claude/agents"), bash("cp README.md .claud[e]/agents"),
            bash("cd .claude && cp README.md x.md"), bash("cp README.md specs"), bash("cp -r src x"),
            bash("mv specs old"), bash("mv specs/README.md x.md"), bash("rm specs/README.md"), bash("rm -r src"),
            bash("rm /tmp/x"), bash("mkdir .claude/x"), agent("fork"),
        ])
        payload = {**bash("cp agents/README.md agents/x.md"), "cwd": os.path.join(self.root, ".claude")}
        self.assertEqual(self.call("implementer", payload)[0], 2)

    def test_project_commands(self):
        self.put(".claude/check-commands.txt", "# Python\npytest\nmake check\n")
        for name in ("implementer", "plan-verifier", "architecture-reviewer"):
            self.check(name, [bash("pytest tests/test_a.py | tail -5"), bash("make check")],
                       [bash("make deploy"), bash("pytest; rm x")])
        self.check("spec-creator", [], [bash("pytest")])

    def test_others_are_not_limited(self):
        for kind in ("general-purpose", "implementer", "other:implementer"):
            self.assertEqual(self.call("implementer", bash("rm -rf x"), kind)[0], 0)
        done = subprocess.run([sys.executable, os.path.join(REPO, "plugins/sdd-engineering/scripts/guard.py")],
                              input=json.dumps(bash("rm -rf x")), capture_output=True, text=True, timeout=10)
        self.assertEqual(done.returncode, 0)


if __name__ == "__main__":
    unittest.main()
