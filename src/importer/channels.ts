import { fail } from "./diagnostics.js";
import {
  type ImportDocument,
  child,
  entries,
  list,
  object,
  text,
} from "./input.js";
import { checkKey } from "./source.js";

export interface Channel {
  messagesPointer: string;
  address: string;
  messages: Map<string, unknown>;
  messageKeysByPointer: ReadonlyMap<string, string>;
  serverKeys: string[];
  used: Set<string>;
}

export class Channels {
  private readonly channels = new Map<string, Channel>();
  private readonly doc: ImportDocument;
  private readonly serverPaths: ReadonlyMap<string, string>;

  constructor(doc: ImportDocument, serverPaths: ReadonlyMap<string, string>) {
    this.doc = doc;
    this.serverPaths = serverPaths;
  }

  at(pointer: string): Channel | undefined {
    return this.channels.get(pointer);
  }

  add(key: string, input: unknown, pointer: string): Channel {
    const channel = this.read(key, input, pointer);
    this.channels.set(pointer, channel);
    return channel;
  }

  private read(key: string, input: unknown, at: string): Channel {
    const { value, pointer } = this.doc.resolve(input, at);
    const address = text(value.address, child(pointer, "address"));
    checkKey(address, child(pointer, "address"));
    if (
      [...this.channels.values()].some((channel) => channel.address === address)
    ) {
      fail(
        child(pointer, "address"),
        "Distinct channels with the same address are not supported.",
      );
    }
    this.doc.fields(value, pointer, ["address", "messages", "servers"]);
    if (pointer !== at) {
      this.doc.warn(at, "Reusable channel is inlined.");
    }
    if (key !== address) {
      this.doc.warn(at, "Channel key becomes its address.", "normalized-value");
    }
    const serverKeys =
      value.servers === undefined
        ? []
        : list(value.servers, child(pointer, "servers")).map((item, index) => {
            const path = child(child(pointer, "servers"), String(index));
            const target = this.doc.lookup(object(item, path).$ref, path);
            const serverKey = this.serverPaths.get(target.pointer);
            if (!serverKey) {
              return fail(path, "Channel servers must reference root servers.");
            }
            if (/[~/]/u.test(serverKey)) {
              return fail(
                path,
                "The emitter cannot reference this server key.",
              );
            }
            return serverKey;
          });
    const messagesPointer = child(pointer, "messages");
    const messages = new Map(entries(value.messages, messagesPointer));
    return {
      messagesPointer,
      address,
      serverKeys,
      messages,
      messageKeysByPointer: new Map(
        [...messages.keys()].map((name) => [
          child(messagesPointer, name),
          name,
        ]),
      ),
      used: new Set(),
    };
  }
}
