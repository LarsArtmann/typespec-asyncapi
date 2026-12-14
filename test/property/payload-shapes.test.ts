/**
 * Property-Based Tests (fast-check) — payload shapes
 *
 * Continues `emitter-properties.test.ts` (P1–P8) with the four TypeSpec
 * shapes that once emitted a dangling `$ref` or a wrong schema. Every generated spec
 * must emit a SOUND document: no error diagnostic, valid against the
 * AsyncAPI 3.1 schema, and every local `$ref` resolvable.
 *  P9 non-object operation return types (array, scalar, record, tuple,
 *     bytes, void, union, anonymous model) carry the right payload
 *  P10 keys named like Object.prototype members survive emission
 *  P11 indexed models and their generic instantiations declare resolvable
 *     schemas
 *  P12 a nullable array is the array plus null
 *  P13 a nullable anonymous model, indexed generic or array base is the
 *     shape plus null, and a model that extends an array is that array
 *  P14 a nullable union is its variants plus null, each written once
 *
 * Reproduction: seeds are pinned via SEED below; override with FC_SEED
 * env var, then set `numRuns` higher locally to hunt. A failing seed is
 * printed in the vitest error (fast-check reports `seed:`).
 */

import fc from "fast-check";
import type {
  JsonSchema,
  ParsedAsyncAPIDocument,
} from "../../src/domain/models/asyncapi-document.js";
import { collectRefs, danglingRefs } from "../utils/ref-integrity.js";
import { resolveRef } from "../utils/ref-utils.js";
import { compileAndValidate } from "../utils/schema-validator.js";

// eslint-disable-next-line node/no-process-env -- FC_SEED is the documented reproduction override
const SEED = Number(process.env["FC_SEED"] ?? 20_260_821);
const RUNS = 20;

/** Deterministic property runner with the shared pinned seed. */
function property<T>(
  arb: fc.Arbitrary<T>,
  check: (t: T) => Promise<void>,
): Promise<void> {
  return fc.assert(fc.asyncProperty(arb, check), { seed: SEED, numRuns: RUNS });
}

/**
 * Compile a generated spec and return its document once it is proven
 * sound: no error diagnostic, valid against the AsyncAPI 3.1 schema and no
 * local `$ref` that fails to resolve. The spec itself is the assertion
 * message, so a failure prints the TypeSpec that produced it.
 */
async function expectSound(source: string): Promise<ParsedAsyncAPIDocument> {
  const result = await compileAndValidate(source);
  expect(
    result.diagnostics.filter((d) => d.severity === "error"),
    `${source}`,
  ).toStrictEqual([]);
  expect(result.valid, `${source}`).toBe(true);
  expect(danglingRefs(result.document), `${source}`).toStrictEqual([]);
  return result.document;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Own-property lookup: an inherited member (`toString`, `constructor`, …)
 * never matches, unlike bracket access or `in`, which would read the
 * inherited member and hide exactly the bug property 10 guards against.
 */
function ownEntry<T>(
  map: Record<string, T> | undefined,
  key: string,
): T | undefined {
  return Object.entries(map ?? {}).find(([name]) => name === key)?.[1];
}

/** RFC 6901 token for a document key, as the emitter must emit it in `$refs`. */
function pointerToken(key: string): string {
  return encodeURIComponent(key.replaceAll("~", "~0").replaceAll("/", "~1"));
}

/** Inverse of `pointerToken`: the document key an emitted ref token names. */
function keyOfToken(token: string): string {
  return decodeURIComponent(token).replaceAll("~1", "/").replaceAll("~0", "~");
}

/**
 * Own keys of the component message an operation's message `$ref` leads to
 * (`channel message → component message`), or null when the chain breaks.
 */
function componentMessageKeys(
  document: unknown,
  messageRef: string,
): string[] | null {
  const channelMessage = resolveRef(document, messageRef);
  const inner = isRecord(channelMessage) ? channelMessage["$ref"] : undefined;
  const message =
    typeof inner === "string" ? resolveRef(document, inner) : null;
  return isRecord(message) ? Object.keys(message) : null;
}

/**
 * Identifiers a generated name must avoid: TypeSpec keywords and stdlib
 * type names (a namespace member would shadow `Record`, `Model`, `String`,
 * …), the namespaces the test host imports, the decorators these specs
 * apply, and the identifiers the templates below declare themselves.
 */
const RESERVED = new Set<string>([
  // TypeSpec keywords (reserved and contextual).
  "abstract",
  "accessor",
  "alias",
  "and",
  "any",
  "as",
  "assert",
  "augmentation",
  "bytes",
  "callable",
  "const",
  "constructor",
  "continue",
  "dec",
  "declare",
  "else",
  "enum",
  "exists",
  "extends",
  "extern",
  "false",
  "fn",
  "for",
  "from",
  "if",
  "import",
  "in",
  "infer",
  "interface",
  "is",
  "keyof",
  "known",
  "macro",
  "model",
  "namespace",
  "never",
  "new",
  "null",
  "numeric",
  "of",
  "op",
  "opacity",
  "or",
  "overload",
  "projection",
  "return",
  "satisfies",
  "scalar",
  "spread",
  "string",
  "to",
  "true",
  "union",
  "unknown",
  "update",
  "using",
  "valueof",
  "void",
  "when",
  "while",
  // Stdlib scalars and types.
  "bigint",
  "boolean",
  "decimal",
  "duration",
  "float32",
  "float64",
  "int8",
  "int16",
  "int32",
  "int64",
  "integer",
  "plainDate",
  "plainTime",
  "plainDateTime",
  "offsetDateTime",
  "safeint",
  "uint8",
  "uint16",
  "uint32",
  "uint64",
  "utcDateTime",
  "Array",
  "Map",
  "Model",
  "Object",
  "Record",
  "String",
  // Namespaces the test host imports.
  "AsyncAPI",
  "Reflection",
  "Test",
  "TypeSpec",
  // Decorators the generated specs apply.
  "apiVersion",
  "channel",
  "operationId",
  "publish",
  "server",
  "service",
  "subscribe",
  "useChannelServer",
  // Identifiers the templates below declare themselves.
  "Holder",
  "Lookup",
  "Node",
  "Page",
  "StringMap",
  "Sub",
  "Tree",
  "A",
  "B",
  "K",
  "T",
  "V",
]);

const modelIdentifier = fc
  .stringMatching(/^[A-Z][a-zA-Z0-9]{2,11}$/u)
  .filter((name) => !RESERVED.has(name));

const operationIdentifier = fc
  .stringMatching(/^[a-z][a-zA-Z0-9]{2,11}$/u)
  .filter((name) => !RESERVED.has(name));

// ---------------------------------------------------------------------------
// P9: non-object operation return types
// ---------------------------------------------------------------------------

interface ReturnShape {
  /** Return type; `M` stands for the payload model's generated name. */
  readonly type: string;
  /** Whether the messages emitted for the return type carry a `payload`. */
  readonly carriesPayload: boolean;
}

/** `M` is the only capital letter in the pool, so it is never mistaken. */
const returnShapes: readonly ReturnShape[] = [
  { type: "M[]", carriesPayload: true },
  { type: "string", carriesPayload: true },
  { type: "string[]", carriesPayload: true },
  { type: "Record<string>", carriesPayload: true },
  { type: "[string, int32]", carriesPayload: true },
  { type: "bytes", carriesPayload: true },
  { type: "void", carriesPayload: false },
  { type: "M | string", carriesPayload: true },
  { type: "{ id: string }", carriesPayload: true },
];

interface ReturnShapeSpec {
  readonly model: string;
  readonly opName: string;
  readonly returns: ReturnShape;
}

const returnShapeSpec = fc.record({
  model: modelIdentifier,
  opName: operationIdentifier,
  returns: fc.constantFrom(...returnShapes),
});

function renderReturnShapeSpec(spec: ReturnShapeSpec): string {
  return `
    namespace Test;
    model ${spec.model} { id: string; }
    @channel("events/shapes")
    @publish
    op ${spec.opName}(): ${spec.returns.type.replaceAll("M", spec.model)};
  `;
}

// ---------------------------------------------------------------------------
// P10: keys named like Object.prototype members
// ---------------------------------------------------------------------------

/**
 * The own member names of `Object.prototype`
 * (`Object.getOwnPropertyNames(Object.prototype)`): lookups that hit an
 * inherited member once made the emitter drop exactly these keys.
 */
const PROTOTYPE_MEMBERS: readonly string[] = [
  "constructor",
  "__defineGetter__",
  "__defineSetter__",
  "hasOwnProperty",
  "__lookupGetter__",
  "__lookupSetter__",
  "isPrototypeOf",
  "propertyIsEnumerable",
  "toString",
  "valueOf",
  "__proto__",
  "toLocaleString",
];

const prototypeMember = fc.constantFrom(...PROTOTYPE_MEMBERS);

interface PrototypeSpec {
  /** Payload model; also the message key. */
  readonly model: string;
  /** Channel address; without an id it is also the channel key. */
  readonly address: string;
  /** Channel id; when given it replaces the address as the channel key. */
  readonly channelId: string | null;
  /** `@operationId`; the operation key. */
  readonly operation: string;
  /** Root server name, referenced through `@useChannelServer`. */
  readonly server: string;
}

const prototypeSpec: fc.Arbitrary<PrototypeSpec> = fc
  .record({
    model: prototypeMember,
    address: prototypeMember,
    channelId: fc.option(prototypeMember, { nil: null }),
    operation: prototypeMember,
    server: prototypeMember,
  })
  .filter((spec) => spec.channelId === null || spec.channelId !== spec.address);

function renderPrototypeSpec(spec: PrototypeSpec): string {
  const channelArgs =
    spec.channelId === null
      ? `"${spec.address}"`
      : `"${spec.address}", "${spec.channelId}"`;
  return `
    @server("${spec.server}", #{ url: "broker.example.test", protocol: "mqtt" })
    @service(#{ title: "Keys" })
    @apiVersion("1")
    namespace Keys;

    model ${spec.model} {
      value: string;
    }

    @useChannelServer("${spec.server}")
    @channel(${channelArgs})
    @operationId("${spec.operation}")
    @publish
    op send(): ${spec.model};
  `;
}

// ---------------------------------------------------------------------------
// P11: indexed models and their generic instantiations
// ---------------------------------------------------------------------------

/** Generated model names keyed by a template's placeholder. */
type Names = Readonly<Record<string, string>>;

interface IndexedTemplate {
  /** Placeholders the template declares; each becomes a random model name. */
  readonly slots: readonly string[];
  /** The model declarations. */
  readonly body: (names: Names) => string;
  /** The operation's return type. */
  readonly returns: (names: Names) => string;
  /** Schema names the emitter derives for instantiations by concatenation. */
  readonly derived: (names: Names) => readonly string[];
}

interface IndexedSpec {
  readonly template: IndexedTemplate;
  readonly names: Names;
  readonly opName: string;
}

/** Bodies of `compliance/indexed-models.test.ts`, names made random. */
const indexedTemplates: readonly IndexedTemplate[] = [
  {
    slots: ["Node"],
    body: (n) => `model ${n.Node} { name: string; ...Record<${n.Node}>; }`,
    returns: (n) => n.Node,
    derived: () => [],
  },
  {
    slots: ["A", "B"],
    body: (n) =>
      `model ${n.A} { ...Record<${n.B}>; }\nmodel ${n.B} { ...Record<${n.A}>; }`,
    returns: (n) => n.A,
    derived: () => [],
  },
  {
    slots: ["Node", "Sub"],
    body: (n) =>
      `model ${n.Node} { name: string; ...Record<string>; }\nmodel ${n.Sub} extends ${n.Node} {}`,
    returns: (n) => n.Sub,
    derived: () => [],
  },
  {
    slots: ["Page", "Node", "Holder"],
    body: (n) =>
      `model ${n.Page}<T> { items: T[]; }\nmodel ${n.Node} { name: string; ...Record<${n.Node}>; }\nmodel ${n.Holder} { page: ${n.Page}<${n.Node}>; }`,
    returns: (n) => n.Holder,
    derived: (n) => [`${n.Page}${n.Node}`],
  },
  {
    slots: ["Tree"],
    body: (n) => `model ${n.Tree}<T> { ...Record<${n.Tree}<T>>; }`,
    returns: (n) => `${n.Tree}<int32>`,
    derived: (n) => [`${n.Tree}Int32`],
  },
  {
    slots: ["StringMap", "Holder"],
    body: (n) =>
      `model ${n.StringMap}<T> { ...Record<T>; }\nmodel ${n.Holder} { map: ${n.StringMap}<int32>; }`,
    returns: (n) => `${n.StringMap}<string>`,
    derived: (n) => [`${n.StringMap}Int32`, `${n.StringMap}String`],
  },
  {
    slots: ["Page", "Holder"],
    body: (n) =>
      `model ${n.Page}<T> { items: T[]; }\nmodel ${n.Holder} { page: ${n.Page}<Record<string>>; }`,
    returns: (n) => n.Holder,
    derived: (n) => [`${n.Page}RecordString`],
  },
  {
    slots: ["Lookup", "Holder"],
    body: (n) =>
      `model ${n.Lookup}<K, V> { ...Record<V>; }\nmodel ${n.Holder} { lookup: ${n.Lookup}<string, int32>; }`,
    returns: (n) => n.Holder,
    derived: (n) => [`${n.Lookup}StringInt32`],
  },
  {
    slots: ["Lookup", "Holder"],
    body: (n) =>
      `model ${n.Lookup}<T> { name: string; ...Record<T[]>; }\nmodel ${n.Holder} { lookup: ${n.Lookup}<{ a: string }>; }`,
    returns: (n) => n.Holder,
    derived: () => [],
  },
];

/**
 * The emitter reports `duplicate-schema-name` when a declared model is
 * named like an instantiation (`Holder` called `XInt32` next to `X`), so
 * such name sets are not generated.
 */
function hasNameCollision(spec: IndexedSpec): boolean {
  const all = [
    ...Object.values(spec.names),
    ...spec.template.derived(spec.names),
  ];
  return new Set(all).size !== all.length;
}

const indexedSpec: fc.Arbitrary<IndexedSpec> = fc
  .constantFrom(...indexedTemplates)
  .chain((template) =>
    fc
      .tuple(
        fc.uniqueArray(modelIdentifier, {
          minLength: template.slots.length,
          maxLength: template.slots.length,
        }),
        operationIdentifier,
      )
      .map(([names, opName]) => ({
        template,
        names: Object.fromEntries(
          template.slots.map((slot, index) => [slot, names[index]] as const),
        ),
        opName,
      })),
  )
  .filter((spec) => !hasNameCollision(spec));

function renderIndexedSpec(spec: IndexedSpec): string {
  return `
    namespace Test;
    ${spec.template.body(spec.names)}
    op ${spec.opName}(): ${spec.template.returns(spec.names)};
  `;
}

// ---------------------------------------------------------------------------
// P12: nullable arrays
// ---------------------------------------------------------------------------

interface NullableArraySpec {
  readonly model: string;
  readonly element: (model: string) => string;
  readonly opName: string;
}

const nullableArraySpec: fc.Arbitrary<NullableArraySpec> = fc.record({
  model: modelIdentifier,
  element: fc.constantFrom(
    () => "string",
    () => "int32",
    () => "float32",
    () => "boolean",
    (model) => model,
    () => '"a" | "b"',
    () => "[string, int32]",
    () => "Record<string>",
    (model) => `${model}[]`,
  ),
  opName: operationIdentifier,
});

function renderNullableArraySpec(spec: NullableArraySpec): string {
  const element = spec.element(spec.model);
  return `
    namespace Test;
    model ${spec.model} { id: string; }
    model Holder {
      plain: ${element}[];
      nullable: ${element}[] | null;
    }
    op ${spec.opName}(): Holder;
  `;
}

// ---------------------------------------------------------------------------
// P13: nullable model shapes
// ---------------------------------------------------------------------------

interface ModelShape {
  readonly slots: readonly string[];
  readonly declarations: (names: Names) => string;
  readonly type: (names: Names) => string;
}

const modelShapes: readonly ModelShape[] = [
  {
    slots: ["key", "opt"],
    declarations: () => "",
    type: (n) => `{ ${n.key}: string, ${n.opt}?: int32 }`,
  },
  {
    slots: ["Lookup", "key", "inner"],
    declarations: (n) =>
      `model ${n.Lookup}<T> { ${n.key}: string; ...Record<T>; }`,
    type: (n) => `${n.Lookup}<{ ${n.inner}: string }>`,
  },
  {
    slots: ["Ext", "Item"],
    declarations: (n) =>
      `model ${n.Item} { id: string; }\nmodel ${n.Ext}<T> extends Array<T> {}`,
    type: (n) => `${n.Ext}<${n.Item}>`,
  },
];

function isTypeSlot(slot: string): boolean {
  return /^[A-Z]/u.test(slot);
}

function namesFor(slots: readonly string[]): fc.Arbitrary<Names> {
  const typeSlots = slots.filter(isTypeSlot);
  const fieldSlots = slots.filter((slot) => !isTypeSlot(slot));
  return fc
    .tuple(
      fc.uniqueArray(modelIdentifier, {
        minLength: typeSlots.length,
        maxLength: typeSlots.length,
      }),
      fc.uniqueArray(operationIdentifier, {
        minLength: fieldSlots.length,
        maxLength: fieldSlots.length,
      }),
    )
    .map(([types, fields]) => {
      const names: Record<string, string> = {};
      for (const [index, slot] of typeSlots.entries()) {
        names[slot] = types[index];
      }
      for (const [index, slot] of fieldSlots.entries()) {
        names[slot] = fields[index];
      }
      return names;
    });
}

interface ModelShapeSpec {
  readonly shape: ModelShape;
  readonly names: Names;
  readonly opName: string;
}

const modelShapeSpec: fc.Arbitrary<ModelShapeSpec> = fc
  .constantFrom(...modelShapes)
  .chain((shape) =>
    fc
      .tuple(namesFor(shape.slots), operationIdentifier)
      .map(([names, opName]) => ({ shape, names, opName })),
  );

function renderModelShapeSpec(spec: ModelShapeSpec): string {
  const { shape, names } = spec;
  const type = shape.type(names);
  return `
    namespace Test;
    ${shape.declarations(names)}
    model Holder {
      plain: ${type};
      nullable: ${type} | null;
    }
    op ${spec.opName}(): Holder;
  `;
}

interface ArrayBaseSpec {
  readonly names: Names;
  readonly opName: string;
}

const arrayBaseSpec: fc.Arbitrary<ArrayBaseSpec> = fc
  .tuple(namesFor(["Ext", "Item"]), operationIdentifier)
  .map(([names, opName]) => ({ names, opName }));

function renderArrayBaseSpec(spec: ArrayBaseSpec): string {
  const { Item, Ext } = spec.names;
  return `
    namespace Test;
    model ${Item} { id: string; }
    model ${Ext}<T> extends Array<T> {}
    model Holder {
      array: ${Item}[];
      base: ${Ext}<${Item}>;
    }
    op ${spec.opName}(): Holder;
  `;
}

// ---------------------------------------------------------------------------
// P14: nullable unions
// ---------------------------------------------------------------------------

interface NullableUnionSpec {
  readonly model: string;
  readonly type: (model: string) => string;
  readonly opName: string;
}

const nullableTypes: readonly ((model: string) => string)[] = [
  () => "unknown",
  () => "void",
  () => "null",
  () => "string",
  () => "int32",
  () => "boolean",
  () => "utcDateTime",
  () => "Record<string>",
  (model) => `${model}[]`,
  (model) => model,
];

const nullableUnionSpec: fc.Arbitrary<NullableUnionSpec> = fc.record({
  model: modelIdentifier,
  type: fc.constantFrom(...nullableTypes),
  opName: operationIdentifier,
});

function renderNullableUnionSpec(spec: NullableUnionSpec): string {
  const type = spec.type(spec.model);
  return `
    namespace Test;
    model ${spec.model} { id: string; }
    model Holder {
      plain: ${type};
      nullable: ${type} | null;
      twice: ${type} | ${type};
      nothing: null | null;
      anything: unknown | null;
    }
    op ${spec.opName}(): Holder;
  `;
}

function nullableUnionOf(plain: JsonSchema): JsonSchema {
  if (Object.keys(plain).length === 0) {
    return {};
  }
  if (plain.type === "null") {
    return { type: "null" };
  }
  return { anyOf: [...(plain.anyOf ?? [plain]), { type: "null" }] };
}

describe("property: payload shapes (seed pinned, FC_SEED to reproduce)", () => {
  it("property 9: non-object return types emit a sound document", async () => {
    await property(returnShapeSpec, async (spec) => {
      const source = renderReturnShapeSpec(spec);
      const document = await expectSound(source);

      const operation = ownEntry(document.operations, spec.opName);
      expect(operation, `${source}`).toBeDefined();
      const messageRefs = operation?.messages ?? [];
      expect(messageRefs.length, `${source}`).toBeGreaterThan(0);
      for (const ref of messageRefs) {
        const keys = componentMessageKeys(document, ref.$ref);
        expect(
          keys,
          `${source}\nmessage ${ref.$ref} is unresolved`,
        ).not.toBeNull();
        expect(
          keys !== null &&
            keys.includes("payload") === spec.returns.carriesPayload,
          `${source}\nmessage ${ref.$ref} -> ${keys?.join(", ") ?? "unresolved"}`,
        ).toBe(true);
      }
    });
  }, 60_000);

  it("property 10: keys named like Object.prototype members survive emission", async () => {
    await property(prototypeSpec, async (spec) => {
      const source = renderPrototypeSpec(spec);
      const document = await expectSound(source);
      const channelKey = spec.channelId ?? spec.address;

      // Assertions read own keys only (see ownEntry).
      // Bracket access or `in` reads the inherited member instead.
      // That would hide the bug property 10 guards against.
      expect(Object.keys(document.channels ?? {}), `${source}`).toContain(
        channelKey,
      );
      expect(Object.keys(document.servers ?? {}), `${source}`).toContain(
        spec.server,
      );
      expect(Object.keys(document.operations ?? {}), `${source}`).toContain(
        spec.operation,
      );

      const channel = ownEntry(document.channels, channelKey);
      const messageKeys = Object.keys(channel?.messages ?? {});
      expect(messageKeys, `${source}`).toContain(spec.model);
      expect(
        Object.keys(document.components?.messages ?? {}),
        `${source}`,
      ).toContain(spec.model);

      const prefix = `#/channels/${pointerToken(channelKey)}/messages/`;
      const operation = ownEntry(document.operations, spec.operation);
      const messageRefs = (operation?.messages ?? []).map((ref) => ref.$ref);
      expect(messageRefs.length, `${source}`).toBeGreaterThan(0);
      for (const ref of messageRefs) {
        expect(ref.startsWith(prefix), `${source}\nmessage ref ${ref}`).toBe(
          true,
        );
        expect(messageKeys, `${source}\nmessage ref ${ref}`).toContain(
          keyOfToken(ref.slice(prefix.length)),
        );
      }
    });
  }, 60_000);

  it("property 11: indexed models and their instantiations declare resolvable schemas", async () => {
    await property(indexedSpec, async (spec) => {
      const source = renderIndexedSpec(spec);
      const document = await expectSound(source);
      expect(collectRefs(document).length, `${source}`).toBeGreaterThan(0);
    });
  }, 60_000);

  it("property 12: a nullable array is the array plus null", async () => {
    await property(nullableArraySpec, async (spec) => {
      const source = renderNullableArraySpec(spec);
      const document = await expectSound(source);
      const holder = ownEntry(document.components?.schemas, "Holder");
      const plain = ownEntry(holder?.properties, "plain");
      const nullable = ownEntry(holder?.properties, "nullable");

      expect(
        nullable,
        `${source}\nplain: ${JSON.stringify(plain)}`,
      ).toStrictEqual({
        anyOf: [...(plain?.anyOf ?? [plain]), { type: "null" }],
      });
    });
  }, 60_000);

  it("property 13: a nullable model shape is the shape plus null", async () => {
    await property(modelShapeSpec, async (spec) => {
      const source = renderModelShapeSpec(spec);
      const document = await expectSound(source);
      const holder = ownEntry(document.components?.schemas, "Holder");
      const plain = ownEntry(holder?.properties, "plain");
      const nullable = ownEntry(holder?.properties, "nullable");

      expect(
        nullable,
        `${source}\nplain: ${JSON.stringify(plain)}`,
      ).toStrictEqual({
        anyOf: [...(plain?.anyOf ?? [plain]), { type: "null" }],
      });
    });
    await property(arrayBaseSpec, async (spec) => {
      const source = renderArrayBaseSpec(spec);
      const document = await expectSound(source);
      const holder = ownEntry(document.components?.schemas, "Holder");
      const array = ownEntry(holder?.properties, "array");
      const base = ownEntry(holder?.properties, "base");

      expect(
        resolveRef(document, base?.$ref ?? ""),
        `${source}\narray: ${JSON.stringify(array)}`,
      ).toStrictEqual(array);
    });
  }, 60_000);

  it("property 14: a nullable union is its variants plus null, each written once", async () => {
    await property(nullableUnionSpec, async (spec) => {
      const source = renderNullableUnionSpec(spec);
      const document = await expectSound(source);
      const holder = ownEntry(document.components?.schemas, "Holder");
      const plain = ownEntry(holder?.properties, "plain");
      const nullable = ownEntry(holder?.properties, "nullable");
      const twice = ownEntry(holder?.properties, "twice");
      const nothing = ownEntry(holder?.properties, "nothing");
      const anything = ownEntry(holder?.properties, "anything");
      const note = `\nplain: ${JSON.stringify(plain)}`;

      expect(nullable, `${source}${note}`).toStrictEqual(
        nullableUnionOf(plain ?? {}),
      );
      expect(twice, `${source}${note}`).toStrictEqual(plain);
      expect(nothing, `${source}${note}`).toStrictEqual({ type: "null" });
      expect(anything, `${source}${note}`).toStrictEqual({});
    });
  }, 60_000);
});
