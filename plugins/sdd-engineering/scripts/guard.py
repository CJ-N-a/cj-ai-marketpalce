#!/usr/bin/env python3
"""PreToolUse guard of the sdd-engineering plugin. See guard_lib.py.

- spec-creator: writes only draft specs, starts only the researcher
- implementation-planner: writes only plans
- implementer: writes project files, but not specs, plans, lockfiles, .claude/ or .git/
- plan-verifier: writes nothing
"""
import glob
import os
import re
import sys

sys.dont_write_bytecode = True  # the plugin directory must stay unchanged
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from guard_lib import Denied, base_read, check_command, is_secret, main, rel, resolve, script_name  # noqa: E402

SPEC = re.compile(r"(.*/)?specs/\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])-[a-z0-9]+(-[a-z0-9]+)*\.md")
PLAN = re.compile(r"(.*/)?plans/[A-Za-z0-9][\w.-]*\.md")
LOCKFILES = {"pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock", "bun.lockb"}
PROTECTED = [  # compared in lower case, because some file systems ignore case
    (re.compile(r"(.*/)?\.git(/.*)?"), "git internals are off limits"),
    (re.compile(r"(.*/)?\.claude(/.*)?"), "Claude configuration belongs to the main session"),
    (re.compile(r"(.*/)?(specs|plans)/(.*/)?[^/]+\.md"), "specs and plans are read-only"),
]
BUILD_SCRIPT = re.compile(r"(build|generate|codegen|db:generate)([:-][\w-]+)*")
INSTALLS = (
    ["npm", "ci"],
    ["pnpm", "install", "--frozen-lockfile"],
    ["yarn", "install", "--immutable"],
    ["yarn", "install", "--frozen-lockfile"],
    ["bun", "install", "--frozen-lockfile"],
)
FILE_COMMANDS = {"cp": {"-p"}, "mv": set(), "mkdir": {"-p"}, "rm": {"-f"}}


def is_draft(text):
    """Exactly one `Status:` line before the first section, and it says draft."""
    header = re.split(r"^## ", text, maxsplit=1, flags=re.M)[0]
    return re.findall(r"^Status:[ \t]*(.*?)[ \t]*$", header, flags=re.M) == ["draft"]


def write_spec(root, tool, args, target):
    path = rel(root, target)
    if tool not in ("Write", "Edit"):
        raise Denied(f"{tool} is not allowed.")
    if not SPEC.fullmatch(path):
        raise Denied(f"{path} is not a spec (specs/YYYY-MM-DD-<feature>.md).")
    current = None
    if os.path.exists(target):
        with open(target, encoding="utf-8") as f:
            current = f.read()
        if not is_draft(current):
            raise Denied(f"{path} is not a draft; write a new spec that supersedes it.")
    if tool == "Write":
        result = args.get("content", "")
    else:
        old, new = args.get("old_string", ""), args.get("new_string", "")
        if current is None or not old:
            raise Denied("Edit needs an existing file and a non-empty old_string.")
        result = current.replace(old, new, -1 if args.get("replace_all") else 1)
    if not is_draft(result):
        raise Denied("the header must keep exactly one `Status: draft` line; the main session sets approval.")


def write_plan(root, tool, args, target):
    path = rel(root, target)
    if not PLAN.fullmatch(path):
        raise Denied(f"{path} is not a plan (plans/<name>.md).")


def check_target(root, target):
    path = rel(root, target)
    if path is None:
        raise Denied(f"changing files outside the project is not allowed ({target or '?'}).")
    if is_secret(target):
        raise Denied(".env files are off limits; new settings go into .env.example.")
    if os.path.basename(path).lower() in LOCKFILES:
        raise Denied(f"only the package manager changes lockfiles ({path}).")
    for pattern, reason in PROTECTED:
        if pattern.fullmatch(path.lower()):
            raise Denied(f"{reason} ({path}).")


def write_code(root, tool, args, target):
    check_target(root, target)


def expand(cwd, arg):
    """The path itself plus everything the shell could expand it to."""
    if "{" in arg:
        raise Denied("brace expansion is not allowed in file commands.")
    return [resolve(cwd, arg)] + [os.path.realpath(p) for p in glob.glob(os.path.join(cwd, os.path.expanduser(arg)))]


def file_command(t, root, cwd):
    """cp, mv, mkdir and rm for single files outside the protected paths."""
    name = t[0]
    if name not in FILE_COMMANDS:
        return False
    flags = {a for a in t[1:] if a.startswith("-")}
    paths = [a for a in t[1:] if not a.startswith("-")]
    if not flags <= FILE_COMMANDS[name]:
        raise Denied(f"{name} allows only these options: {', '.join(sorted(FILE_COMMANDS[name])) or 'none'}.")
    if len(paths) < (2 if name in ("cp", "mv") else 1):
        raise Denied(f"{name}: missing path.")
    if name in ("mkdir", "rm"):
        for path in paths:
            for target in expand(cwd, path):
                check_target(root, target)
        return True
    destinations = expand(cwd, paths[-1])
    for path in paths[:-1]:
        for source in expand(cwd, path):
            if is_secret(source):
                raise Denied(".env files are off limits.")
            if os.path.isdir(source):
                raise Denied(f"{name} works on single files, not directories.")
            if name == "mv":
                check_target(root, source)
            for destination in destinations:
                inside = os.path.join(destination, os.path.basename(source))
                check_target(root, os.path.realpath(inside) if os.path.isdir(destination) else destination)
    return True


def build_command(t, root, cwd):
    """Installs from the lockfile, builds, code generation, and reading helpers."""
    if t in INSTALLS or t[0] == "diff":
        return True
    if t[:2] == ["sed", "-n"]:  # only to print lines: sed -n '10,40p' file
        return len(t) == 4 and bool(re.fullmatch(r"\d+(,(\d+|\$))?p", t[2]))
    script = script_name(t)
    return bool(script and BUILD_SCRIPT.fullmatch(script[0]))


main({
    "sdd-engineering:spec-creator": {
        "bash": [base_read],
        "write": write_spec,
        "agents": ("research-tools:researcher",),
    },
    "sdd-engineering:implementation-planner": {"bash": [base_read], "write": write_plan},
    "sdd-engineering:implementer": {
        "bash": [base_read, check_command, build_command, file_command],
        "write": write_code,
        "hint": "Change files with Write and Edit. If the plan needs something blocked, report it under Deviations.",
    },
    "sdd-engineering:plan-verifier": {"bash": [base_read, check_command]},
})
