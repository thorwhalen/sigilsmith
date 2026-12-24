/**
 * The diagnostics for a generator that cannot be loaded and an item that cannot be drawn,
 * shared by the commands that carry on without them (`build`, `check`, `preview`).
 */
import { BUILTIN_BY_REF } from './builtins.js';
import { diag, type Diagnostic, type Severity } from './diagnostics.js';

/** A generator whose module failed to import, usually because its optional peer is not installed. */
export function unloadable(ref: string, error: unknown, severity: Severity): Diagnostic {
  const peer = BUILTIN_BY_REF[ref]?.manifest.peer;
  const install = peer && `${peer.name}@${peer.version}`;
  return diag('SGS0304', severity, `cannot load \`${ref}\`: ${(error as Error).message.split('\n')[0]}`, {
    fix: { summary: install ? `install ${install}` : 'reinstall sigilsmith', applicability: 'machine-applicable', ...(install ? { commands: [`npm i -E ${install}`] } : {}) },
  });
}

/** An item the kernel refused; its error starts with a code when it has one. */
export function undrawable(error: unknown, where: Record<string, unknown>): Diagnostic {
  const msg = (error as Error).message;
  return diag(/^SGS\d{4}/.exec(msg)?.[0] ?? 'SGS0203', 'warning', msg, { where });
}
