import { gzipSync } from 'node:zlib';

/** NFR-001: compressed code limit, in bytes. */
export const SIZE_LIMIT = 15_000;

/** NFR-002: compressed pictures of one occasion, in bytes. */
export const ART_LIMIT = 100_000;

/**
 * Adds up what a page can download: all code together, and the pictures of each occasion.
 * Pictures are named art/<occasion>-<part>.js by the build.
 * @param {Record<string, Buffer | string>} files script name -> content
 */
export function groupSizes(files) {
  /** @type {Map<string, { name: string, size: number, limit: number }>} */
  const groups = new Map();
  for (const [file, content] of Object.entries(files)) {
    const art = /^art\/(.+)-\w+\.js$/.exec(file);
    const name = art ? `pictures of ${art[1]}` : 'code';
    const group = groups.get(name) ?? { name, size: 0, limit: art ? ART_LIMIT : SIZE_LIMIT };
    group.size += gzipSync(content).length;
    groups.set(name, group);
  }
  return [...groups.values()];
}

/** @param {Record<string, unknown>} manifest parsed package.json */
export function findRuntimeDependencies(manifest) {
  return ['dependencies', 'peerDependencies', 'optionalDependencies'].flatMap((field) =>
    Object.keys(manifest[field] ?? {}),
  );
}

/** Reasons why a tag must not be released. */
export function findReleaseProblems(manifest, tag) {
  const problems = [];
  if (manifest.private) problems.push('The package is still private');
  if (!manifest.license || manifest.license === 'UNLICENSED') problems.push('The package has no licence');
  // npm compares it with the repository that runs the release.
  if (!manifest.repository?.url) problems.push('The package does not name its repository');
  if (tag !== `v${manifest.version}`) problems.push(`Tag ${tag} does not match version ${manifest.version}`);
  return problems;
}
