"""Shared rules for the agent guards.

This file exists in several plugins, because an installed plugin cannot read
files of another one. Keep the copies identical: scripts/check.sh compares them.

A guard is a PreToolUse hook. It limits only the agents listed in the RULES of
its guard.py and ignores every other agent and the main session. Exit code 2
denies the call, and stderr tells the agent why. Malformed input exits with 0.

Bash is checked against an allowlist. A command is split into `&&` segments and
`|` pipes: each segment must be an allowed command, and each pipe target a
read-only filter. The guard prevents mistakes; it is not a security sandbox,
because the allowed test commands run the project's own code.
"""
import json
import os
import re
import shlex
import sys

FILTERS = {"head", "tail", "grep", "rg", "wc", "sort", "uniq"}
GIT_READ = {"diff", "log", "show", "status", "blame", "ls-files", "merge-base", "rev-parse", "grep"}
FIND_WRITE = {"-exec", "-execdir", "-delete", "-ok", "-okdir", "-fprint", "-fprint0", "-fls", "-fprintf"}
WRITE_TOOLS = ("Write", "Edit", "MultiEdit", "NotebookEdit")
CHECK_FILE = os.path.join(".claude", "check-commands.txt")

# Options before the script name. The meaning of -w differs: npm expects a value, pnpm does not.
VALUE_OPTIONS = {"npm": {"--workspace", "-w"}, "pnpm": {"--filter", "-F"}, "yarn": set(), "bun": {"--filter"}}
FLAG_OPTIONS = {
    "npm": {"--workspaces", "-ws"}, "pnpm": {"-r", "--recursive", "-w", "--workspace-root"}, "yarn": set(), "bun": set(),
}
CHECK_SCRIPT = re.compile(r"(test|tests|typecheck|type-check|types|tsc|lint|check|arch)([:-][\w-]+)*")
MUTATING_PART = re.compile(r"[:-](fix|write|update|watch|ui|dev|deploy|publish|release)\b")
CHECK_TOOLS = {"vitest", "jest", "tsc", "eslint", "biome", "depcruise"}
CHECK_DENIED_ARGS = {
    "-u", "--update", "--updateSnapshot", "--coverage", "--watch", "--watchAll", "--ui", "--fix",
    "--write", "--apply", "--unsafe", "--init", "--output-to", "-f", "--outputFile", "--output-file",
    "-o", "-b", "--build", "--outDir", "--generateTrace",
}


class Denied(Exception):
    pass


def resolve(base, path):
    if not path:
        return ""
    return os.path.realpath(os.path.join(base, os.path.expanduser(path)))


def rel(root, target):
    """Path relative to the project with forward slashes, or None if it is outside."""
    if not target or not (target == root or target.startswith(root + os.sep)):
        return None
    return os.path.relpath(target, root).replace(os.sep, "/")


def is_secret(path):
    name = os.path.basename(path.rstrip("/")).lower()
    return bool(re.fullmatch(r"\.env(\..+)?", name)) and not re.fullmatch(r"\.env\.(example|sample|template)", name)


def mentions_secret(token):
    """True if a command argument names an .env file, also as `HEAD:.env` or `--file=.env`."""
    return any(is_secret(part) for part in re.split(r"[=:,]", token))


def has_dot_glob(cmd):
    """True for an unquoted pattern such as `.e*`, which the shell could expand to .env."""
    unquoted = re.sub(r"'[^']*'|\"[^\"]*\"", "''", cmd)
    return bool(re.search(r"(^|[\s/=:])['{]*\.[^\s/]*[*?\[{]|\{[^\s}]*\.e", unquoted))


def has_arg(args, banned):
    return any(a.split("=", 1)[0] in banned for a in args)


# ---------------------------------------------------------------- commands

def base_read(t, root, cwd):
    """Read-only commands that every guarded agent may run."""
    name, args = t[0], t[1:]
    if name == "git":
        if args == ["branch", "--show-current"]:
            return True
        if not args or args[0] not in GIT_READ:
            return False
        # git accepts shortened options; -O and --open-files-in-pager start a program.
        return not any(a.startswith(("--out", "--open", "--ext-diff", "--textconv", "-O")) for a in args[1:]
                       if not a.startswith("--output-indicator"))
    if name in ("ls", "cat", "head", "tail", "wc", "grep", "pwd"):
        return True
    if name == "rg":
        return not has_arg(args, {"--pre", "--hostname-bin"})
    if name == "find":
        return not any(a in FIND_WRITE for a in args)
    return False


def script_name(t):
    """The package script a runner command starts, with its arguments, or None."""
    runner, args = t[0], t[1:]
    if runner not in VALUE_OPTIONS:
        return None
    while args:
        if args[0] in FLAG_OPTIONS[runner]:
            args = args[1:]
        elif args[0].split("=", 1)[0] in VALUE_OPTIONS[runner]:
            args = args[1:] if "=" in args[0] else args[2:]
        elif runner == "yarn" and args[0] == "workspace":
            args = args[2:]
        else:
            break
    explicit = bool(args) and args[0] in ("run", "run-script")
    if explicit:
        args = args[1:]
    elif runner == "npm" and args[:1] != ["test"]:
        return None  # npm runs other scripts only through `run`
    return (args[0], args[1:]) if args else None


def check_command(t, root, cwd):
    """Type check, test, lint and architecture check commands that change no files."""
    if has_arg(t, CHECK_DENIED_ARGS):
        return False
    if t[:2] == ["pnpm", "exec"] or t[:2] == ["yarn", "exec"]:
        tool = t[2:]
    elif t[:2] in (["npx", "--no-install"], ["npx", "--no"], ["bunx", "--no-install"]):
        tool = t[2:]
    else:
        tool = None
    if tool is not None:
        if not tool or tool[0] not in CHECK_TOOLS:
            return False
        if tool[0] == "tsc":
            return "--noEmit" in tool
        if tool[0] == "vitest":
            return tool[1:2] == ["run"]
        if tool[0] == "biome":
            return tool[1:2] in (["check"], ["lint"], ["ci"])
        return True
    script = script_name(t)
    if script and CHECK_SCRIPT.fullmatch(script[0]) and not MUTATING_PART.search(script[0]):
        return True
    return project_command(t, root)


def project_command(t, root):
    """Commands the project allows in .claude/check-commands.txt, one per line."""
    try:
        with open(os.path.join(root, CHECK_FILE), encoding="utf-8") as f:
            lines = [line.strip() for line in f]
    except OSError:
        return False
    for line in lines:
        if not line or line.startswith("#"):
            continue
        try:
            allowed = shlex.split(line)
        except ValueError:
            continue
        if allowed and t[:len(allowed)] == allowed:
            return True
    return False


def check_filter(t):
    name, args = t[0], t[1:]
    if name not in FILTERS:
        raise Denied(f"'{name}' is not an allowed pipe filter ({', '.join(sorted(FILTERS))}).")
    if name == "sort" and any(re.match(r"-[a-zA-Z]*o|--o|--comp", a) for a in args):
        raise Denied("sort may not write files or start programs.")
    if name == "uniq" and len([a for a in args if not a.startswith("-") and not a.isdigit()]) > 0:
        raise Denied("uniq may only read from the pipe.")
    if name == "rg" and has_arg(args, {"--pre", "--hostname-bin"}):
        raise Denied("rg may not start other programs.")


def check_bash(cmd, root, start, allowed):
    if "\n" in cmd or "\r" in cmd:
        raise Denied("multi-line commands are not allowed; run one command at a time.")
    unquoted = re.sub(r"'[^']*'", "''", cmd)  # text in single quotes is literal
    if "`" in unquoted or re.search(r"\$[A-Za-z_{(]", unquoted):
        raise Denied("command substitution and $VARIABLES are not allowed (single-quote a literal $).")
    if has_dot_glob(cmd):
        raise Denied("patterns that could match .env files are not allowed; name the file.")
    scrubbed = re.sub(r"\d?>&\d(?!\S)|\d?>\s*/dev/null(?!\S)", "", cmd)
    try:
        lexer = shlex.shlex(scrubbed, posix=True, punctuation_chars=True)
        lexer.whitespace_split = True
        lexer.commenters = ""
        tokens = list(lexer)
    except ValueError as error:
        raise Denied(f"cannot parse the command ({error}).")
    if not tokens:
        raise Denied("empty command.")
    for token in tokens:
        if set(token) <= set("();<>|&") and token and token not in ("&&", "|"):
            raise Denied(f"shell operator '{token}' is not allowed (only && and pipes into filters).")
        if mentions_secret(token):
            raise Denied(".env files are off limits.")

    cwd, segments, current = start, [], []
    for token in tokens + ["&&"]:
        if token == "&&":
            if not current:
                raise Denied("empty segment around '&&'.")
            segments.append(current)
            current = []
        else:
            current.append(token)

    for segment in segments:
        pipes, current = [], []
        for token in segment + ["|"]:
            if token == "|":
                if not current:
                    raise Denied("empty pipe segment.")
                pipes.append(current)
                current = []
            else:
                current.append(token)
        head, rest = pipes[0], pipes[1:]
        if head[0] == "cd":
            if rest or len(head) != 2:
                raise Denied("use plain 'cd <dir>'.")
            cwd = resolve(cwd, head[1])
            if rel(root, cwd) is None:
                raise Denied(f"cd outside the project is not allowed ({head[1]}).")
            continue
        if not any(rule(head, root, cwd) for rule in allowed):
            raise Denied(f"'{' '.join(head[:3])}' is not on this agent's list of allowed commands.")
        for target in rest:
            check_filter(target)


# ---------------------------------------------------------------- entry point

def main(rules):
    """rules: agent type -> {"bash": [...], "write": function or None, "agents": (...), "hint": text}."""
    try:
        data = json.load(sys.stdin)
        agent = data.get("agent_type")
        tool = data.get("tool_name", "")
        args = data.get("tool_input") or {}
    except Exception:
        sys.exit(0)
    rule = rules.get(agent)
    if rule is None:
        sys.exit(0)
    root = os.path.realpath(os.environ.get("CLAUDE_PROJECT_DIR") or data.get("cwd") or os.getcwd())
    start = os.path.realpath(data.get("cwd") or root)
    if rel(root, start) is None:
        start = root
    try:
        if tool in WRITE_TOOLS:
            if not rule.get("write"):
                raise Denied("this agent is read-only.")
            target = resolve(start, args.get("file_path") or args.get("notebook_path"))
            if rel(root, target) is None:
                raise Denied(f"writing outside the project is not allowed ({target or '?'}).")
            if is_secret(target):
                raise Denied(".env files are off limits.")
            rule["write"](root, tool, args, target)
        elif tool == "Read":
            if is_secret(resolve(start, args.get("file_path"))) or is_secret(args.get("file_path") or ""):
                raise Denied(".env files are off limits.")
        elif tool in ("Agent", "Task"):
            if args.get("subagent_type") not in rule.get("agents", ()):
                raise Denied(f"this agent may start only: {', '.join(rule.get('agents', ())) or 'none'}.")
        elif tool == "Bash":
            check_bash(args.get("command", ""), root, start, rule["bash"])
    except Denied as error:
        hint = rule.get("hint")
        print(f"Blocked ({agent}): {error}{' ' + hint if hint else ''}", file=sys.stderr)
        sys.exit(2)
    sys.exit(0)
