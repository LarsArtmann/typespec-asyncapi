import { YAMLParseError } from "yaml";

import { importAsyncAPI } from "../../src/importer/convert.js";
import { ImportDocument, yamlIssueMessage } from "../../src/importer/input.js";
import { errorCodeOf } from "../../src/importer/diagnostics.js";
import { extractSchemaDeclarations } from "../../src/importer/schema-source.js";

describe("errorCodeOf", () => {
  it("returns the code of a node error", () => {
    const nodeError = Object.assign(new Error("x"), { code: "EEXIST" });
    expect(errorCodeOf(nodeError)).toBe("EEXIST");
  });

  it("returns undefined for errors without a string code", () => {
    const nonString = Object.assign(new Error("x"), { code: 42 });
    expect(errorCodeOf(nonString)).toBeUndefined();
    expect(errorCodeOf(new Error("x"))).toBeUndefined();
    expect(errorCodeOf("EEXIST")).toBeUndefined();
  });
});

describe("input that does not parse", () => {
  it("reports the code and position of an issue and nothing of the input", async () => {
    await expect(importAsyncAPI("asyncapi: [")).rejects.toMatchObject({
      pointer: "",
      message:
        "The input is not valid YAML or JSON: BAD_INDENT at line 1, column 12.",
    });
    await expect(
      importAsyncAPI("asyncapi: 3.1.0\ninfo:\n\ttitle: secret\n"),
    ).rejects.toMatchObject({
      pointer: "",
      message:
        "The input is not valid YAML or JSON: TAB_AS_INDENT at line 3, column 1.",
    });
  });

  it("reports a warning of the parser the same way", async () => {
    await expect(
      importAsyncAPI("%YAML 9.9\n---\nasyncapi: 3.1.0\n"),
    ).rejects.toMatchObject({
      pointer: "",
      message:
        "The input is not valid YAML or JSON: BAD_DIRECTIVE at line 1, column 7.",
    });
  });

  it("omits the position of an issue that has none", () => {
    expect(
      yamlIssueMessage(new YAMLParseError([0, 1], "BAD_INDENT", "x")),
    ).toBe("The input is not valid YAML or JSON: BAD_INDENT.");
  });
});

describe("aliases", () => {
  it("names the position of an alias without an anchor, not the alias", async () => {
    await expect(
      importAsyncAPI("asyncapi: 3.1.0\ninfo: *missing\n"),
    ).rejects.toMatchObject({
      pointer: "",
      message:
        "YAML aliases could not be expanded: the alias at line 2, column 7 names no anchor that is set earlier in the document.",
    });
    await expect(
      importAsyncAPI("asyncapi: 3.1.0\na: *x\nb: &x 1\n"),
    ).rejects.toMatchObject({
      pointer: "",
      message:
        "YAML aliases could not be expanded: the alias at line 2, column 4 names no anchor that is set earlier in the document.",
    });
  });

  it("names the cause when aliases expand into too many values", async () => {
    const laughs = [
      "a: &a [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]",
      "b: &b [*a, *a, *a, *a, *a, *a, *a, *a, *a, *a]",
      "c: &c [*b, *b, *b, *b, *b, *b, *b, *b, *b, *b]",
      "d: [*c, *c, *c, *c, *c, *c, *c, *c, *c, *c]",
      "",
    ].join("\n");
    await expect(importAsyncAPI(laughs)).rejects.toMatchObject({
      pointer: "",
      message:
        "YAML aliases could not be expanded: the document expands its aliases into too many values.",
    });
  });
});

const root = {
  asyncapi: "3.1.0",
  info: { title: "Test Events", version: "1" },
};

function document(payload: unknown, messages?: unknown) {
  return {
    ...root,
    channels: {
      "test/~event": {
        address: "test/~event",
        messages: { message: { payload } },
      },
    },
    operations: {
      "send-event": {
        action: "send",
        channel: { $ref: "#/channels/test~1~0event" },
        messages,
      },
    },
  };
}

const payloadPointer = "/channels/test~1~0event/messages/message/payload";

/** The one warning of a schema that is imported as an object from its keywords. */
const inferredObject = (pointer: string) => ({
  code: "normalized-value",
  pointer,
  message: "Schema declares no type; imported as an object from its keywords.",
});

const titleNamespace = {
  code: "normalized-value",
  pointer: "/info/title",
  message: 'Namespace "Test Events" is emitted as "Test_Events".',
};

describe("namespace warnings", () => {
  it("reports a rewritten namespace once and names both names", async () => {
    const override = await importAsyncAPI(JSON.stringify(root), "My API");
    expect(override.warnings).toStrictEqual([
      {
        code: "normalized-value",
        pointer: "",
        message: 'Namespace "My API" is emitted as "My_API".',
      },
    ]);
    expect(override.source).toContain("namespace My_API;");

    const fromTitle = await importAsyncAPI(JSON.stringify(root));
    expect(fromTitle.warnings).toStrictEqual([titleNamespace]);
    expect(fromTitle.source).toContain("namespace Test_Events;");

    const kept = await importAsyncAPI(JSON.stringify(root), "Kept");
    expect(kept.warnings).toStrictEqual([]);
  });
});

describe("import graph and schema adapter", () => {
  it("resolves URI escapes and pointers without looking up inherited keys", () => {
    const doc = new ImportDocument(
      JSON.stringify({ ...root, "a/b~c ": ["value"] }),
    );
    expect(doc.lookup("#/a~1b~0c%20/0", "/source")).toStrictEqual({
      value: "value",
      pointer: "/a~1b~0c /0",
    });
    expect(() => doc.lookup("#/toString", "/source")).toThrow(
      "Unresolved reference",
    );
    expect(() => doc.lookup("#/a~3", "/source")).toThrow(
      "Invalid JSON Pointer escape",
    );
    expect(() => doc.lookup("#/%FG", "/source")).toThrow("Malformed percent");
  });

  it.each([
    [
      "external",
      { $ref: "https://example.test/other.yaml" },
      "External references",
    ],
    [
      "missing",
      { $ref: "#/components/schemas/Unknown" },
      "Unresolved reference",
    ],
    [
      "circular object",
      { $ref: "#/channels/test~1~0event/messages/message/payload" },
      "Circular object reference",
    ],
    [
      "multi-format",
      { schemaFormat: "application/vnd.apache.avro", schema: {} },
      "JSON object payload",
    ],
    ["non-model", { type: "string" }, "JSON object payload"],
    ["typeless", {}, "JSON object payload"],
  ])("rejects a %s payload", async (_name, payload, error) => {
    const input = JSON.stringify(document(payload));
    await expect(importAsyncAPI(input)).rejects.toThrow(error);
  });

  it("validates the message summary like title and name", async () => {
    const input = document({ type: "object" });
    const channels = {
      "test/~event": {
        address: "test/~event",
        messages: { message: { payload: { type: "object" }, summary: 5 } },
      },
    };
    await expect(
      importAsyncAPI(JSON.stringify({ ...input, channels })),
    ).rejects.toMatchObject({
      pointer: "/channels/test~1~0event/messages/message/summary",
    });
  });

  it("distinguishes no messages from implicit channel membership", async () => {
    const empty = JSON.stringify(document({ type: "object" }, []));
    await expect(importAsyncAPI(empty)).rejects.toMatchObject({
      pointer: "/operations/send-event/messages",
      message: "Operations without messages are not supported.",
    });
    const foreign = JSON.stringify(
      document({ type: "object" }, [
        { $ref: "#/channels/test~1~0event/messages/message/payload" },
      ]),
    );
    await expect(importAsyncAPI(foreign)).rejects.toThrow(
      "must reference a message entry on its channel",
    );
  });

  it("warns with precise pointers when optional fields cannot be lowered", async () => {
    const input = {
      ...document({ type: "object", not: { properties: { forbidden: {} } } }),
      id: "urn:test:events",
    };
    const result = await importAsyncAPI(JSON.stringify(input));
    expect(result.warnings.map((warning) => warning.pointer)).toStrictEqual([
      "/id",
      "/info/title",
      "/channels/test~1~0event/messages/message/payload/not",
    ]);
    expect(result.source).toContain('@operationId("send-event")');
  });

  it("keeps the summary of an operation whose key needs @operationId", async () => {
    const input = document({ type: "object" });
    const operation = input.operations["send-event"];
    const result = await importAsyncAPI(
      JSON.stringify({
        ...input,
        operations: {
          "send-event": {
            ...operation,
            description: "Sends an event",
            summary: "Event",
          },
        },
      }),
    );

    expect(result.source).toContain('@operationId("send-event")');
    expect(result.source).toContain('@summary("Event")');
    expect(result.source).toContain('@doc("Sends an event")');
    expect(result.warnings.map((warning) => warning.message)).not.toContain(
      "The emitter does not preserve operation summary when its ID differs from its declaration.",
    );
  });

  it("omits empty optional operation docs but preserves nonempty docs", async () => {
    const input = document({ type: "object" });
    const operation = input.operations["send-event"];
    const withDescription = (description: unknown) =>
      JSON.stringify({
        ...input,
        operations: {
          sendEvent: { ...operation, description, summary: "" },
        },
      });

    const empty = await importAsyncAPI(withDescription(""));
    expect(empty.source).not.toMatch(/@(?:doc|summary)\(/u);
    const nonempty = await importAsyncAPI(withDescription("Sends an event"));
    expect(nonempty.source).toContain('@doc("Sends an event")');
    await expect(importAsyncAPI(withDescription(42))).rejects.toMatchObject({
      pointer: "/operations/sendEvent/description",
    });
  });

  it("reports unused reusable messages without generating an operation for them", async () => {
    const input = {
      ...root,
      components: { messages: { Unused: { payload: { type: "object" } } } },
    };
    const result = await importAsyncAPI(JSON.stringify(input));
    expect(result.source).not.toContain("Unused");
    expect(result.warnings).toStrictEqual([
      titleNamespace,
      expect.objectContaining({ pointer: "/components/messages/Unused" }),
    ]);
  });

  it("rejects a property with an empty name at its pointer", async () => {
    const input = document({
      type: "object",
      properties: { "": { type: "string" } },
    });
    await expect(importAsyncAPI(JSON.stringify(input))).rejects.toMatchObject({
      pointer: "/channels/test~1~0event/messages/message/payload/properties/",
      message: "This property name cannot be emitted safely.",
    });
  });

  it("imports a named schema without a type from its object keywords", async () => {
    const input = document({ $ref: "#/components/schemas/User" });
    const result = await importAsyncAPI(
      JSON.stringify({
        ...input,
        components: {
          schemas: {
            User: {
              properties: { id: { type: "string" }, name: { type: "string" } },
              required: ["id"],
            },
          },
        },
      }),
    );
    expect(result.warnings).toStrictEqual([
      titleNamespace,
      inferredObject("/components/schemas/User"),
    ]);
    expect(result.source).toContain(
      ["model User {", "  id: string;", "  name?: string;", "}"].join("\n"),
    );
  });

  it("keeps the object of a nested schema that declares no type", async () => {
    const input = document({
      type: "object",
      properties: {
        nested: {
          properties: {
            id: { type: "string" },
            deeper: {
              properties: { code: { type: "integer" } },
              required: ["code"],
            },
          },
          required: ["id"],
        },
      },
    });
    const result = await importAsyncAPI(JSON.stringify(input));
    const nested = `${payloadPointer}/properties/nested`;
    expect(result.warnings).toStrictEqual([
      titleNamespace,
      inferredObject(nested),
      inferredObject(`${nested}/properties/deeper`),
    ]);
    expect(result.source).toContain(
      [
        "  nested?: {",
        "    id: string;",
        "    deeper?: {",
        "      code: integer;",
        "    };",
        "  };",
      ].join("\n"),
    );
  });

  it("imports a schema that declares only additionalProperties", async () => {
    const input = document({ $ref: "#/components/schemas/Labels" });
    const result = await importAsyncAPI(
      JSON.stringify({
        ...input,
        components: {
          schemas: { Labels: { additionalProperties: { type: "string" } } },
        },
      }),
    );
    expect(result.warnings).toStrictEqual([
      titleNamespace,
      inferredObject("/components/schemas/Labels"),
    ]);
    expect(result.source).toContain(
      ["model Labels {", "  ...Record<string>;", "}"].join("\n"),
    );
  });

  it("imports an inline payload schema that declares no type", async () => {
    const input = document({ properties: { id: { type: "string" } } });
    const result = await importAsyncAPI(JSON.stringify(input));
    expect(result.warnings).toStrictEqual([
      titleNamespace,
      inferredObject(payloadPointer),
    ]);
    expect(result.source).toContain(
      ["model message {", "  id?: string;", "}"].join("\n"),
    );
  });

  it.each([
    ["no keywords", {}],
    ["only a description", { description: "No type here" }],
  ])("rejects a named schema with %s and no type", async (_name, schema) => {
    const input = { ...root, components: { schemas: { Loose: schema } } };
    await expect(importAsyncAPI(JSON.stringify(input))).rejects.toMatchObject({
      pointer: "/components/schemas/Loose",
      message: "A named schema requires a supported, explicit non-null type.",
    });
  });

  it.each([
    [
      "named",
      {
        ...root,
        components: { schemas: { Odd: { type: "unset", properties: {} } } },
      },
      "/components/schemas/Odd",
    ],
    [
      "nested",
      document({
        type: "object",
        properties: { odd: { type: "unset", properties: {} } },
      }),
      `${payloadPointer}/properties/odd`,
    ],
  ])(
    "rejects an unsupported explicit type on a %s schema",
    async (_name, input, at) => {
      await expect(importAsyncAPI(JSON.stringify(input))).rejects.toMatchObject(
        {
          pointer: `${at}/type`,
          message: "Expected a supported JSON Schema type.",
        },
      );
    },
  );

  it("warns only for reusable definitions that nothing references", async () => {
    const input = {
      ...root,
      servers: { production: { $ref: "#/components/servers/production" } },
      channels: { events: { $ref: "#/components/channels/events" } },
      operations: {
        sendEvent: { $ref: "#/components/operations/sendEvent" },
      },
      components: {
        servers: {
          production: { host: "broker.example.test", protocol: "mqtt" },
          staging: { host: "staging.example.test", protocol: "mqtt" },
        },
        channels: {
          events: {
            address: "events",
            messages: {
              Event: {
                correlationId: { $ref: "#/components/correlationIds/eventId" },
                payload: { type: "object" },
              },
            },
          },
        },
        operations: {
          sendEvent: {
            action: "send",
            channel: { $ref: "#/channels/events" },
          },
        },
        correlationIds: {
          eventId: { location: "$message.header#/eventId" },
          unused: { location: "$message.header#/unused" },
        },
      },
    };
    const result = await importAsyncAPI(JSON.stringify(input));
    expect(result.warnings).toStrictEqual([
      titleNamespace,
      ...[
        ["/servers/production", "Reusable server is inlined."],
        ["/operations/sendEvent", "Reusable operation is inlined."],
        ["/channels/events", "Reusable channel is inlined."],
        [
          "/components/channels/events/messages/Event/correlationId",
          "Reusable correlation ID is inlined.",
        ],
        [
          "/components/servers/staging",
          "Reusable definition is not used and is not imported.",
        ],
        [
          "/components/correlationIds/unused",
          "Reusable definition is not used and is not imported.",
        ],
      ].map(([pointer, message]) => ({
        code: "unsupported-field",
        pointer,
        message,
      })),
    ]);
    expect(result.source).toContain('@server("production"');
  });

  it("keeps object keywords when the type is a one-element array", async () => {
    const input = document({
      type: ["object"],
      properties: { id: { type: "string" } },
      required: ["id"],
      additionalProperties: false,
    });
    const result = await importAsyncAPI(JSON.stringify(input));
    expect(result.warnings).toStrictEqual([titleNamespace]);
    expect(result.source).toContain(
      '@jsonSchemaExtension("additionalProperties", false)',
    );
  });

  it.each(["$message.payload", "$message.header#/id"])(
    "preserves the correlation location %s",
    async (location) => {
      const result = await importAsyncAPI(`
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  events:
    address: events
    messages:
      Event:
        payload: { type: object }
        correlationId: { location: '${location}' }
operations:
  sendEvent:
    action: send
    channel: { $ref: '#/channels/events' }`);
      expect(result.source).toContain(`@correlationId("${location}")`);
    },
  );

  it("rejects a converter response that omits an expected declaration", () => {
    const expected = new Map([["Payload", { annotations: new Map() }]]);
    expect(() =>
      extractSchemaDeclarations("namespace SchemaAdapter;", expected),
    ).toThrow("Schema converter omitted declarations.");
  });
});

describe("channel keys", () => {
  it.each([
    ["constructor", "constructor"],
    ["toString", "toString"],
    ["an empty", ""],
  ])(
    "rejects %s channel key when it differs from its address",
    async (_name, key) => {
      await expect(
        importAsyncAPI(`
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  ${JSON.stringify(key)}:
    address: events
    messages:
      Event: { payload: { type: object } }
operations:
  sendEvent:
    action: send
    channel: { $ref: ${JSON.stringify(`#/channels/${key}`)} }`),
      ).rejects.toMatchObject({
        pointer: `/channels/${key}`,
        message: "This key cannot be emitted safely.",
      });
    },
  );

  it("rejects an unsafe address before it looks at the key", async () => {
    await expect(
      importAsyncAPI(`
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  events:
    address: toString
    messages:
      Event: { payload: { type: object } }
operations:
  sendEvent:
    action: send
    channel: { $ref: '#/channels/events' }`),
    ).rejects.toMatchObject({
      pointer: "/channels/events/address",
      message: "This key cannot be emitted safely.",
    });
  });

  it("keeps each root key of a reusable channel definition", async () => {
    const result = await importAsyncAPI(`
asyncapi: 3.1.0
info: { title: Events, version: '1' }
channels:
  first: { $ref: '#/components/channels/Shared' }
  second: { $ref: '#/components/channels/Shared' }
operations:
  sendFirst:
    action: send
    channel: { $ref: '#/channels/first' }
  receiveSecond:
    action: receive
    channel: { $ref: '#/channels/second' }
components:
  channels:
    Shared:
      address: events
      messages:
        Event: { payload: { type: object } }
`);
    expect(result.source).toContain('@channel("events", "first")');
    expect(result.source).toContain('@channel("events", "second")');
    expect(result.warnings.map((warning) => warning.message)).toStrictEqual([
      "Reusable channel is inlined.",
      "Reusable channel is inlined.",
    ]);
  });
});

const userSchema = {
  type: "object",
  required: ["id"],
  properties: { id: { type: "string" }, name: { type: "string" } },
};

const payloadMessage = (payload: unknown, contentType: string) => ({
  payload,
  contentType,
});

const overSchema = (schema: string, contentType: string) =>
  payloadMessage({ $ref: `#/components/schemas/${schema}` }, contentType);

const sends = (keys: string[]) => ({
  action: "send",
  channel: { $ref: "#/channels/events" },
  messages: keys.map((key) => ({ $ref: `#/channels/events/messages/${key}` })),
});

function withMessages(
  messages: Record<string, unknown>,
  schemas: Record<string, unknown>,
  operations?: Record<string, unknown>,
  components?: Record<string, unknown>,
) {
  return JSON.stringify({
    asyncapi: "3.1.0",
    info: { title: "Events", version: "1" },
    channels: { events: { address: "events", messages } },
    operations: operations ?? {
      sendEvent: { action: "send", channel: { $ref: "#/channels/events" } },
    },
    components: { schemas, ...components },
  });
}

describe("messages that share a payload model", () => {
  it("declares the schema once and one model per message that extends it", async () => {
    const result = await importAsyncAPI(
      withMessages(
        {
          UserCreated: overSchema("User", "application/json"),
          UserDeleted: overSchema("User", "application/avro"),
        },
        { User: userSchema },
      ),
    );
    expect(result.warnings).toStrictEqual([]);
    expect(result.source).toBe(
      [
        'import "@lars-artmann/typespec-asyncapi";',
        "using TypeSpec.AsyncAPI;",
        "",
        '@service(#{ title: "Events" })',
        '@apiVersion("1")',
        "namespace Events;",
        "",
        "model User {",
        "  id: string;",
        "  name?: string;",
        "}",
        "",
        '@message(#{ contentType: "application/json" })',
        "model UserCreated extends User {}",
        "",
        '@message(#{ contentType: "application/avro" })',
        "model UserDeleted extends User {}",
        "",
        "@publish",
        '@channel("events")',
        "op sendEvent(): UserCreated | UserDeleted;",
        "",
      ].join("\n"),
    );
  });

  it("keeps a single message over a schema as the model itself", async () => {
    const result = await importAsyncAPI(
      withMessages(
        { Registered: overSchema("User", "application/json") },
        { User: userSchema },
      ),
    );
    expect(result.warnings).toStrictEqual([]);
    expect(result.source).toContain(
      [
        '@messageId("Registered")',
        '@message(#{ contentType: "application/json" })',
        "model User {",
        "  id: string;",
        "  name?: string;",
        "}",
      ].join("\n"),
    );
    expect(result.source).toContain("op sendEvent(): User;");
    expect(result.source).not.toContain("extends");
  });

  it("keeps an inline payload as the model of its message", async () => {
    const result = await importAsyncAPI(
      withMessages(
        {
          UserCreated: payloadMessage(
            { type: "object", properties: { id: { type: "string" } } },
            "application/json",
          ),
        },
        {},
      ),
    );
    expect(result.source).toContain(
      [
        '@message(#{ contentType: "application/json" })',
        "model UserCreated {",
        "  id?: string;",
        "}",
      ].join("\n"),
    );
    expect(result.source).not.toContain("extends");
  });

  it.each([
    ["first", ["User", "UserCreated", "UserDeleted"]],
    ["in the middle", ["UserCreated", "User", "UserDeleted"]],
  ])(
    "lets the message named like the schema be the model when it comes %s",
    async (_order, keys) => {
      const contentTypes = {
        User: "text/plain",
        UserCreated: "application/json",
        UserDeleted: "application/avro",
      };
      const messages = Object.fromEntries(
        keys.map((key) => [key, overSchema("User", contentTypes[key])]),
      );
      const operations = Object.fromEntries(
        keys.map((key) => [`send${key}`, sends([key])]),
      );
      const result = await importAsyncAPI(
        withMessages(messages, { User: userSchema }, operations),
      );
      expect(result.warnings).toStrictEqual([]);
      expect(result.source).toContain(
        [
          '@message(#{ contentType: "text/plain" })',
          "model User {",
          "  id: string;",
          "  name?: string;",
          "}",
          "",
          '@message(#{ contentType: "application/json" })',
          "model UserCreated extends User {}",
          "",
          '@message(#{ contentType: "application/avro" })',
          "model UserDeleted extends User {}",
        ].join("\n"),
      );
      expect(result.source).toContain("op sendUser(): User;");
      expect(result.source).toContain("op sendUserCreated(): UserCreated;");
      expect(result.source).toContain("op sendUserDeleted(): UserDeleted;");
    },
  );

  it("keeps the key of a message named like a schema emitted under another name", async () => {
    const result = await importAsyncAPI(
      withMessages(
        {
          "user-data": overSchema("user-data", "application/json"),
          "user-created": overSchema("user-data", "application/avro"),
        },
        { "user-data": userSchema },
      ),
    );
    expect(result.warnings).toStrictEqual([
      {
        code: "normalized-value",
        pointer: "/components/schemas/user-data",
        message: "Schema component is emitted as 'user_data'.",
      },
    ]);
    expect(result.source).toContain(
      [
        '@messageId("user-data")',
        '@message(#{ contentType: "application/json" })',
        "model user_data {",
      ].join("\n"),
    );
    expect(result.source).toContain(
      [
        '@messageId("user-created")',
        '@message(#{ contentType: "application/avro" })',
        "model user_created extends user_data {}",
      ].join("\n"),
    );
  });

  it.each([
    ["a scalar", { type: "integer" }],
    ["an array", { type: "array", items: { type: "string" } }],
  ])("still rejects several messages over %s schema", async (_name, schema) => {
    const input = withMessages(
      {
        First: overSchema("Shared", "application/json"),
        Second: overSchema("Shared", "application/avro"),
      },
      { Shared: schema },
    );
    await expect(importAsyncAPI(input)).rejects.toMatchObject({
      pointer: "/channels/events/messages/Second/payload",
      message: "A payload shared by several messages must be an object schema.",
    });
  });

  it("ignores a sharing message that no operation uses", async () => {
    const components = {
      messages: { Unused: overSchema("User", "application/avro") },
    };
    const result = await importAsyncAPI(
      withMessages(
        { Used: overSchema("User", "application/json") },
        { User: userSchema },
        undefined,
        components,
      ),
    );
    expect(result.warnings.map((warning) => warning.message)).toStrictEqual([
      "Reusable message is not used by an imported operation.",
    ]);
    expect(result.source).not.toContain("extends");
    expect(result.source).toContain("op sendEvent(): User;");
  });

  it("lets other messages extend the model of a message with an inline payload", async () => {
    const result = await importAsyncAPI(
      withMessages(
        {
          First: payloadMessage(
            { type: "object", properties: { id: { type: "string" } } },
            "application/json",
          ),
          Second: payloadMessage(
            { $ref: "#/channels/events/messages/First/payload" },
            "application/avro",
          ),
        },
        {},
      ),
    );
    expect(result.warnings).toStrictEqual([]);
    expect(result.source).toContain(
      [
        '@message(#{ contentType: "application/json" })',
        "model First {",
        "  id?: string;",
        "}",
        "",
        '@message(#{ contentType: "application/avro" })',
        "model Second extends First {}",
      ].join("\n"),
    );
  });

  it("gives reusable messages that share a payload one model each", async () => {
    const components = {
      messages: {
        Created: {
          payload: { $ref: "#/components/schemas/User" },
          title: "User created",
          summary: "A user was created",
          contentType: "application/json",
          examples: [{ id: "1" }],
          correlationId: { location: "$message.header#/eventId" },
        },
        Deleted: overSchema("User", "application/avro"),
      },
    };
    const result = await importAsyncAPI(
      withMessages(
        {
          Created: { $ref: "#/components/messages/Created" },
          Deleted: { $ref: "#/components/messages/Deleted" },
        },
        { User: userSchema },
        undefined,
        components,
      ),
    );
    expect(result.warnings).toStrictEqual([]);
    expect(result.source).toContain(
      [
        "model User {",
        "  id: string;",
        "  name?: string;",
        "}",
        "",
        "@message(#{",
        '  title: "User created",',
        '  description: "A user was created",',
        '  contentType: "application/json",',
        '  examples: #[#{ id: "1" }],',
        "})",
        '@correlationId("$message.header#/eventId")',
        "model Created extends User {}",
        "",
        '@message(#{ contentType: "application/avro" })',
        "model Deleted extends User {}",
      ].join("\n"),
    );
    expect(result.source).not.toContain("@messageId");
    expect(result.source).toContain("op sendEvent(): Created | Deleted;");
  });
});

const notImported = (field: string) => ({
  code: "unsupported-field",
  pointer: `/channels/events/messages/Reading/${field}`,
  message: "Field is not imported.",
});

function withReading(
  message: Record<string, unknown>,
  schemas: Record<string, unknown>,
) {
  return JSON.stringify({
    asyncapi: "3.1.0",
    info: { title: "Events", version: "1" },
    channels: { events: { address: "events", messages: { Reading: message } } },
    operations: {
      publishReading: {
        action: "send",
        channel: { $ref: "#/channels/events" },
      },
    },
    components: { schemas },
  });
}

describe("messages over a payload that is not a model", () => {
  it("keeps a scalar payload and reports every other field of the message", async () => {
    const result = await importAsyncAPI(
      withReading(
        {
          payload: { $ref: "#/components/schemas/Reading" },
          contentType: "application/json",
          summary: "One reading",
          headers: { id: { type: "string" } },
        },
        { Reading: { type: "string" } },
      ),
    );
    expect(result.warnings).toStrictEqual([
      notImported("contentType"),
      notImported("summary"),
      notImported("headers"),
    ]);
    expect(result.source).toBe(
      [
        'import "@lars-artmann/typespec-asyncapi";',
        "using TypeSpec.AsyncAPI;",
        "",
        '@service(#{ title: "Events" })',
        '@apiVersion("1")',
        "namespace Events;",
        "",
        "scalar Reading extends string;",
        "",
        "@publish",
        '@channel("events")',
        "op publishReading(): Reading;",
        "",
      ].join("\n"),
    );
  });

  it("writes no decorator when the message is named unlike its scalar payload", async () => {
    const result = await importAsyncAPI(
      withReading(
        { payload: { $ref: "#/components/schemas/Measurement" } },
        { Measurement: { type: "string" } },
      ),
    );
    expect(result.warnings).toStrictEqual([]);
    expect(result.source).toContain("scalar Measurement extends string;");
    expect(result.source).toContain("op publishReading(): Measurement;");
    expect(result.source).not.toContain("@messageId");
    expect(result.source).not.toContain("@message");
  });

  it.each([
    ["a nullable scalar", { type: ["string", "null"] }],
    ["an enumerated string", { type: "string", enum: ["a", "b"] }],
    ["an integer", { type: "integer" }],
  ])("writes no decorator on %s", async (_name, schema) => {
    const result = await importAsyncAPI(
      withReading(
        {
          payload: { $ref: "#/components/schemas/Measurement" },
          contentType: "application/json",
        },
        { Measurement: schema },
      ),
    );
    expect(result.warnings).toStrictEqual([notImported("contentType")]);
    expect(result.source).toContain("op publishReading(): Measurement;");
    expect(result.source).not.toContain("@messageId");
    expect(result.source).not.toContain("@message");
  });

  it("reports every field of the message that it cannot carry", async () => {
    const result = await importAsyncAPI(
      withReading(
        {
          payload: { $ref: "#/components/schemas/Reading" },
          title: "Reading",
          name: "Reading taken",
          summary: "One reading",
          contentType: "application/json",
          examples: [{ value: "1" }],
          correlationId: { location: "$message.header#/eventId" },
          headers: { id: { type: "string" } },
          description: "Longer text",
        },
        { Reading: { type: "string" } },
      ),
    );
    expect(result.warnings).toStrictEqual([
      notImported("title"),
      notImported("name"),
      notImported("summary"),
      notImported("contentType"),
      notImported("examples"),
      notImported("correlationId"),
      notImported("headers"),
      notImported("description"),
    ]);
    expect(result.source).toContain("scalar Reading extends string;");
    expect(result.source).not.toContain("@message");
  });

  it("keeps the metadata of a message over an array payload", async () => {
    const result = await importAsyncAPI(
      withReading(
        {
          payload: { $ref: "#/components/schemas/Measurement" },
          title: "A reading",
          contentType: "application/json",
        },
        { Measurement: { type: "array", items: { type: "string" } } },
      ),
    );
    expect(result.warnings).toStrictEqual([]);
    expect(result.source).toContain(
      [
        '@messageId("Reading")',
        '@message(#{ title: "A reading", contentType: "application/json" })',
        "model Measurement is string[];",
      ].join("\n"),
    );
    expect(result.source).toContain("op publishReading(): Measurement;");
  });
});
