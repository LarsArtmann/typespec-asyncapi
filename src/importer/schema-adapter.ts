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
  isModelSchema,
  isSupportedType,
  projectSchema,
} from "./schema-projection.js";
import { literal, type Names } from "./source.js";

export interface MessageModel {
  model: string;
}

export interface MessageUse {
  readonly alias: string;
  readonly decorators: string[];
  readonly model: MessageModel;
}

interface SchemaEntry extends SchemaAnnotations {
  isModel: boolean;
  key: string;
  name: string;
  schema: OpenAPISchema3_1;
  messages: MessageUse[];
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
    message?: MessageUse,
  ): string {
    if (
      message &&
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
        isModel: isModelSchema(value),
        key,
        name: this.names.allocate(key, "Schema"),
        schema: {},
        annotations: new Map(),
        messages: [],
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
    if (message) {
      if (entry.messages.length > 0 && entry.schema.type !== "object") {
        fail(
          at,
          "A payload shared by several messages must be an object schema.",
        );
      }
      entry.messages.push(message);
      message.model.model = entry.name;
    }
    return entry.name;
  }

  carriesMessage(input: unknown, at: string): boolean {
    if (!isRecord(input) || !Object.hasOwn(input, "$ref")) {
      return true;
    }
    return isModelSchema(this.doc.resolve(input, at).value);
  }

  assignMessageModels(): void {
    for (const entry of this.schemas.values()) {
      const own = entry.isModel ? this.ownMessage(entry) : undefined;
      if (own) {
        entry.messageDecorators = this.messageDecorators(own, entry.name);
      }
      for (const message of entry.messages) {
        if (entry.isModel && message !== own) {
          message.model.model = this.deriveModel(message, entry);
        }
      }
    }
  }

  private deriveModel(message: MessageUse, entry: SchemaEntry): string {
    const name = this.names.allocate(message.alias, "Schema");
    (entry.derived ??= []).push(
      [
        ...this.messageDecorators(message, name),
        `model ${name} extends ${entry.name} {}`,
      ].join("\n"),
    );
    return name;
  }

  private ownMessage(entry: SchemaEntry): MessageUse | undefined {
    const [only] = entry.messages;
    if (entry.messages.length === 1) {
      return only;
    }
    return entry.messages.find(
      (message) => message.alias === entry.key || message.alias === entry.name,
    );
  }

  private messageDecorators(message: MessageUse, model: string): string[] {
    return model === message.alias
      ? message.decorators
      : [`@messageId(${literal(message.alias)})`, ...message.decorators];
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
