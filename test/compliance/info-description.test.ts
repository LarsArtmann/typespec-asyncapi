import { compileAndValidateOrThrow } from "../utils/schema-validator.js";

describe("spec Compliance: info.description", () => {
  it("uses the service namespace @doc as info.description when the option is not set", async () => {
    const doc = await compileAndValidateOrThrow(`
      @service(#{ title: "Info" })
      @apiVersion("1")
      @doc("Service description from the namespace")
      namespace Info;
    `);

    expect(doc.info.description).toBe(
      "Service description from the namespace",
    );
  });

  it("prefers the description option over the service namespace @doc", async () => {
    const doc = await compileAndValidateOrThrow(
      `
      @service(#{ title: "Info" })
      @apiVersion("1")
      @doc("Service description from the namespace")
      namespace Info;
    `,
      { description: "Description from the option" },
    );

    expect(doc.info.description).toBe("Description from the option");
  });

  it("emits info without a description key when the service namespace has no @doc", async () => {
    const doc = await compileAndValidateOrThrow(`
      @service(#{ title: "Info" })
      @apiVersion("1")
      namespace Info;
    `);

    expect(Object.hasOwn(doc.info, "description")).toBeFalsy();
  });
});
