import { compileAsyncAPIWithoutErrors } from "../utils/test-helpers.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";

describe("spec compliance: keys named like Object.prototype members", () => {
  it("emits a channel, message, server and operation under their names", async () => {
    const doc = await compileAsyncAPIWithoutErrors(`
      @server("constructor", #{ url: "broker.example.test", protocol: "mqtt" })
      @service(#{ title: "Keys" })
      @apiVersion("1")
      namespace Keys;

      model toString {
        value: string;
      }

      @useChannelServer("constructor")
      @channel("valueOf")
      @operationId("hasOwnProperty")
      @publish
      op send(): toString;
    `);

    expect(Object.keys(doc.asyncApiDoc.channels ?? {})).toStrictEqual([
      "valueOf",
    ]);
    expect(
      Object.keys(doc.asyncApiDoc.components?.messages ?? {}),
    ).toStrictEqual(["toString"]);
    expect(Object.keys(doc.asyncApiDoc.servers ?? {})).toStrictEqual([
      "constructor",
    ]);
    expect(Object.keys(doc.asyncApiDoc.operations ?? {})).toStrictEqual([
      "hasOwnProperty",
    ]);
    expect(
      Object.values(doc.asyncApiDoc.channels ?? {}).map(
        (channel) => channel.address,
      ),
    ).toStrictEqual(["valueOf"]);
  });

  it("lists an address parameter named __proto__ without a description", async () => {
    const doc = await compileAndValidateOrThrow(`
      @channel("events/{__proto__}")
      @publish
      op send(): Event;

      model Event { id: string; }
    `);

    const parameters = doc.channels?.["events/{__proto__}"]?.parameters ?? {};
    expect(Object.keys(parameters)).toStrictEqual(["__proto__"]);
    expect(Object.hasOwn(parameters, "__proto__")).toBe(true);
    expect(Reflect.get(parameters, "__proto__")).toStrictEqual({});
  });

  it("synthesizes an undeclared host variable named constructor", async () => {
    const doc = await compileAsyncAPIWithoutErrors(`
      @server("broker", #{
        url: "{constructor}:{port}.example.test",
        protocol: "mqtt",
        variables: #{ port: #{ default: "1883" } },
      })
      @service(#{ title: "Variables" })
      @apiVersion("1")
      namespace Variables;
    `);

    const variables = doc.asyncApiDoc.servers?.broker?.variables ?? {};
    expect(Object.keys(variables).toSorted()).toStrictEqual([
      "constructor",
      "port",
    ]);
    expect(variables.constructor).toStrictEqual({
      description: "Server variable: constructor",
    });
    expect(variables.port).toStrictEqual({ default: "1883" });
  });

  it("resolves reusable servers, traits and security schemes by name", async () => {
    const doc = await compileAsyncAPIWithoutErrors(`
      @reusableServer("constructor", #{
        url: "{region}.example.test",
        protocol: "mqtt",
      })
      @reusableServer("broker", #{ url: "broker.example.test", protocol: "mqtt" })
      @operationTrait("toString", #{ summary: "a trait" })
      @security(#{ name: "valueOf", scheme: #{ type: "http", scheme: "bearer" } })
      @service(#{ title: "Reusable" })
      @apiVersion("1")
      namespace Reusable;

      model Event {
        value: string;
      }

      @useOperationTrait("toString")
      @useChannelServer("constructor")
      @channel("events")
      @publish
      op send(): Event;
    `);

    const components = doc.asyncApiDoc.components ?? {};
    expect(Object.keys(components.servers ?? {}).toSorted()).toStrictEqual([
      "broker",
      "constructor",
    ]);
    expect(Object.keys(components.operationTraits ?? {})).toStrictEqual([
      "toString",
    ]);
    expect(Object.keys(components.securitySchemes ?? {})).toStrictEqual([
      "valueOf",
    ]);
    expect(doc.asyncApiDoc.channels?.events?.servers).toStrictEqual([
      { $ref: "#/components/servers/constructor" },
    ]);
    expect(doc.asyncApiDoc.operations?.send?.traits).toStrictEqual([
      { $ref: "#/components/operationTraits/toString" },
    ]);
  });
});
