// Addresses and commands shared by the build and the browser.
import type { ArtifactType } from './catalog/types.ts';
import { t } from './translations.ts';

export const REPOSITORY = 'CJ-N-a/cj-ai-marketpalce';
export const REPOSITORY_URL = `https://github.com/${REPOSITORY}`;
export const ORIGIN = 'https://cj-n-a.github.io';
export const BASE = '/cj-ai-marketpalce';

/** Address of a page of this site: link('plugins/x/'). */
export const link = (path = ''): string => `${BASE}/${path}`;
/** Address of a repository file or directory on GitHub. */
export const sourceLink = (path: string): string =>
  `${REPOSITORY_URL}/blob/main/${path.split('/').map(encodeURIComponent).join('/')}`;

export const ADD_COMMAND = `claude plugin marketplace add ${REPOSITORY_URL}.git`;
export const installCommand = (plugin: string, marketplace: string): string =>
  `claude plugin install ${plugin}@${marketplace}`;

export const TYPE_NAMES = Object.keys(t.types) as ArtifactType[];
