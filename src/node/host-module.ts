/**
 * Import code that belongs to the host project (a custom key function, a module transport,
 * an extension generator) the way its bundler would see it.
 *
 * With esbuild installed (any Vite or tsup project has it), the module is bundled into a
 * fresh directory under the project's `node_modules/.cache/sigilsmith/` first: TypeScript,
 * TSX, extensionless imports and tsconfig path aliases work, the host's packages resolve
 * from its own node_modules, and a long-lived process (the MCP server) sees every edit,
 * since each load is a new file. Without esbuild, Node imports the file itself (plain JS, or
 * erasable TypeScript with Node's type stripping, 22.18+); JS is cache-busted by its mtime.
 */
import { PKG_NAME } from '../meta.js';
import { mkdirSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

type Esbuild = typeof import('esbuild');

/** The host's esbuild (or none), resolved from `fromDir`. */
export async function hostEsbuild(fromDir: string): Promise<Esbuild | undefined> {
  try {
    return (await import(pathToFileURL(createRequire(`${fromDir}/`).resolve('esbuild')).href)) as Esbuild;
  } catch {
    return undefined;
  }
}

/** A fresh scratch directory inside the host project (so bare imports resolve against its node_modules). */
export function hostScratch(hostDir: string): string {
  const cache = join(hostDir, 'node_modules', '.cache', 'sigilsmith');
  mkdirSync(cache, { recursive: true });
  return mkdtempSync(join(cache, 'mod-'));
}

/** Import a file of the host project (see the module doc). */
export async function importHostModule(file: string, hostDir: string): Promise<unknown> {
  const esbuild = await hostEsbuild(dirname(file));
  if (!esbuild) {
    // JS is cache-busted by mtime, so a long-lived process sees edits; a TS file is imported
    // plain (a query on it confuses some loaders' type stripping): install esbuild for that.
    const url = pathToFileURL(file).href;
    return import(/\.[cm]?tsx?$/.test(file) ? url : `${url}?sigilsmith-mtime=${statSync(file).mtimeMs}`);
  }
  const out = join(hostScratch(hostDir), 'mod.mjs');
  await esbuild.build({ entryPoints: [file], bundle: true, format: 'esm', platform: 'node', outfile: out, packages: 'external', logLevel: 'silent' });
  return import(pathToFileURL(out).href);
}

/**
 * Import a package the host depends on, resolved from the host with ESM conditions (a
 * stub module inside the project imports it), not from sigilsmith's own location.
 */
export async function importHostPackage(spec: string, hostDir: string): Promise<unknown> {
  const stub = join(hostScratch(hostDir), 'stub.mjs');
  writeFileSync(stub, `export * from ${JSON.stringify(spec)};\nimport * as m from ${JSON.stringify(spec)};\nexport default m.default;\n`);
  return import(pathToFileURL(stub).href);
}

/** A host module to size: a file of the project, or a package it depends on. */
export type HostEntry = { file?: string; spec?: string };

/**
 * The gzip size of host modules as the browser would ship them together (bundled for the
 * browser, minified, the host's packages included and code they share counted once), or null
 * without esbuild. React and sigilsmith's kernel entry (the bare package name) are left out:
 * the kernel is counted once, by the caller. A `sigilsmith/*` subpath is not the kernel, so
 * what it brings is counted here.
 */
export async function measureHostModules(entries: readonly HostEntry[], hostDir: string): Promise<number | null> {
  const first = entries[0];
  if (!first) return 0;
  const esbuild = await hostEsbuild(first.file ? dirname(first.file) : hostDir);
  if (!esbuild) return null;
  const { gzipSync } = await import('node:zlib');
  const contents = entries.map((e, i) => `export { default as m${i} } from ${JSON.stringify(e.file ?? e.spec)};`).join('\n');
  const size = async (source: string, plugins: import('esbuild').Plugin[] = []) => {
    const r = await esbuild.build({ stdin: { contents: source, resolveDir: hostDir, loader: 'js' }, bundle: true, minify: true, format: 'esm', platform: 'browser', write: false, logLevel: 'silent', external: ['react', 'react/*', 'react-dom'], plugins });
    return gzipSync(r.outputFiles[0]!.contents, { level: 9 }).length;
  };
  // `external: ['name']` would also take `name/*`, so the kernel entry is matched exactly
  let subpath = false;
  const kernelOnly: import('esbuild').Plugin = {
    name: 'external-kernel',
    setup: (build) => {
      build.onResolve({ filter: new RegExp(`^${PKG_NAME}$`) }, (args) => ({ path: args.path, external: true }));
      build.onResolve({ filter: new RegExp(`^${PKG_NAME}/`) }, () => void (subpath = true));
    },
  };
  const alone = await size(contents, [kernelOnly]);
  if (!subpath) return alone;
  // A subpath shares chunks with the kernel, which the app already has: count what comes on
  // top of it (as scripts/measure-sizes.mjs does). Without a resolvable kernel, keep `alone`.
  const kernel = `import { createSigil } from ${JSON.stringify(PKG_NAME)};\nexport const kernel = createSigil({ config: globalThis.c, generators: {} });`;
  try {
    return (await size(`${kernel}\n${contents}`)) - (await size(kernel));
  } catch {
    return alone;
  }
}

/** {@link measureHostModules} for one module. */
export function measureHostModule(entry: HostEntry, hostDir: string): Promise<number | null> {
  return measureHostModules([entry], hostDir);
}
