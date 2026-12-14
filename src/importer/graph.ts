import { type Channel, Channels } from "./channels.js";
import { fail } from "./diagnostics.js";
import {
  type RecordValue,
  child,
  entries,
  type ImportDocument,
  list,
  object,
  optionalText,
} from "./input.js";
import { Messages } from "./messages.js";
import type { MessageModel, SchemaAdapter } from "./schema-adapter.js";
import { checkKey, literal, type Names } from "./source.js";

interface OperationDraft {
  decorators: string[];
  name: string;
  models: MessageModel[];
}

export class Graph {
  private readonly channels: Channels;
  private readonly doc: ImportDocument;
  private readonly messages: Messages;
  private readonly names: Names;
  private readonly schema: SchemaAdapter;

  constructor(
    doc: ImportDocument,
    schema: SchemaAdapter,
    names: Names,
    serverPaths: ReadonlyMap<string, string>,
    defaultContentType?: string,
  ) {
    this.channels = new Channels(doc, serverPaths);
    this.messages = new Messages(doc, schema, defaultContentType);
    this.doc = doc;
    this.names = names;
    this.schema = schema;
  }

  operations(): string[] {
    const inputs = new Map(
      entries(this.doc.root.channels, "/channels").map(([key, value]) => [
        child("/channels", key),
        { key, value },
      ]),
    );
    const drafts = entries(this.doc.root.operations, "/operations").map(
      ([key, value]) => {
        const at = child("/operations", key);
        checkKey(key, at);
        const { value: operation, pointer } = this.doc.resolve(value, at);
        if (at !== pointer) {
          this.doc.warn(at, "Reusable operation is inlined.");
        }
        const channelRef = object(operation.channel, child(pointer, "channel"));
        const target = this.doc.lookup(
          channelRef.$ref,
          child(pointer, "channel"),
        );
        const input = inputs.get(target.pointer);
        if (!input) {
          fail(
            child(pointer, "channel"),
            "Operations must reference a root channel.",
          );
        }
        let channel = this.channels.at(target.pointer);
        if (!channel) {
          channel = this.channels.add(input.key, input.value, target.pointer);
        }
        return this.operation(key, operation, pointer, channel);
      },
    );
    for (const [pointer] of inputs) {
      const channel = this.channels.at(pointer);
      if (!channel) {
        this.doc.warn(pointer, "Channel has no operations and is not emitted.");
        continue;
      }
      for (const key of channel.messages.keys()) {
        if (!channel.used.has(key)) {
          this.doc.warn(
            child(channel.messagesPointer, key),
            "Message is not used by an imported operation.",
          );
        }
      }
    }
    this.schema.assignMessageModels();
    return drafts.map(({ decorators, name, models }) =>
      [
        ...decorators,
        `op ${name}(): ${models.map((model) => model.model).join(" | ")};`,
      ].join("\n"),
    );
  }

  warnUnusedMessages(input: unknown): void {
    this.messages.warnUnused(input);
  }

  private operation(
    key: string,
    value: RecordValue,
    at: string,
    channel: Channel,
  ): OperationDraft {
    this.doc.fields(value, at, [
      "action",
      "channel",
      "messages",
      "description",
      "summary",
    ]);
    const { action } = value;
    if (action !== "send" && action !== "receive") {
      fail(child(at, "action"), "Expected 'send' or 'receive'.");
    }
    const models = this.operationMessages(
      value.messages,
      child(at, "messages"),
      channel,
    );
    if (models.length === 0) {
      fail(
        child(at, "messages"),
        "Operations without messages are not supported.",
      );
    }
    const name = this.names.allocate(key, "Operation");
    const decorators = [
      action === "send" ? "@publish" : "@subscribe",
      channel.key === channel.address
        ? `@channel(${literal(channel.address)})`
        : `@channel(${literal(channel.address)}, ${literal(channel.key)})`,
    ];
    if (name !== key) {
      decorators.push(`@operationId(${literal(key)})`);
    }
    const description = optionalText(
      value.description,
      child(at, "description"),
    );
    const summary = optionalText(value.summary, child(at, "summary"));
    if (description || summary) {
      this.doc.warn(
        at,
        "Operation documentation may also appear on its channel.",
        "normalized-value",
      );
      if (description) {
        decorators.push(`@doc(${literal(description)})`);
      }
      if (summary) {
        decorators.push(`@summary(${literal(summary)})`);
      }
    }
    for (let index = channel.serverKeys.length - 1; index >= 0; index--) {
      const server = channel.serverKeys[index];
      if (server !== undefined) {
        decorators.push(`@useChannelServer(${literal(server)})`);
      }
    }
    return { decorators, name, models };
  }

  private operationMessages(
    input: unknown,
    at: string,
    channel: Channel,
  ): MessageModel[] {
    const parent = channel.messagesPointer;
    const selected =
      input === undefined
        ? [...channel.messages.keys()]
        : list(input, at).map((item, index) => {
            const path = child(at, String(index));
            const target = this.doc.lookup(object(item, path).$ref, path);
            const key = channel.messageKeysByPointer.get(target.pointer);
            if (key !== undefined) {
              return key;
            }
            return fail(
              path,
              "Operation message must reference a message entry on its channel.",
            );
          });
    const models = new Set<MessageModel>();
    for (const key of selected) {
      channel.used.add(key);
      models.add(
        this.messages.model(key, channel.messages.get(key), child(parent, key)),
      );
    }
    return [...models];
  }
}
