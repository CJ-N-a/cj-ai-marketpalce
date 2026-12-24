import { resolve } from 'node:path';

/** This repository: npm scripts run in site/, one level below. Only tests set CATALOG_ROOT. */
export const CATALOG_ROOT = resolve(process.env.CATALOG_ROOT ?? '..');
