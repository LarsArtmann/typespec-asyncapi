import type {
  convertOpenAPI3Document as schemaConverter,
  OpenAPISchema3_1,
} from "@typespec/openapi3";
import { errorCodeOf, fail } from "./diagnostics.js";
import {
  extractSchemaDeclarations,
  type SchemaAnnotations,
} from "./schema-source.js";
import { child, isRecord, type ImportDocument } from "./input.js";
import {
  declaredType,
  hasObjectKeywords,
  isSupportedType,
  projectSchema,
} from "./schema-projection.js";
import type { Names } from "./source.js";

interface SchemaEntry extends SchemaAnnotations {
  name: string;
  schema: OpenAPISchema3_1;
}

async function loadSchemaConverter(): Promise<typeof schemaConverter> {
  try {
    import.meta.resolve("@typespec/openapi3");
  } catch (error) {
    if (errorCodeOf(error) === "ERR_MODULE_NOT_FOUND") {
      throw new Error(
        "Schema import requires @typespec/openapi3. Install it with `pnpm add -D @typespec/openapi3@^1.18.0` and retry.",
        { cause: error },
      );
    }
    throw error;
  }
  const { convertOpenAPI3Document } = await import("@typespec/openapi3");
  return convertOpenAPI3Document;
}

/** Reuse the public document converter for TypeSpec type syntax, not OpenAPI metadata. */
export class SchemaAdapter {
  private readonly schemas = new Map<string, SchemaEntry>();
  private readonly doc: ImportDocument;
  private readonly names: Names;

  constructor(doc: ImportDocument, names: Names) {
    this.doc = doc;
    this.names = names;
  }

  addComponent(key: string, input: unknown): void {
    const at = child("/components/schemas", key);
    const name = this.add(input, at, key);
    if (name !== key) {
      this.doc.warn(
        at,
        `Schema component is emitted as '${name}'.`,
        "normalized-value",
      );
    }
  }

  add(
    input: unknown,
    at: string,
    preferred: string,
    messageDecorators?: string[],
  ): string {
    if (
      messageDecorators &&
      !(
        isRecord(input) &&
        (Object.hasOwn(input, "$ref") ||
          (input.type === undefined && hasObjectKeywords(input)) ||
          declaredType(input.type) === "object")
      )
    ) {
      fail(
        at,
        input === undefined || input === null
          ? "Messages without a payload are not supported."
          : "Messages must have a named or inline JSON object payload.",
      );
    }
    const { value, pointer } = this.doc.resolve(input, at);

    let entry = this.schemas.get(pointer);
    if (!entry) {
      const key =
        pointer === at
          ? preferred
          : (pointer
              .split("/")
              .at(-1)
              ?.replaceAll("~1", "/")
              .replaceAll("~0", "~") ?? preferred);
      entry = {
        name: this.names.allocate(key, "Schema"),
        schema: {},
        annotations: new Map(),
      };
      this.schemas.set(pointer, entry);
      if (!isSupportedType(value.type) && !hasObjectKeywords(value)) {
        fail(
          pointer,
          "A named schema requires a supported, explicit non-null type.",
        );
      }
      const schema = projectSchema(
        value,
        pointer,
        {
          doc: this.doc,
          add: (reference, refPointer) =>
            this.add(reference, refPointer, "Schema"),
        },
        { entry, member: "" },
      );
      if ("$ref" in schema) {
        fail(pointer, "Expected a concrete named schema.");
      }
      entry.schema = schema;
    }
    if (messageDecorators) {
      if (entry.messageDecorators) {
        fail(
          at,
          "Multiple messages sharing one payload model are not supported.",
        );
      }
      entry.messageDecorators = messageDecorators;
    }
    return entry.name;
  }

  async render(): Promise<string[]> {
    if (this.schemas.size === 0) {
      return [];
    }
    const convertOpenAPI3Document = await loadSchemaConverter();
    const byName = new Map(
      [...this.schemas.values()].map((entry) => [entry.name, entry]),
    );
    const content = await convertOpenAPI3Document(
      {
        openapi: "3.1.0",
        info: { title: "SchemaAdapter", version: "1" },
        paths: {},
        components: {
          schemas: Object.fromEntries(
            [...byName].map(([name, entry]) => [name, entry.schema]),
          ),
        },
      },
      { disableExternalRefs: true },
    );

    return extractSchemaDeclarations(content, byName);
  }
}
