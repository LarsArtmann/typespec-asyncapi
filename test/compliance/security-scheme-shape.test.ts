/**
 * `@security` requires a nested `scheme` object and `@operationSecurity`
 * must reference a scheme defined by `@security`.
 * Wrong shapes must produce diagnostics instead of dangling `$ref`s
 * (issue #310).
 */

import {
  compileAsyncAPI,
  compileAsyncAPIWithoutErrors,
} from "../utils/test-helpers.js";

function codesOf(diagnostics: readonly { code?: string }[]): string[] {
  return diagnostics.map((d) => d.code ?? "<no code>");
}

describe("@security scheme shape", () => {
  it("emits the scheme and the requirement for a valid @security", async () => {
    const doc = await compileAsyncAPIWithoutErrors(`
      @security(#{ name: "jwt", scheme: #{ type: "http", scheme: "bearer" } })
      namespace Pricing;

      model Order { id: string; }

      @channel("orders")
      @publish
      @operationSecurity(#{ name: "jwt" })
      op send(): Order;
    `);

    expect(doc.asyncApiDoc.components.securitySchemes.jwt).toStrictEqual({
      type: "http",
      scheme: "bearer",
    });
    expect(doc.asyncApiDoc.operations.send.security).toStrictEqual([
      { $ref: "#/components/securitySchemes/jwt" },
    ]);
  });

  it("reports missing-security-scheme when @security has no scheme", async () => {
    const { diagnostics } = await compileAsyncAPI(`
      @security(#{ name: "jwt" })
      namespace Pricing;

      model Order { id: string; }

      @channel("orders")
      @publish
      @operationSecurity(#{ name: "jwt" })
      op send(): Order;
    `);

    const codes = codesOf(diagnostics).join(", ");
    const missing = diagnostics.find((d) =>
      d.code?.endsWith("missing-security-scheme"),
    );
    expect(missing, `got codes: ${codes}`).toBeDefined();
    expect(String(missing?.severity)).toBe("error");
    expect(`${missing?.message} ${missing?.code}`).toContain("scheme");
  });

  it("reports missing-security-scheme when the scheme fields are written inline", async () => {
    const { diagnostics } = await compileAsyncAPI(`
      @security(#{ name: "jwt", type: "http", scheme: "bearer" })
      namespace Pricing;

      model Order { id: string; }

      @channel("orders")
      @publish
      @operationSecurity(#{ name: "jwt" })
      op send(): Order;
    `);

    const codes = codesOf(diagnostics).join(", ");
    expect(
      diagnostics.some((d) => d.code?.endsWith("missing-security-scheme")),
      `got codes: ${codes}`,
    ).toBe(true);
    expect(
      diagnostics.some((d) => d.code?.endsWith("invalid-security-scheme-type")),
      `got codes: ${codes}`,
    ).toBeFalsy();
  });

  it("reports unknown-security-scheme when @operationSecurity names an undefined scheme", async () => {
    const { diagnostics } = await compileAsyncAPI(`
      namespace Pricing;

      model Order { id: string; }

      @channel("orders")
      @publish
      @operationSecurity(#{ name: "ghost" })
      op send(): Order;
    `);

    const codes = codesOf(diagnostics).join(", ");
    const unknown = diagnostics.find((d) =>
      d.code?.endsWith("unknown-security-scheme"),
    );
    expect(unknown, `got codes: ${codes}`).toBeDefined();
    expect(String(unknown?.severity)).toBe("error");
    expect(`${unknown?.message} ${unknown?.code}`).toContain("ghost");
  });
});
