import { readFile } from "node:fs/promises";

import { importAsyncAPI } from "../../src/importer/convert.js";
import { danglingRefs } from "../utils/ref-integrity.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";
import { inlineObject } from "../utils/type-guards.js";

const eventMessage = (key: string) => ({
  $ref: `#/channels/events/messages/${key}`,
});

const overUser = (contentType: string) => ({
  payload: { $ref: "#/components/schemas/User" },
  contentType,
});

const sendsEvent = (key: string) => ({
  action: "send",
  channel: { $ref: "#/channels/events" },
  messages: [eventMessage(key)],
});

function readingDocument(
  schema: string,
  definition: Record<string, unknown>,
  fields: Record<string, unknown>,
) {
  return JSON.stringify({
    asyncapi: "3.1.0",
    info: { title: "Events", version: "1" },
    channels: {
      events: {
        address: "events",
        messages: {
          Reading: {
            payload: { $ref: `#/components/schemas/${schema}` },
            ...fields,
          },
        },
      },
    },
    operations: {
      publishReading: {
        action: "send",
        channel: { $ref: "#/channels/events" },
      },
    },
    components: { schemas: { [schema]: definition } },
  });
}

async function expectSnapshot(source: string, name: string) {
  const expected = await readFile(
    new URL(`fixtures/${name}.tsp`, import.meta.url),
    "utf8",
  );
  expect(source).toBe(expected.replaceAll("\r\n", "\n"));
}

describe("asyncAPI import round trip", () => {
  it("preserves a nullable named schema", async () => {
    const result = await importAsyncAPI(`
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  events:
    address: events
    messages:
      Event:
        payload:
          type: object
          properties:
            note: { $ref: '#/components/schemas/Note' }
operations:
  sendEvent:
    action: send
    channel: { $ref: '#/channels/events' }
components:
  schemas:
    Note: { type: [string, 'null'] }`);
    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.components?.schemas?.Note).toStrictEqual({
      anyOf: [{ type: "string" }, { type: "null" }],
    });
    expect(emitted.components?.schemas?.Event?.properties?.note).toStrictEqual({
      anyOf: [{ type: "string" }, { type: "null" }],
    });
  });

  it("expands YAML anchors and aliases", async () => {
    const result = await importAsyncAPI(`
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  first: &channel
    address: first
    messages:
      Event: &message
        payload: &payload
          type: object
          properties:
            id: &id { type: string }
  second:
    address: second
    messages:
      Event2: *message
operations:
  sendFirst:
    action: send
    channel: { $ref: '#/channels/first' }
  sendSecond:
    action: send
    channel: { $ref: '#/channels/second' }
`);
    const emitted = await compileAndValidateOrThrow(result.source);
    expect(Object.keys(emitted.channels ?? {})).toStrictEqual([
      "first",
      "second",
    ]);
    for (const name of ["Event", "Event2"]) {
      expect(emitted.components?.schemas?.[name]?.properties).toStrictEqual({
        id: { type: "string" },
      });
    }
  });

  it("names the unsupported case for a message without a payload", async () => {
    const source = `
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  events:
    address: events
    messages:
      Ping: { PAYLOAD }
operations:
  sendPing:
    action: send
    channel: { $ref: '#/channels/events' }`;
    for (const payload of ["", "payload: null"]) {
      await expect(
        importAsyncAPI(source.replace("PAYLOAD", payload)),
      ).rejects.toThrow(/Messages without a payload are not supported/u);
    }
  });

  it("preserves integer component scalars referenced by a payload", async () => {
    const result = await importAsyncAPI(`
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  counts:
    address: counts
    messages:
      Counts:
        payload:
          type: object
          properties:
            total: { $ref: '#/components/schemas/Count' }
operations:
  sendCounts:
    action: send
    channel: { $ref: '#/channels/counts' }
components:
  schemas:
    Count: { type: integer }`);
    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.components?.schemas).toMatchObject({
      Count: { type: "integer" },
      Counts: { properties: { total: { $ref: "#/components/schemas/Count" } } },
    });
  });

  it("preserves typed additional properties on a named payload", async () => {
    const result = await importAsyncAPI(`
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  counts:
    address: counts
    messages:
      Counts:
        payload:
          type: object
          properties:
            total: { type: integer }
          required: [total]
          additionalProperties: { type: integer }
operations:
  sendCounts:
    action: send
    channel: { $ref: '#/channels/counts' }`);
    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.components?.schemas?.Counts).toMatchObject({
      properties: { total: { type: "integer" } },
      required: ["total"],
      additionalProperties: { type: "integer" },
    });
  });

  it("preserves a nested object that declares no type", async () => {
    const result = await importAsyncAPI(`
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  events:
    address: events
    messages:
      Event:
        payload:
          type: object
          properties:
            nested:
              properties:
                id: { type: string }
              required: [id]
operations:
  sendEvent:
    action: send
    channel: { $ref: '#/channels/events' }`);
    expect(result.warnings).toStrictEqual([
      {
        code: "normalized-value",
        pointer: "/channels/events/messages/Event/payload/properties/nested",
        message:
          "Schema declares no type; imported as an object from its keywords.",
      },
    ]);
    const emitted = await compileAndValidateOrThrow(result.source);
    expect(
      emitted.components?.schemas?.Event?.properties?.nested,
    ).toStrictEqual({
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    });
  });

  it("snapshots an adapted public-spec example and re-emits its contract", async () => {
    const input = await readFile(
      new URL("fixtures/account-events.yaml", import.meta.url),
      "utf8",
    );
    const result = await importAsyncAPI(input);
    await expectSnapshot(result.source, "account-events");
    expect(result.warnings).toStrictEqual([
      {
        code: "normalized-value",
        message:
          'Namespace "Account Notifications" is emitted as "Account_Notifications".',
        pointer: "/info/title",
      },
    ]);
    expect(result.source).toContain(
      '@channel("accounts/registered", "registrations")',
    );

    const emitted = await compileAndValidateOrThrow(result.source);
    const address = "accounts/registered";
    expect(emitted.info).toMatchObject({
      title: "Account Notifications",
      version: "1.0.0",
    });
    expect(emitted.servers?.events).toMatchObject({
      host: "broker.example.test",
      protocol: "kafka",
    });
    expect(Object.keys(emitted.channels ?? {})).toStrictEqual([
      "registrations",
    ]);
    expect(emitted.channels?.registrations).toMatchObject({
      address,
      servers: [{ $ref: "#/servers/events" }],
      messages: { Registered: { $ref: "#/components/messages/Registered" } },
    });
    expect(emitted.operations).toMatchObject({
      sendRegistration: {
        action: "send",
        channel: { $ref: "#/channels/registrations" },
        messages: [{ $ref: "#/channels/registrations/messages/Registered" }],
      },
      receiveRegistration: { action: "receive" },
    });
    expect(emitted.components?.messages?.Registered).toMatchObject({
      contentType: "application/vnd.account+json",
      payload: { $ref: "#/components/schemas/AccountRegistration" },
    });
    expect(emitted.components?.schemas?.AccountRegistration).toMatchObject({
      additionalProperties: false,
      required: ["userId"],
      properties: {
        userId: { type: "string", minLength: 3 },
        verified: { type: "boolean", default: false },
        previous: { $ref: "#/components/schemas/AccountRegistration" },
      },
    });
  });

  it("preserves escaped keys, nullable values, and falsy defaults from JSON", async () => {
    const title = `Example "quoted" \${name} \\`;
    const description = `Literal */ \${value}`;
    const input = {
      asyncapi: "3.1.0",
      info: { title, version: "2" },
      channels: {
        "events/~new": {
          address: "events/~new",
          messages: {
            new: { payload: { $ref: "#/components/schemas/event~1~0payload" } },
          },
        },
      },
      operations: {
        "send-event": {
          action: "send",
          channel: { $ref: "#/channels/events~1~0new" },
        },
      },
      components: {
        schemas: {
          "event/~payload": {
            type: "object",
            required: ["hello-world"],
            properties: {
              "hello-world": {
                type: ["string", "null"],
                default: "",
                description,
              },
              count: { type: "integer", default: 0 },
              labels: { type: "array", items: { type: "string" }, minItems: 1 },
              counts: {
                type: "object",
                additionalProperties: { type: "integer" },
              },
            },
          },
        },
      },
    };
    const result = await importAsyncAPI(
      JSON.stringify(input),
      "Custom Namespace",
    );
    expect(result.source).toContain("namespace Custom_Namespace;");
    await expectSnapshot(result.source, "escaped-keys");
    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.info.title).toBe(title);
    expect(emitted.operations?.["send-event"]).toMatchObject({
      action: "send",
    });
    const schema = inlineObject(emitted.components?.schemas?.event__payload);
    expect(schema.required).toStrictEqual(["hello-world"]);
    expect(schema.properties).toMatchObject({
      "hello-world": {
        anyOf: [{ type: "string" }, { type: "null" }],
        default: "",
        description,
      },
      count: { type: "integer", default: 0 },
      labels: { type: "array", items: { type: "string" }, minItems: 1 },
      counts: { type: "object", additionalProperties: { type: "integer" } },
    });
  });

  it("preserves operation message subsets and order on a shared channel", async () => {
    const channel = { $ref: "#/channels/events" };
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        channels: {
          events: {
            address: "events",
            messages: {
              Created: {
                payload: {
                  type: "object",
                  properties: { id: { type: "string" } },
                },
              },
              Deleted: {
                payload: {
                  type: "object",
                  properties: { reason: { type: "string" } },
                },
              },
            },
          },
        },
        operations: {
          sendEvents: {
            action: "send",
            channel,
            messages: [eventMessage("Deleted"), eventMessage("Created")],
          },
          receiveCreated: {
            action: "receive",
            channel,
            messages: [eventMessage("Created")],
          },
        },
      }),
    );
    expect(result.warnings).toStrictEqual([]);
    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.operations?.sendEvents?.messages).toStrictEqual([
      eventMessage("Deleted"),
      eventMessage("Created"),
    ]);
    expect(emitted.operations?.receiveCreated?.messages).toStrictEqual([
      eventMessage("Created"),
    ]);
  });

  it("encodes percent signs in URI refs without changing the channel key", async () => {
    const address = "events%2Fnew";
    const channelRef = "#/channels/events%252Fnew";
    const messageRef = `${channelRef}/messages/Created`;
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        channels: {
          [address]: {
            address,
            messages: { Created: { payload: { type: "object" } } },
          },
        },
        operations: {
          sendEvent: {
            action: "send",
            channel: { $ref: channelRef },
            messages: [{ $ref: messageRef }],
          },
        },
      }),
    );
    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.channels?.[address]).toMatchObject({ address });
    expect(emitted.operations?.sendEvent).toMatchObject({
      channel: { $ref: channelRef },
      messages: [{ $ref: messageRef }],
    });
  });

  it("re-emits a referenced server with host template variables", async () => {
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        servers: { regional: { $ref: "#/components/servers/broker" } },
        components: {
          servers: {
            broker: {
              host: "{region}.example.test",
              protocol: "mqtt",
              protocolVersion: "5.0",
              pathname: "/events",
              description: "Regional broker",
              variables: {
                region: {
                  $ref: "#/components/serverVariables/region",
                },
              },
            },
          },
          serverVariables: {
            region: {
              enum: ["us", "eu"],
              default: "us",
              description: "Broker region",
            },
          },
        },
      }),
    );
    expect(result.warnings.map(({ pointer }) => pointer)).toContain(
      "/components/servers/broker/variables/region",
    );
    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.servers?.regional).toMatchObject({
      host: "{region}.example.test",
      protocol: "mqtt",
      protocolVersion: "5.0",
      pathname: "/events",
      description: "Regional broker",
      variables: {
        region: {
          enum: ["us", "eu"],
          default: "us",
          description: "Broker region",
        },
      },
    });
  });

  it("shares inline messages from referenced channel definitions", async () => {
    const inbound = "#/components/channels/Inbound";
    const event = `${inbound}/messages/Event`;
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        channels: {
          in: { $ref: inbound },
          out: { address: "out", messages: { Event: { $ref: event } } },
        },
        components: {
          channels: {
            Inbound: {
              address: "in",
              messages: { Event: { payload: { type: "object" } } },
            },
          },
        },
        operations: {
          receiveEvent: {
            action: "receive",
            channel: { $ref: "#/channels/in" },
            messages: [{ $ref: event }],
          },
          sendEvent: { action: "send", channel: { $ref: "#/channels/out" } },
        },
      }),
    );
    const emitted = await compileAndValidateOrThrow(result.source);
    const messages = { Event: { $ref: "#/components/messages/Event" } };
    expect(emitted.channels).toMatchObject({
      in: { messages },
      out: { messages },
    });
    expect(Object.keys(emitted.components?.messages ?? {})).toStrictEqual([
      "Event",
    ]);
  });

  it("imports two channels that share one address under their own keys", async () => {
    const address = "events";
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        channels: {
          created: {
            address,
            messages: { Created: { payload: { type: "object" } } },
          },
          deleted: {
            address,
            messages: { Deleted: { payload: { type: "object" } } },
          },
        },
        operations: {
          sendCreated: {
            action: "send",
            channel: { $ref: "#/channels/created" },
          },
          receiveDeleted: {
            action: "receive",
            channel: { $ref: "#/channels/deleted" },
          },
        },
      }),
    );
    expect(result.warnings).toStrictEqual([]);
    expect(result.source).toContain('@channel("events", "created")');
    expect(result.source).toContain('@channel("events", "deleted")');
    expect(result.source).not.toContain('@channel("events")');

    const emitted = await compileAndValidateOrThrow(result.source);
    expect(Object.keys(emitted.channels ?? {})).toStrictEqual([
      "created",
      "deleted",
    ]);
    expect(emitted.channels?.created).toMatchObject({ address });
    expect(emitted.channels?.deleted).toMatchObject({ address });
    expect(
      Object.keys(emitted.channels?.created?.messages ?? {}),
    ).toStrictEqual(["Created"]);
    expect(
      Object.keys(emitted.channels?.deleted?.messages ?? {}),
    ).toStrictEqual(["Deleted"]);
    expect(emitted.operations).toMatchObject({
      sendCreated: {
        action: "send",
        channel: { $ref: "#/channels/created" },
        messages: [{ $ref: "#/channels/created/messages/Created" }],
      },
      receiveDeleted: {
        action: "receive",
        channel: { $ref: "#/channels/deleted" },
        messages: [{ $ref: "#/channels/deleted/messages/Deleted" }],
      },
    });
  });

  it.each(['a"b', String.raw`a\b`, "orders/{orderId}/status", "with space"])(
    "writes the channel key %s as it is and re-emits it",
    async (key) => {
      const ref = `#/channels/${encodeURIComponent(
        key.replaceAll("~", "~0").replaceAll("/", "~1"),
      )}`;
      const result = await importAsyncAPI(
        JSON.stringify({
          asyncapi: "3.1.0",
          info: { title: "Events", version: "1" },
          channels: {
            [key]: {
              address: "events",
              messages: { Message: { payload: { type: "object" } } },
            },
          },
          operations: {
            send: { action: "send", channel: { $ref: ref } },
          },
        }),
      );
      expect(result.warnings).toStrictEqual([]);

      const emitted = await compileAndValidateOrThrow(result.source);
      expect(Object.keys(emitted.channels ?? {})).toStrictEqual([key]);
      expect(emitted.channels?.[key]).toMatchObject({ address: "events" });
      expect(emitted.operations?.send).toMatchObject({
        action: "send",
        channel: { $ref: ref },
      });
    },
  );

  it("re-emits messages that share one schema with a payload of their own", async () => {
    const user = {
      type: "object",
      required: ["id"],
      properties: { id: { type: "string" }, name: { type: "string" } },
    };
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        channels: {
          events: {
            address: "events",
            messages: {
              UserCreated: overUser("application/json"),
              UserDeleted: overUser("application/avro"),
            },
          },
        },
        operations: {
          sendCreated: sendsEvent("UserCreated"),
          sendDeleted: sendsEvent("UserDeleted"),
        },
        components: { schemas: { User: user } },
      }),
    );
    expect(result.warnings).toStrictEqual([]);

    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.channels?.events).toMatchObject({
      address: "events",
      messages: {
        UserCreated: { $ref: "#/components/messages/UserCreated" },
        UserDeleted: { $ref: "#/components/messages/UserDeleted" },
      },
    });
    expect(emitted.operations).toMatchObject({
      sendCreated: {
        action: "send",
        channel: { $ref: "#/channels/events" },
        messages: [{ $ref: "#/channels/events/messages/UserCreated" }],
      },
      sendDeleted: {
        action: "send",
        channel: { $ref: "#/channels/events" },
        messages: [{ $ref: "#/channels/events/messages/UserDeleted" }],
      },
    });
    expect(emitted.components?.messages).toMatchObject({
      UserCreated: {
        contentType: "application/json",
        payload: { $ref: "#/components/schemas/UserCreated" },
      },
      UserDeleted: {
        contentType: "application/avro",
        payload: { $ref: "#/components/schemas/UserDeleted" },
      },
    });
    expect(emitted.components?.schemas).toStrictEqual({
      User: user,
      UserCreated: {
        type: "object",
        properties: {},
        allOf: [{ $ref: "#/components/schemas/User" }],
      },
      UserDeleted: {
        type: "object",
        properties: {},
        allOf: [{ $ref: "#/components/schemas/User" }],
      },
    });
  });

  it("re-emits the message named like the shared schema with that schema as payload", async () => {
    const user = {
      type: "object",
      required: ["id"],
      properties: { id: { type: "string" } },
    };
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        channels: {
          events: {
            address: "events",
            messages: {
              UserCreated: overUser("application/json"),
              User: overUser("text/plain"),
            },
          },
        },
        operations: {
          sendUser: sendsEvent("User"),
          sendCreated: sendsEvent("UserCreated"),
        },
        components: { schemas: { User: user } },
      }),
    );
    expect(result.warnings).toStrictEqual([]);

    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.channels?.events).toMatchObject({
      address: "events",
      messages: {
        User: { $ref: "#/components/messages/User" },
        UserCreated: { $ref: "#/components/messages/UserCreated" },
      },
    });
    expect(emitted.components?.messages).toMatchObject({
      User: {
        contentType: "text/plain",
        payload: { $ref: "#/components/schemas/User" },
      },
      UserCreated: {
        contentType: "application/json",
        payload: { $ref: "#/components/schemas/UserCreated" },
      },
    });
    expect(emitted.components?.schemas).toStrictEqual({
      User: user,
      UserCreated: {
        type: "object",
        properties: {},
        allOf: [{ $ref: "#/components/schemas/User" }],
      },
    });
  });

  it("keeps the key of a shared message that an operation is named after", async () => {
    const result = await importAsyncAPI(
      JSON.stringify({
        asyncapi: "3.1.0",
        info: { title: "Events", version: "1" },
        channels: {
          events: {
            address: "events",
            messages: {
              UserCreated: overUser("a"),
              UserDeleted: overUser("b"),
            },
          },
        },
        operations: {
          UserCreated: sendsEvent("UserCreated"),
          sendDeleted: sendsEvent("UserDeleted"),
        },
        components: {
          schemas: {
            User: { type: "object", properties: { id: { type: "string" } } },
          },
        },
      }),
    );
    expect(result.warnings).toStrictEqual([]);
    expect(result.source).toContain('@messageId("UserCreated")');

    const emitted = await compileAndValidateOrThrow(result.source);
    expect(Object.keys(emitted.components?.messages ?? {})).toStrictEqual([
      "UserCreated",
      "UserDeleted",
    ]);
    expect(Object.keys(emitted.operations ?? {})).toStrictEqual([
      "UserCreated",
      "sendDeleted",
    ]);
  });

  it("re-emits a message over a scalar payload with the payload and without its other fields", async () => {
    const result = await importAsyncAPI(
      readingDocument(
        "Reading",
        { type: "string" },
        {
          contentType: "application/xml",
          summary: "One reading",
        },
      ),
    );
    expect(result.warnings).toStrictEqual([
      {
        code: "unsupported-field",
        pointer: "/channels/events/messages/Reading/contentType",
        message: "Field is not imported.",
      },
      {
        code: "unsupported-field",
        pointer: "/channels/events/messages/Reading/summary",
        message: "Field is not imported.",
      },
    ]);

    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.channels?.events).toMatchObject({
      address: "events",
      messages: { Reading: { $ref: "#/components/messages/Reading" } },
    });
    expect(emitted.operations).toMatchObject({
      publishReading: {
        action: "send",
        channel: { $ref: "#/channels/events" },
        messages: [{ $ref: "#/channels/events/messages/Reading" }],
      },
    });
    expect(emitted.components?.schemas).toStrictEqual({
      Reading: { type: "string" },
    });
    expect(emitted.components?.messages?.Reading).toMatchObject({
      contentType: "application/json",
      payload: { $ref: "#/components/schemas/Reading" },
    });
    expect(emitted.components?.messages?.Reading).not.toHaveProperty("summary");
  });

  it("names a message over a scalar payload after its payload schema", async () => {
    const result = await importAsyncAPI(
      readingDocument("Measurement", { type: "string" }, {}),
    );
    expect(result.warnings).toStrictEqual([]);

    const emitted = await compileAndValidateOrThrow(result.source);
    expect(Object.keys(emitted.channels?.events?.messages ?? {})).toStrictEqual(
      ["Measurement"],
    );
    expect(emitted.operations).toMatchObject({
      publishReading: {
        action: "send",
        channel: { $ref: "#/channels/events" },
        messages: [{ $ref: "#/channels/events/messages/Measurement" }],
      },
    });
    expect(emitted.components?.schemas).toStrictEqual({
      Measurement: { type: "string" },
    });
    expect(emitted.components?.messages?.Measurement).toMatchObject({
      payload: { $ref: "#/components/schemas/Measurement" },
    });
  });

  it("keeps the metadata of a message over an array payload", async () => {
    const result = await importAsyncAPI(
      readingDocument(
        "Measurement",
        { type: "array", items: { type: "string" } },
        { contentType: "application/xml" },
      ),
    );
    expect(result.warnings).toStrictEqual([]);

    const emitted = await compileAndValidateOrThrow(result.source);
    expect(emitted.channels?.events?.messages).toStrictEqual({
      Reading: { $ref: "#/components/messages/Reading" },
    });
    expect(emitted.operations).toMatchObject({
      publishReading: {
        action: "send",
        channel: { $ref: "#/channels/events" },
        messages: [{ $ref: "#/channels/events/messages/Reading" }],
      },
    });
    expect(emitted.components?.messages?.Reading).toMatchObject({
      contentType: "application/xml",
      payload: { $ref: "#/components/schemas/Measurement" },
    });
    expect(emitted.components?.schemas?.Measurement).toStrictEqual({
      items: { type: "string" },
      type: "array",
    });
    expect(danglingRefs(emitted)).toStrictEqual([]);
  });
});
