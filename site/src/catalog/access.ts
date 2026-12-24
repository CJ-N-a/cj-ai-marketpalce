import { CatalogError, asString, isObject, type Json } from './files.ts';
import type { HookAccess, McpAccess } from './types.ts';

/** Removes the places in a URL that can carry credentials. */
export const redactUrl = (url: string): string =>
  url.replace(/^([a-z][a-z0-9+.-]*:\/\/)[^/?#]*@/i, '$1').replace(/[?#].*$/s, '');

/** `config` maps an event to matcher groups, each with a list of hooks. */
export function readHooks(file: string, config: unknown): HookAccess[] {
  if (!isObject(config)) throw new CatalogError(file, 'hooks must be an object');
  return Object.entries(config).flatMap(([event, groups]) => {
    if (!Array.isArray(groups)) throw new CatalogError(file, `hooks for ${event} must be a list`);
    return groups.flatMap((group: unknown) => {
      if (!isObject(group) || !Array.isArray(group.hooks)) {
        throw new CatalogError(file, `each ${event} entry needs a "hooks" list`);
      }
      return group.hooks.map((hook: unknown): HookAccess => {
        if (!isObject(hook)) throw new CatalogError(file, `invalid hook in ${event}`);
        const url = asString(hook.url);
        return {
          event,
          matcher: asString((group as Json).matcher),
          kind: asString(hook.type) ?? 'command',
          action: asString(hook.command) ?? (url && redactUrl(url)) ?? asString(hook.prompt) ?? '',
          sourcePath: file,
        };
      });
    });
  });
}

export function readMcpServers(file: string, config: unknown): McpAccess[] {
  if (!isObject(config)) throw new CatalogError(file, 'mcpServers must be an object');
  return Object.entries(config).map(([name, server]) => {
    if (!isObject(server)) throw new CatalogError(file, `MCP server ${name} must be an object`);
    const url = asString(server.url);
    const command = [server.command, ...(Array.isArray(server.args) ? server.args : [])];
    return {
      name,
      transport: asString(server.type) ?? (url ? 'http' : 'stdio'),
      target: url ? redactUrl(url) : command.filter((part) => part !== undefined).join(' '),
      env: isObject(server.env) ? Object.keys(server.env) : [],
      headers: isObject(server.headers) ? Object.keys(server.headers) : [],
      sourcePath: file,
    };
  });
}
