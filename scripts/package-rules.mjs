import { gzipSync } from 'node:zlib';

/** NFR-001: compressed code limit, in bytes. */
export const SIZE_LIMIT = 15_000;

/** @param {Record<string, Buffer | string>} files script name -> content */
export function findOversized(files, limit = SIZE_LIMIT) {
  return Object.entries(files)
    .map(([name, content]) => ({ name, size: gzipSync(content).length }))
    .filter(({ size }) => size > limit);
}

/** @param {Record<string, unknown>} manifest parsed package.json */
export function findRuntimeDependencies(manifest) {
  return ['dependencies', 'peerDependencies', 'optionalDependencies'].flatMap((field) =>
    Object.keys(manifest[field] ?? {}),
  );
}
