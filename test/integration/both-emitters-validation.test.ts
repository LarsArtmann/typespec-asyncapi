import Ajv from "ajv";
import type { Diagnostic } from "@typespec/compiler";
import { createTester, findTestPackageRoot } from "@typespec/compiler/testing";
import { parse as parseYAML } from "yaml";
import type { ParsedAsyncAPIDocument } from "../../src/domain/models/asyncapi-document.js";
import { danglingRefs } from "../utils/ref-integrity.js";
import { validateAsyncAPIDocument } from "../utils/schema-validator.js";

interface OpenApiOperation {
  readonly operationId?: string;
}

interface OpenApiDocument {
  readonly openapi?: string;
  readonly info?: { readonly title?: string };
  readonly paths?: Record<
    string,
    Record<string, OpenApiOperation | undefined> | undefined
  >;
}

interface EmittedDocuments {
  readonly diagnostics: readonly Diagnostic[];
  readonly outputs: string[];
  readonly asyncApi: ParsedAsyncAPIDocument;
  readonly openApi: OpenApiDocument;
}

const openApiDocumentSchema: Record<string, unknown> = {
  $schema: "http://json-schema.org/draft-07/schema#",
  type: "object",
  required: ["openapi", "info", "paths"],
  properties: {
    openapi: { type: "string", pattern: String.raw`^3\.\d+\.\d+$` },
    info: {
      type: "object",
      required: ["title", "version"],
      properties: {
        title: { type: "string", minLength: 1 },
        version: { type: "string", minLength: 1 },
      },
    },
    paths: {
      type: "object",
      additionalProperties: { $ref: "#/definitions/pathItem" },
    },
  },
  definitions: {
    pathItem: {
      type: "object",
      properties: {
        get: { $ref: "#/definitions/operation" },
        post: { $ref: "#/definitions/operation" },
        put: { $ref: "#/definitions/operation" },
        patch: { $ref: "#/definitions/operation" },
        delete: { $ref: "#/definitions/operation" },
      },
    },
    operation: {
      type: "object",
      required: ["responses"],
      properties: {
        operationId: { type: "string", minLength: 1 },
        responses: {
          type: "object",
          minProperties: 1,
          additionalProperties: {
            type: "object",
            required: ["description"],
            properties: {
              description: { type: "string", minLength: 1 },
            },
          },
        },
      },
    },
  },
};

const validateOpenApi = new Ajv({ allErrors: true, strict: false }).compile(
  openApiDocumentSchema,
);

function mixedSpec(suppressRestExclusion: boolean): string {
  const suppression = suppressRestExclusion
    ? `#suppress "@lars-artmann/typespec-asyncapi/bare-op-assumed-rest" "REST operations"\n    `
    : "";
  return `
    import "@typespec/http";
    import "@lars-artmann/typespec-asyncapi";

    using TypeSpec.Http;
    using TypeSpec.AsyncAPI;

    @service(#{ title: "Shop" })
    @route("/api")
    ${suppression}namespace Shop.Rest {
      model Order {
        id: string;
        item: string;
      }

      @route("/orders")
      @get
      op listOrders(): Order[];

      @route("/orders")
      @post
      op placeOrder(@body body: Order): Order;
    }

    @TypeSpec.AsyncAPI.server("Prod", #{
      url: "events.example.com",
      protocol: "wss",
    })
    namespace Shop.Events {
      model OrderPlaced {
        orderId: string;
      }

      @channel("orders.placed")
      @publish
      op orderPlaced(): OrderPlaced;
    }
  `;
}

async function compileWithBothEmitters(
  source: string,
): Promise<EmittedDocuments> {
  const packageRoot = await findTestPackageRoot(import.meta.url);
  const tester = createTester(packageRoot, {
    libraries: [
      "@lars-artmann/typespec-asyncapi",
      "@typespec/http",
      "@typespec/openapi3",
      "@typespec/json-schema",
      "@typespec/versioning",
    ],
    compilerOptions: {
      outputDir: "tsp-output",
      emit: ["@typespec/openapi3", "@lars-artmann/typespec-asyncapi"],
      options: {
        "@typespec/openapi3": { "openapi-versions": ["3.1.0"] },
        "@lars-artmann/typespec-asyncapi": {
          "output-file": "asyncapi",
          "file-type": "yaml",
        },
      },
    },
  });
  const [result, diagnostics] = await tester.compileAndDiagnose(source);
  const outputs = [...result.fs.fs]
    .filter(([path]) => path.includes("/tsp-output/"))
    .map(([path, content]) => ({
      path: path.slice(path.indexOf("tsp-output/")),
      content,
    }))
    .toSorted((first, second) => first.path.localeCompare(second.path));
  const asyncApiOutput = outputs.find(({ content }) =>
    content.startsWith("asyncapi:"),
  );
  const openApiOutput = outputs.find(({ content }) =>
    content.startsWith("openapi:"),
  );
  if (!asyncApiOutput || !openApiOutput) {
    throw new Error(
      `Expected one AsyncAPI and one OpenAPI document, got ${JSON.stringify(outputs.map((output) => output.path))}`,
    );
  }
  return {
    diagnostics,
    outputs: outputs.map((output) => output.path),
    asyncApi: parseYAML(asyncApiOutput.content) as ParsedAsyncAPIDocument,
    openApi: parseYAML(openApiOutput.content) as OpenApiDocument,
  };
}

describe("one program, two emitters: AsyncAPI and OpenAPI", () => {
  it("emits both documents from a single compile and both pass AJV", async () => {
    const emitted = await compileWithBothEmitters(mixedSpec(true));

    expect(emitted.diagnostics).toStrictEqual([]);
    expect(emitted.outputs).toStrictEqual([
      "tsp-output/@lars-artmann/typespec-asyncapi/asyncapi.yaml",
      "tsp-output/@typespec/openapi3/openapi.yaml",
    ]);
    expect(() => validateAsyncAPIDocument(emitted.asyncApi)).not.toThrow();
    expect(danglingRefs(emitted.asyncApi)).toStrictEqual([]);
    const openApiValid = validateOpenApi(emitted.openApi);
    expect(openApiValid, `${JSON.stringify(validateOpenApi.errors)}`).toBe(
      true,
    );
    expect(emitted.asyncApi.asyncapi).toBe("3.1.0");
    expect(emitted.openApi.openapi).toBe("3.1.0");
    expect(emitted.asyncApi.info.title).toBe("Shop");
    expect(emitted.openApi.info?.title).toBe("Shop");
  }, 60_000);

  it("gives every REST route to OpenAPI and every event to AsyncAPI", async () => {
    const emitted = await compileWithBothEmitters(mixedSpec(false));

    expect(
      emitted.diagnostics.filter((d) => d.severity === "error"),
    ).toStrictEqual([]);
    expect(
      emitted.diagnostics
        .filter((d) => d.code?.endsWith("bare-op-assumed-rest"))
        .map((d) => d.message),
    ).toStrictEqual([
      "Operation 'listOrders' was routed by @typespec/http as GET /api/orders and is therefore excluded from the AsyncAPI document. Rename it or add @publish/@subscribe if it is meant to be an event operation.",
      "Operation 'placeOrder' was routed by @typespec/http as POST /api/orders and is therefore excluded from the AsyncAPI document. Rename it or add @publish/@subscribe if it is meant to be an event operation.",
    ]);

    const paths = emitted.openApi.paths ?? {};
    expect(Object.keys(paths)).toStrictEqual(["/api/orders"]);
    expect(
      Object.entries(paths["/api/orders"] ?? {}).map(([verb, operation]) => [
        verb,
        operation?.operationId,
      ]),
    ).toStrictEqual([
      ["get", "listOrders"],
      ["post", "placeOrder"],
    ]);
    const channels = emitted.asyncApi.channels ?? {};
    expect(Object.keys(channels)).toStrictEqual(["orders.placed"]);
    expect(Object.keys(emitted.asyncApi.operations ?? {})).toStrictEqual([
      "orderPlaced",
    ]);
    expect(Object.keys(paths).filter((path) => path in channels)).toStrictEqual(
      [],
    );
  }, 60_000);
});
