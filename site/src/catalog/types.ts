export type ArtifactType = 'plugin' | 'skill' | 'agent' | 'command' | 'hook' | 'mcp';

/** One searchable card. This is what the browser downloads. */
export interface IndexRecord {
  id: string;
  type: ArtifactType;
  name: string;
  description: string | null;
  plugin: string;
  author: string | null;
  /** Version of the plugin; null when the commit is its version. */
  version: string | null;
  updated: string | null;
  keywords: string[];
  body: string;
  url: string;
  sourcePath: string;
}

/** A skill, agent or command: something that has its own page. */
export interface Artifact {
  record: IndexRecord;
  /** How a user calls it; null when only Claude can use it. */
  invocation: string | null;
  manualOnly: boolean;
  tools: string[];
  markdown: string;
}

export interface HookAccess {
  event: string;
  matcher: string | null;
  kind: string;
  action: string;
  sourcePath: string;
}

/** Holds only the names of environment variables and headers, never values. */
export interface McpAccess {
  name: string;
  transport: string;
  target: string;
  env: string[];
  headers: string[];
  sourcePath: string;
}

export interface Plugin {
  record: IndexRecord;
  artifacts: Artifact[];
  access: { hooks: HookAccess[]; mcpServers: McpAccess[]; scripts: string[] };
  readme: string | null;
  changelog: ChangelogEntry[];
}

export interface ChangelogEntry {
  name: string;
  date: string;
  items: string[];
}

export interface Catalog {
  marketplace: string;
  plugins: Plugin[];
  records: IndexRecord[];
  changelog: ChangelogEntry[];
  warnings: string[];
}
