import { fail } from "./diagnostics.js";
import {
  entries,
  type ImportDocument,
  child,
  optionalText,
  text,
  type RecordValue,
} from "./input.js";
import type { MessageModel, SchemaAdapter } from "./schema-adapter.js";
import { checkKey, literal, tspValue } from "./source.js";

export class Messages {
  private readonly messageKeys = new Set<string>();
  private readonly messages = new Map<
    string,
    { key: string; model: MessageModel }
  >();
  private readonly doc: ImportDocument;
  private readonly schema: SchemaAdapter;
  private readonly defaultContentType: string | undefined;

  constructor(
    doc: ImportDocument,
    schema: SchemaAdapter,
    defaultContentType?: string,
  ) {
    this.doc = doc;
    this.schema = schema;
    this.defaultContentType = defaultContentType;
  }

  model(alias: string, input: unknown, at: string): MessageModel {
    const { value, pointer } = this.doc.resolve(input, at);
    const existing = this.messages.get(pointer);
    if (existing) {
      if (existing.key !== alias) {
        this.doc.warn(
          at,
          `Message alias becomes '${existing.key}'.`,
          "normalized-value",
        );
      }
      return existing.model;
    }
    checkKey(alias, at);
    if (this.messageKeys.has(alias)) {
      fail(
        at,
        "Distinct messages with the same emitted key are not supported.",
      );
    }
    this.messageKeys.add(alias);
    if (pointer !== at && pointer !== child("/components/messages", alias)) {
      this.doc.warn(
        at,
        "Message is promoted using its channel-local key.",
        "normalized-value",
      );
    }
    const carries = this.schema.carriesMessage(
      value.payload,
      child(pointer, "payload"),
    );
    if (!carries) {
      this.doc.fields(value, pointer, ["payload"]);
    }
    const model: MessageModel = { model: "" };
    this.schema.add(value.payload, child(pointer, "payload"), alias, {
      alias,
      decorators: carries ? this.decorators(value, pointer) : [],
      model,
    });
    this.messages.set(pointer, { key: alias, model });
    return model;
  }

  warnUnused(input: unknown): void {
    const at = "/components/messages";
    for (const [key, value] of entries(input, at)) {
      const path = child(at, key);
      const { pointer } = this.doc.resolve(value, path);
      if (!this.messages.has(pointer)) {
        this.doc.warn(
          path,
          "Reusable message is not used by an imported operation.",
        );
      }
    }
  }

  private decorators(value: RecordValue, at: string): string[] {
    this.doc.fields(value, at, [
      "payload",
      "title",
      "name",
      "summary",
      "contentType",
      "examples",
      "correlationId",
    ]);
    const title = optionalText(value.title, child(at, "title"));
    const name = optionalText(value.name, child(at, "name"));
    if (title && name && name !== title) {
      this.doc.warn(
        child(at, "name"),
        "The emitter uses the title for both display fields.",
      );
    }
    const contentType =
      value.contentType === undefined
        ? this.defaultContentType
        : text(value.contentType, child(at, "contentType"));
    const summary = optionalText(value.summary, child(at, "summary"));
    const config: RecordValue = {};
    for (const [key, item] of Object.entries({
      title: title ?? name,
      description: summary,
      contentType,
      examples: value.examples,
    })) {
      if (item !== undefined) {
        config[key] = item;
      }
    }
    const keys = Object.keys(config);
    const decorators =
      keys.length === 0
        ? []
        : [
            `@message(${tspValue(
              Object.fromEntries(keys.map((key) => [key, config[key]])),
              at,
            )})`,
          ];
    if (value.correlationId !== undefined) {
      const path = child(at, "correlationId");
      const { value: correlation, pointer } = this.doc.resolve(
        value.correlationId,
        path,
      );
      this.doc.fields(correlation, pointer, ["location"]);
      if (pointer !== path) {
        this.doc.warn(path, "Reusable correlation ID is inlined.");
      }
      const location = text(correlation.location, child(pointer, "location"));
      if (!/^\$message\.(?:header|payload)(?:$|#(?:\/|$))/u.test(location)) {
        fail(
          child(pointer, "location"),
          "Expected a message runtime expression.",
        );
      }
      decorators.push(`@correlationId(${literal(location)})`);
    }
    return decorators;
  }
}
