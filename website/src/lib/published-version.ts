/**
 * Reads the version that npm serves as `latest`.
 *
 * The website must not take that version from `package.json`: between a
 * staged release and its approval the repository is ahead of the registry,
 * and a badge that names a version npm does not have is false on the day it
 * ships. The build asks the registry instead. A registry that does not
 * answer yields `null`, and the site then shows no version at all.
 */

const registry = "https://registry.npmjs.org";

export async function publishedVersion(
  packageName: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5000,
): Promise<string | null> {
  try {
    const response = await fetchImpl(
      `${registry}/${encodeURIComponent(packageName)}/latest`,
      {
        headers: { accept: "application/vnd.npm.install-v1+json" },
        signal: AbortSignal.timeout(timeoutMs),
      },
    );
    if (!response.ok) {
      return null;
    }
    const manifest = (await response.json()) as { version?: unknown };
    const version = manifest.version;
    return typeof version === "string" && version.length > 0 ? version : null;
  } catch {
    return null;
  }
}
