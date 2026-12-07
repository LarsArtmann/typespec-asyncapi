/**
 * The schema source seam: named declarations and the inline schema resolver
 * come from one asset-emitter run.
 */

import type {
  EmitContext,
  Namespace,
  Operation,
  Program,
  Type,
} from "@typespec/compiler";
import type { AsyncAPIEmitterOptions } from "../../src/infrastructure/configuration/asyncAPIEmitterOptions.js";
import {
  createSchemaSource,
  generateSchemas,
} from "../../src/schema-generator.js";
import { compileAsyncAPI } from "../utils/test-helpers.js";

const source = `
  namespace Demo;

  model Item {
    id: string;
  }

  op send(): Item[];
`;

function emitContextOf(program: Program): EmitContext<AsyncAPIEmitterOptions> {
  return {
    program,
    options: {},
    emitterOutputDir: "out",
  } as unknown as EmitContext<AsyncAPIEmitterOptions>;
}

function memberOf(
  program: Program,
  kind: "models" | "operations",
  name: string,
): Type {
  const demo = program
    .getGlobalNamespaceType()
    .namespaces.get("Demo") as Namespace;
  return (demo[kind] as Map<string, Type>).get(name) as Type;
}

describe("schema source", () => {
  it("declares named models and resolves an inline schema through the same run", async () => {
    const { program, diagnostics } = await compileAsyncAPI(source);
    expect(diagnostics).toStrictEqual([]);

    const schemaSource = createSchemaSource(emitContextOf(program));
    const send = memberOf(program, "operations", "send") as Operation;

    expect(Object.keys(schemaSource.declarations)).toStrictEqual(["Item"]);
    expect(schemaSource.inlineSchemaOf(send.returnType)).toStrictEqual({
      items: { $ref: "#/components/schemas/Item" },
      type: "array",
    });
  });

  it("returns an unconstrained schema for a declared type", async () => {
    const { program } = await compileAsyncAPI(source);
    const schemaSource = createSchemaSource(emitContextOf(program));

    expect(
      schemaSource.inlineSchemaOf(memberOf(program, "models", "Item")),
    ).toStrictEqual({});
  });

  it("reports duplicate-schema-name when an instantiation collides with a model", async () => {
    const { program, diagnostics } = await compileAsyncAPI(`
      namespace Demo;

      model Item {
        id: string;
      }

      model Page<T> {
        items: T[];
      }

      model PageItem {
        extra: int32;
      }

      op send(): Page<Item>;
    `);
    const schemaSource = createSchemaSource(emitContextOf(program));
    const codes = diagnostics.map((diagnostic) => diagnostic.code);

    expect(
      codes.filter((code) => code?.endsWith("duplicate-schema-name")),
    ).toHaveLength(2);
    expect(Object.keys(schemaSource.declarations).toSorted()).toStrictEqual([
      "Item",
      "PageItem",
    ]);
  });

  it("resolves a template instantiation nested in an inline type to its ref", async () => {
    const { program } = await compileAsyncAPI(`
      namespace Demo;

      model Item {
        id: string;
      }

      model Page<T> {
        items: T[];
      }

      op send(): Page<Item>[];
    `);
    const schemaSource = createSchemaSource(emitContextOf(program));
    const send = memberOf(program, "operations", "send") as Operation;

    expect(Object.keys(schemaSource.declarations).toSorted()).toStrictEqual([
      "Item",
      "PageItem",
    ]);
    expect(schemaSource.inlineSchemaOf(send.returnType)).toStrictEqual({
      items: { $ref: "#/components/schemas/PageItem" },
      type: "array",
    });
  });

  it("generateSchemas returns the declarations of a fresh run", async () => {
    const { program } = await compileAsyncAPI(source);
    const context = emitContextOf(program);
    const schemaSource = createSchemaSource(context);

    expect(generateSchemas(context)).toStrictEqual(schemaSource.declarations);
  });
});
