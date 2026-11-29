const SEMVER_PATTERN = /^(\d+)\.(\d+)\.(\d+)$/;

/**
 * Descompone una versión semver (`major.minor.patch`) en sus tres números.
 *
 * @param {string} version Versión en formato semver, por ejemplo `0.1.0`.
 * @returns {{major: number, minor: number, patch: number}}
 * @throws {Error} Cuando el valor no es semver.
 */
export function parseVersion(version) {
  const match = typeof version === 'string' ? SEMVER_PATTERN.exec(version.trim()) : null;

  if (!match) {
    throw new Error(`Versión no válida: "${version}". Se espera el formato semver major.minor.patch.`);
  }

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3])
  };
}

/**
 * Deriva el `versionCode` de Android a partir de una versión semver.
 *
 * `0.1.0` produce `100`, `1.0.0` produce `10000`.
 *
 * @param {string} version Versión en formato semver, por ejemplo `0.1.0`.
 * @returns {number} versionCode de Android.
 * @throws {Error} Cuando el valor no es semver.
 */
export function versionCodeFor(version) {
  const { major, minor, patch } = parseVersion(version);

  return major * 10000 + minor * 100 + patch;
}
