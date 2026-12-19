import { publishedVersion } from "../../website/src/lib/published-version.js";

interface Call {
  url: string;
  accept: string | undefined;
}

function fetchAnswering(status: number, body: string, broken = false) {
  const calls: Call[] = [];
  const fetchImpl = (async (input: string | URL, init?: RequestInit) => {
    calls.push({
      url: String(input),
      accept: new Headers(init?.headers).get("accept") ?? undefined,
    });
    if (broken) {
      throw new TypeError("fetch failed");
    }
    return new Response(body, { status });
  }) as typeof fetch;
  return { calls, fetchImpl };
}

describe("publishedVersion", () => {
  it("reads the version npm serves as latest, with the scoped name encoded", async () => {
    const { calls, fetchImpl } = fetchAnswering(
      200,
      JSON.stringify({
        name: "@lars-artmann/typespec-asyncapi",
        version: "1.4.1",
      }),
    );

    await expect(
      publishedVersion("@lars-artmann/typespec-asyncapi", fetchImpl),
    ).resolves.toBe("1.4.1");
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe(
      "https://registry.npmjs.org/%40lars-artmann%2Ftypespec-asyncapi/latest",
    );
    expect(calls[0]?.accept).toBe("application/vnd.npm.install-v1+json");
  });

  it("answers null when the registry refuses the package", async () => {
    const { fetchImpl } = fetchAnswering(404, '{"error":"not found"}');

    await expect(
      publishedVersion("no-such-package", fetchImpl),
    ).resolves.toBeNull();
  });

  it("answers null when the manifest carries no usable version", async () => {
    for (const manifest of [
      '{"name":"pkg"}',
      '{"version":""}',
      '{"version":7}',
    ]) {
      await expect(
        publishedVersion("pkg", fetchAnswering(200, manifest).fetchImpl),
      ).resolves.toBeNull();
    }
  });

  it("answers null when the answer is not JSON", async () => {
    const { fetchImpl } = fetchAnswering(200, "<html>proxy</html>");

    await expect(publishedVersion("pkg", fetchImpl)).resolves.toBeNull();
  });

  it("answers null when the registry cannot be reached", async () => {
    const { fetchImpl } = fetchAnswering(200, "{}", true);

    await expect(publishedVersion("pkg", fetchImpl)).resolves.toBeNull();
  });
});
