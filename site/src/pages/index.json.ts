import { catalog } from '../catalog/current.ts';

/** The search index the browser downloads. */
export const GET = () => Response.json({ marketplace: catalog.marketplace, records: catalog.records });
