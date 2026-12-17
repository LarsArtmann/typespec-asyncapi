/**
 * Golden Locks: Named Unions, Template Instantiations, Protocol Bindings
 *
 * Golden locks for outputs that previously had no golden file:
 * - `anyOf` over all-Model union variants (a named union without a tag)
 * - Generic instantiation declaration names (`Page<User>` → `PageUser`)
 * - `@protocol`-derived channel/operation bindings across kafka/http/ws
 * - intrinsic and nullable-union schemas, byte against the emitted text
 *
 * The first three are compared after parsing. None of these files has a
 * generator: after an intentional output change, write the emitter's
 * output over the affected `.expected.yaml` and review the diff.
 */

import { compileAsyncAPISpecRaw } from "../utils/test-helpers";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import YAML from "yaml";

function goldenPath(name: string): string {
  return join(import.meta.dirname, `${name}.expected.yaml`);
}

/** Compile a fixture, assert zero errors, and parse the main YAML output. */
async function compileAndParse(
  source: string,
): Promise<Record<string, unknown>> {
  const raw = await compileAsyncAPISpecRaw(source);
  const errors = raw.diagnostics.filter((d) => d.severity === "error");
  expect(errors).toHaveLength(0);

  let output = "";
  for (const [path, content] of raw.outputFiles) {
    if (
      path.includes("asyncapi") &&
      typeof content === "string" &&
      content.startsWith("asyncapi")
    ) {
      output = content;
      break;
    }
  }
  expect(output.length).toBeGreaterThan(0);
  return YAML.parse(output) as Record<string, unknown>;
}

/** Compile a fixture, assert zero errors, and return the main YAML output as written. */
async function compileToYaml(source: string): Promise<string> {
  const raw = await compileAsyncAPISpecRaw(source);
  const errors = raw.diagnostics.filter((d) => d.severity === "error");
  expect(errors).toHaveLength(0);

  for (const [path, content] of raw.outputFiles) {
    if (
      path.includes("asyncapi") &&
      typeof content === "string" &&
      content.startsWith("asyncapi")
    ) {
      return content;
    }
  }
  throw new Error("No AsyncAPI output was emitted");
}

function readGolden(name: string): Record<string, unknown> {
  return YAML.parse(readFileSync(goldenPath(name), "utf8"));
}

const NAMED_UNION_SOURCE = `
namespace Test;

model TextContent {
  body: string;
}

model ImageContent {
  url: string;
  width: int32;
}

model Message {
  content: TextContent | ImageContent;
}

@channel("messages")
op publish(): Message;
`;

const TEMPLATE_INSTANTIATION_SOURCE = `
namespace Test;

model Page<T> {
  items: T[];
  nextLink: string;
}

model User {
  id: string;
  name: string;
}

model Box<T extends string> {
  value: T;
}

@channel("users.page")
op publishUsers(): Page<User>;
`;

const PROTOCOL_BINDINGS_SOURCE = `
@server("kafka-prod", #{
  url: "kafka://broker:9092",
  protocol: "kafka",
})
namespace Test;

model OrderEvent {
  orderId: string;
}

@channel("orders.created")
@protocol(#{ protocol: "kafka", partitions: 3, replicationFactor: 2 })
@publish
op publishOrder(): OrderEvent;

@channel("orders.status")
@protocol(#{ protocol: "http", binding: #{ method: "POST" } })
@publish
op publishStatus(): OrderEvent;

@channel("orders.live")
@protocol(#{
  protocol: "ws",
  queryParams: #{ type: "object", properties: #{ trace: #{ type: "string" } } }
})
@publish
op publishLive(): OrderEvent;
`;

const INTRINSIC_MAPPINGS_SOURCE = `
namespace Test;

enum Level {
  low: 1,
  high: 2,
}

model Reading {
  anything: unknown;
  nothing: null;
  text: string | null;
  count: int32 | null;
  labels: Record<string> | null;
  tags: string[] | null;
  pair: [string, int32] | null;
  level: Level;
}

@channel("readings")
op publishReading(): Reading;
`;

describe("golden locks", () => {
  it("named union emits anyOf over named model refs (golden file)", async () => {
    const actual = await compileAndParse(NAMED_UNION_SOURCE);
    expect(actual).toStrictEqual(readGolden("named-union"));
  });

  it("template instantiation emits framework-named declarations (golden file)", async () => {
    const actual = await compileAndParse(TEMPLATE_INSTANTIATION_SOURCE);
    expect(actual).toStrictEqual(readGolden("template-instantiation"));
  });

  it("@protocol bindings across kafka/http/ws (golden file)", async () => {
    const actual = await compileAndParse(PROTOCOL_BINDINGS_SOURCE);
    expect(actual).toStrictEqual(readGolden("protocol-bindings"));
  });

  it("intrinsics and nullable unions are written as locked (byte-locked)", async () => {
    const actual = await compileToYaml(INTRINSIC_MAPPINGS_SOURCE);
    expect(actual).toBe(readFileSync(goldenPath("intrinsic-mappings"), "utf8"));
  });
});
