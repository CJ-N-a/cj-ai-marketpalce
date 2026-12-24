// Addresses, commands and labels shared by the build and the browser.
import type { ArtifactType } from './catalog/types.ts';

export const REPOSITORY = 'CJ-N-a/cj-ai-marketpalce';
export const REPOSITORY_URL = `https://github.com/${REPOSITORY}`;
export const ORIGIN = 'https://cj-n-a.github.io';
export const BASE = '/cj-ai-marketpalce';
export const SITE_NAME = 'CJ AI Marketplace';

/** Address of a page of this site: link('plugins/x/'). */
export const link = (path = ''): string => `${BASE}/${path}`;
/** Address of a repository file or directory on GitHub. */
export const sourceLink = (path: string): string =>
  `${REPOSITORY_URL}/blob/main/${path.split('/').map(encodeURIComponent).join('/')}`;

export const ADD_COMMAND = `claude plugin marketplace add ${REPOSITORY}`;
export const installCommand = (plugin: string, marketplace: string): string =>
  `claude plugin install ${plugin}@${marketplace}`;

export const TYPES: Record<ArtifactType, { one: string; many: string }> = {
  plugin: { one: 'Plugin', many: 'Plugins' },
  skill: { one: 'Skill', many: 'Skills' },
  agent: { one: 'Agent', many: 'Agents' },
  command: { one: 'Command', many: 'Commands' },
  hook: { one: 'Hook', many: 'Hooks' },
  mcp: { one: 'MCP server', many: 'MCP servers' },
};
export const TYPE_NAMES = Object.keys(TYPES) as ArtifactType[];
