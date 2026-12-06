/**
 * Operation metadata must survive `@operationId` (issue #312).
 *
 * Renaming an operation with `@operationId` must not drop the summary,
 * tags, traits, security, externalDocs, or reply that its decorators
 * attach; the metadata belongs to the operation, not to its name.
 */

import type { OperationObject } from "../../src/domain/models/asyncapi-document.js";
import { inlineObject } from "../utils/type-guards.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";

function decoratedSpec(operationId?: string): string {
  const operationIdDecorator = operationId
    ? `@operationId("${operationId}")`
    : "";
  return `
    @operationTrait("audited", #{ summary: "Audited operation" })
    @security(#{ name: "jwt", scheme: #{ type: "http", scheme: "bearer" } })
    namespace Demo;

    model OrderPlaced {
      orderId: string;
    }

    model PaymentReceipt {
      receiptId: string;
    }

    @channel("orders")
    @publish
    ${operationIdDecorator}
    @doc("Places an order")
    @summary("Place an order")
    @tags(#["orders"])
    @useOperationTrait("audited")
    @operationSecurity(#{ name: "jwt" })
    @externalDocs("https://example.com/orders")
    @reply(PaymentReceipt, "$message.header#/replyTo")
    op placeOrder(): OrderPlaced;
  `;
}

function expectFullMetadata(operation: OperationObject | undefined): void {
  expect(operation?.summary).toBe("Place an order");
  expect(operation?.description).toBe("Places an order");
  expect(operation?.tags).toStrictEqual([{ name: "orders" }]);
  expect(operation?.traits).toStrictEqual([
    { $ref: "#/components/operationTraits/audited" },
  ]);
  expect(operation?.security).toStrictEqual([
    { $ref: "#/components/securitySchemes/jwt" },
  ]);
  expect(operation?.externalDocs).toStrictEqual({
    url: "https://example.com/orders",
  });
  expect(operation?.reply?.messages).toStrictEqual([
    { $ref: "#/channels/orders/messages/PaymentReceipt" },
  ]);
  expect(operation?.reply?.address).toStrictEqual({
    location: "$message.header#/replyTo",
  });
}

describe("operation metadata with @operationId", () => {
  it("keeps every decorator on an operation without @operationId", async () => {
    const doc = await compileAndValidateOrThrow(decoratedSpec());

    expect(doc.operations.placeOrder).toBeDefined();
    expectFullMetadata(doc.operations.placeOrder);
  });

  it("keeps every decorator when @operationId differs from the declaration name", async () => {
    const doc = await compileAndValidateOrThrow(decoratedSpec("orders.place"));

    expectFullMetadata(doc.operations["orders.place"]);
    expect(doc.operations.placeOrder).toBeUndefined();
  });

  it("keeps @summary and @tags on a bare operation with @operationId", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Demo;

      model Ping {
        seq: int32;
      }

      @operationId("ping.renamed")
      @summary("Ping")
      @tags(#["health"])
      op ping(): Ping;
    `);

    expect(doc.operations["ping.renamed"]?.summary).toBe("Ping");
    expect(doc.operations["ping.renamed"]?.tags).toStrictEqual([
      { name: "health" },
    ]);
  });

  it("keeps @protocol operation bindings when @operationId differs", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Demo;

      model Event {
        id: string;
      }

      @channel("events")
      @operationId("events.publish")
      @protocol(#{ protocol: "kafka", consumerGroup: "order-service" })
      op publish(): Event;
    `);

    const bindings = inlineObject(
      doc.operations["events.publish"]?.bindings,
      "bindings",
    );
    expect(bindings.kafka.groupId).toStrictEqual({
      type: "string",
      const: "order-service",
    });
  });
});
