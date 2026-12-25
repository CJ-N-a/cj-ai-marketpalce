// Every text of the interface. Components, pages, and browser scripts take their texts only from here.
import type { ArtifactType } from './catalog/types.ts';

const types: Record<ArtifactType, { one: string; many: string }> = {
  plugin: { one: 'Plugin', many: 'Plugins' },
  skill: { one: 'Skill', many: 'Skills' },
  agent: { one: 'Agent', many: 'Agents' },
  command: { one: 'Command', many: 'Commands' },
  hook: { one: 'Hook', many: 'Hooks' },
  mcp: { one: 'MCP server', many: 'MCP servers' },
};

export const t = {
  /** Language of the texts below, for <html lang>. */
  lang: 'en',
  siteName: 'CJ AI Marketplace',
  types,

  common: {
    noDescription: 'No description',
    viewSource: 'View source on GitHub',
    whatsNew: "What's new",
    tools: 'Tools',
    access: 'What this plugin can access',
  },
  header: {
    search: 'Search the catalog',
    navigation: 'Main',
    gettingStarted: 'Getting started',
    github: 'GitHub',
    lightTheme: 'Light theme',
    darkTheme: 'Dark theme',
  },
  copy: {
    button: 'Copy',
    label: (text: string) => `Copy: ${text}`,
    done: 'Copied',
    failed: 'Could not copy. Select the command and copy it manually.',
  },
  home: {
    title: 'Find the right tool for Claude Code',
    intro: "Search the team's plugins, skills, and agents, then copy the install command.",
    search: 'Describe what you need',
    browseByType: 'Browse by type',
    allUpdates: 'All updates',
    allPlugins: 'All plugins',
    noScript: 'Search needs JavaScript. You can still open every plugin from here.',
    emptyTitle: 'The catalog is empty',
    emptyText: 'Plugins appear here after they are merged into the main branch.',
    emptyAction: 'How to add a plugin',
  },
  results: {
    all: 'All',
    filter: 'Filter by type',
    loading: 'Loading…',
    failed: 'Search could not be loaded. Reload the page to try again.',
    pageTitle: 'Browse',
    browse: 'Browse the catalog',
    foundFor: (query: string) => `Results for “${query}”`,
    count: (count: number) => `${count} ${count === 1 ? 'artifact' : 'artifacts'}`,
    nothingFor: (query: string) => `Nothing found for “${query}”`,
    nothing: 'Nothing here yet',
    nothingText: 'Try other words or remove the filter.',
    clear: 'Clear search and filter',
    /** Followed by the plugin name as a link. */
    partOf: 'Part of',
    copyInstall: 'Copy install',
    copyInstallLabel: (plugin: string) => `Copy install command for ${plugin}`,
    open: 'Open',
    openLabel: (name: string) => `Open ${name}`,
  },
  plugin: {
    back: 'Back to the catalog',
    version: (version: string) => `Version ${version}`,
    updated: (date: string) => `Updated ${date}`,
    contents: 'Contents',
    readme: 'README',
    changelog: 'Changelog',
  },
  artifact: {
    breadcrumbs: 'Breadcrumbs',
    catalog: 'Catalog',
    manualOnly: 'Manual only',
    howToUse: 'How to use it',
    automatic: 'Used automatically by Claude',
    fullText: 'Full text',
  },
  installation: {
    title: 'Installation',
    text: (plugin: string) => `Installs the whole ${plugin} plugin. Run the first command once per computer.`,
  },
  access: {
    nothing: 'Nothing declared',
    environment: 'Environment variables:',
    headers: 'Headers:',
    scripts: 'Scripts',
    note: "Taken from the plugin's files. This is not a security guarantee.",
  },
  gettingStarted: {
    intro: 'Run these commands in a terminal.',
    addTitle: '1. Add the marketplace',
    addText: 'You need to do this once per computer.',
    installTitle: '2. Install a plugin',
    installText: 'Copy the command from a plugin page. For example:',
    updateTitle: '3. Get updates',
    updateText: 'The first command refreshes the plugin list. The second updates an installed plugin.',
  },
  whatsNew: { empty: 'No updates yet' },
  notFound: {
    title: 'Page not found',
    text: 'The plugin may have been renamed or removed.',
    action: 'Search the catalog',
  },
};
