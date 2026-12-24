import { execFileSync } from 'node:child_process';

/** Date (YYYY-MM-DD) of the last commit that touched a path, or null if there is none. */
export function lastCommitDate(root: string, path: string): string | null {
  const git = (...args: string[]) =>
    execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  try {
    // In a shallow clone every path appears to change in the oldest fetched commit.
    if (git('rev-parse', '--is-shallow-repository') === 'true') return null;
    return git('log', '-1', '--format=%cs', '--', path) || null;
  } catch {
    return null;
  }
}
