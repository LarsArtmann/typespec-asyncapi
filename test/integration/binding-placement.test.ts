/**
 * Binding Placement Integration Tests
 *
 * Verifies that misplaced @bindings decorators produce compiler warnings
 * through the full TypeSpec compilation pipeline.
 *
 * Placement matrix (AsyncAPI 3.1):
 *   ws:     channel only
 *   kafka:  channel, operation, message
 *   mqtt:   operation, message, server
 *   http:   operation, message
 *   amqp:   channel, operation, message
 */

import { compileAsyncAPISpecRaw } from "../utils/test-helpers";

const LIB_PREFIX = "@lars-artmann/typespec-asyncapi";

function findWarnings(
  diagnostics: readonly { severity: string; code: string }[],
  code: string,
) {
  return diagnostics.filter(
    (d) => d.severity === "warning" && d.code === `${LIB_PREFIX}/${code}`,
  );
}

describe("binding Placement: misplaced warnings", () => {
  it("warns when ws binding is placed on an Operation", async () => {
    const result = await compileAsyncAPISpecRaw(`
      model Event { id: string; }
      @channel("events")
      @publish
      @bindings(#{
        ws: #{
          method: "GET"
        }
      })
      op publishEvent(): Event;
    `);

    const misplaced = findWarnings(result.diagnostics, "misplaced-binding");
    expect(misplaced.length).toBeGreaterThanOrEqual(1);
  });

  it("warns when ws binding is placed on a Model (message)", async () => {
    const result = await compileAsyncAPISpecRaw(`
      @bindings(#{
        ws: #{
          headers: #{
            type: "object"
          }
        }
      })
      model Event {
        id: string;
      }
      @channel("events")
      @publish
      op publishEvent(): Event;
    `);

    const misplaced = findWarnings(result.diagnostics, "misplaced-binding");
    expect(misplaced.length).toBeGreaterThanOrEqual(1);
  });

  it("does NOT flag mqtt channel-config binding on @protocol as misplaced", async () => {
    const result = await compileAsyncAPISpecRaw(`
      model Event { id: string; }
      @channel("events")
      @protocol(#{
        protocol: "mqtt",
        binding: #{
          qos: 1
        }
      })
      @publish
      op publishEvent(): Event;
    `);

    const misplaced = findWarnings(result.diagnostics, "misplaced-binding");
    expect(misplaced).toHaveLength(0);
    expect(
      findWarnings(result.diagnostics, "invalid-binding-field"),
    ).toHaveLength(0);
  });
});

describe("binding Placement: no false positives", () => {
  it("does NOT warn when kafka binding is placed on an Operation", async () => {
    const result = await compileAsyncAPISpecRaw(`
      model Event { id: string; }
      @channel("events")
      @publish
      @bindings(#{
        kafka: #{
          groupId: #{ type: "string" },
          clientId: #{ type: "string" }
        }
      })
      op publishEvent(): Event;
    `);

    const misplaced = findWarnings(result.diagnostics, "misplaced-binding");
    expect(misplaced).toHaveLength(0);
    expect(
      findWarnings(result.diagnostics, "invalid-binding-field"),
    ).toHaveLength(0);
  });

  it("does NOT warn when kafka binding is placed on a Model (message)", async () => {
    const result = await compileAsyncAPISpecRaw(`
      @bindings(#{
        kafka: #{
          key: #{ type: "string" }
        }
      })
      model Event {
        id: string;
      }
      @channel("events")
      @publish
      op publishEvent(): Event;
    `);

    const misplaced = findWarnings(result.diagnostics, "misplaced-binding");
    expect(misplaced).toHaveLength(0);
    expect(
      findWarnings(result.diagnostics, "invalid-binding-field"),
    ).toHaveLength(0);
  });

  it("does NOT warn when amqp binding is placed on an Operation", async () => {
    const result = await compileAsyncAPISpecRaw(`
      model Event { id: string; }
      @channel("events")
      @publish
      @bindings(#{
        amqp: #{
          expiration: 1000
        }
      })
      op publishEvent(): Event;
    `);

    const misplaced = findWarnings(result.diagnostics, "misplaced-binding");
    expect(misplaced).toHaveLength(0);
    expect(
      findWarnings(result.diagnostics, "invalid-binding-field"),
    ).toHaveLength(0);
  });
});
describe("binding field values that take a schema", () => {
  it("warns when a kafka groupId is a plain string", async () => {
    const result = await compileAsyncAPISpecRaw(`
      model Event { id: string; }
      @channel("events")
      @publish
      @bindings(#{
        kafka: #{ groupId: "my-group" }
      })
      op publishEvent(): Event;
    `);

    const fieldIssues = result.diagnostics.filter(
      (d) => d.code === `${LIB_PREFIX}/invalid-binding-field`,
    );
    expect(fieldIssues.map((d) => d.message)).toStrictEqual([
      'Binding field \'groupId\' has invalid value. Received "my-group". Write a schema object with `properties`, `type` or `$ref`, for example #{ type: "object", properties: #{ name: #{ type: "string" } } }.',
    ]);
  });
});
