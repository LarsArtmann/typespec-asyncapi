/**
 * AsyncAPI 3.1.0 Spec Compliance: Operation Reply
 *
 * Validates that @reply decorator produces valid operation reply objects
 * that conform to the AsyncAPI 3.1.0 specification.
 */

import { danglingRefs } from "../utils/ref-integrity.js";
import { resolveRef } from "../utils/ref-utils.js";
import {
  compileAndValidateOrThrow,
  validateAsyncAPIDocument,
} from "../utils/schema-validator.js";
import { compileAsyncAPI, compileAsyncAPIWithoutErrors } from "../utils/test-helpers.js";

describe("spec Compliance: Operation Reply", () => {
  it("emits reply with message reference", async () => {
    const doc = await compileAndValidateOrThrow(`
      model Request { id: string; }
      model Response { status: string; }

      @channel("requests")
      @publish
      @reply(Response)
      op sendRequest(): Request;
    `);

    const op = doc.operations?.sendRequest;
    expect(op).toBeDefined();
    const reply = op?.reply;
    expect(reply).toBeDefined();
    expect(reply?.messages).toBeDefined();
    expect(reply?.messages).toHaveLength(1);
    expect(reply?.messages?.[0].$ref).toContain("Response");
  });

  it("emits reply with address when provided", async () => {
    const doc = await compileAndValidateOrThrow(`
      model Request { id: string; }
      model Response { status: string; }

      @channel("requests")
      @publish
      @reply(Response, "$message.header#/replyTo")
      op sendRequest(): Request;
    `);

    const reply = doc.operations?.sendRequest?.reply;
    expect(reply?.address).toBeDefined();
    expect(reply?.address).toHaveProperty(
      "location",
      "$message.header#/replyTo",
    );
  });

  it("registers reply message in components.messages", async () => {
    const doc = await compileAndValidateOrThrow(`
      model Request { id: string; }
      model Response { status: string; }

      @channel("requests")
      @publish
      @reply(Response)
      op sendRequest(): Request;
    `);

    expect(doc.components?.messages?.Response).toBeDefined();
  });

  it("registers reply message schema in components.schemas", async () => {
    const doc = await compileAndValidateOrThrow(`
      model Request { id: string; }
      model Response { status: string; }

      @channel("requests")
      @publish
      @reply(Response)
      op sendRequest(): Request;
    `);

    expect(doc.components?.schemas?.Response).toBeDefined();
  });
});

describe("spec Compliance: Operation Reply Address", () => {
  const models = `
    model Order {
      id: string;
    }

    model Receipt {
      total: int32;
    }
  `;

  const replying = (address: string): string => `
    namespace Demo;
    ${models}
    @channel("orders")
    @publish
    @reply(Receipt, "${address}")
    op placeOrder(order: Order): void;
  `;

  it("routes a channel address to a reply channel that carries the messages", async () => {
    const doc = await compileAndValidateOrThrow(replying("orders/receipts"));

    expect(doc.operations.placeOrder.reply).toStrictEqual({
      channel: { $ref: "#/channels/orders~1receipts" },
      messages: [
        { $ref: "#/channels/orders~1receipts/messages/Receipt" },
      ],
    });
    expect(doc.channels["orders/receipts"]).toStrictEqual({
      address: "orders/receipts",
      messages: { Receipt: { $ref: "#/components/messages/Receipt" } },
    });
    expect(resolveRef(doc, "#/channels/orders~1receipts")).toStrictEqual(
      doc.channels["orders/receipts"],
    );
    expect(danglingRefs(doc)).toStrictEqual([]);
  });

  it("reuses a channel that has the address, whatever its key", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Demo;
      ${models}
      @channel("orders")
      @publish
      @reply(Receipt, "orders/receipts")
      op placeOrder(order: Order): void;

      @channel("orders/receipts", "receipts")
      @subscribe
      op receiveReceipt(): Receipt;
    `);

    expect(doc.operations.placeOrder.reply).toStrictEqual({
      channel: { $ref: "#/channels/receipts" },
      messages: [{ $ref: "#/channels/receipts/messages/Receipt" }],
    });
    expect(Object.keys(doc.channels).toSorted()).toStrictEqual([
      "orders",
      "receipts",
    ]);
    expect(danglingRefs(doc)).toStrictEqual([]);
  });

  it("reuses the operation's own channel when the reply goes there", async () => {
    const doc = await compileAndValidateOrThrow(replying("orders"));

    expect(doc.operations.placeOrder.reply).toStrictEqual({
      channel: { $ref: "#/channels/orders" },
      messages: [{ $ref: "#/channels/orders/messages/Receipt" }],
    });
    expect(Object.keys(doc.channels)).toStrictEqual(["orders"]);
  });

  it("keeps a runtime expression as the address location", async () => {
    const doc = await compileAndValidateOrThrow(
      replying("$message.header#/receiptTo"),
    );

    expect(doc.operations.placeOrder.reply).toStrictEqual({
      address: { location: "$message.header#/receiptTo" },
      messages: [{ $ref: "#/channels/orders/messages/Receipt" }],
    });
  });

  it("reports an address that starts with $ but is no runtime expression", async () => {
    const { diagnostics } = await compileAsyncAPI(replying("$message.foo"));

    expect(
      diagnostics
        .filter(
          (diagnostic) =>
            diagnostic.code ===
            "@lars-artmann/typespec-asyncapi/invalid-reply-address",
        )
        .map((diagnostic) => ({
          message: diagnostic.message,
          severity: diagnostic.severity,
        })),
    ).toStrictEqual([
      {
        message:
          "@reply address '$message.foo' starts with '$' but is not a runtime expression. Use a runtime expression such as '$message.header#/replyTo', or the address of the channel the reply goes to. The reply is emitted without an address.",
        severity: "error",
      },
    ]);
  });

  it("emits the reply without an address when its address is invalid", async () => {
    const { asyncApiDoc: doc } = await compileAsyncAPIWithoutErrors(
      replying("$message.foo").replace(
        "    @reply(",
        '    #suppress "@lars-artmann/typespec-asyncapi/invalid-reply-address" "test"\n    @reply(',
      ),
    );

    validateAsyncAPIDocument(doc);
    expect(doc.operations?.placeOrder?.reply).toStrictEqual({
      messages: [{ $ref: "#/channels/orders/messages/Receipt" }],
    });
    expect(Object.keys(doc.channels)).toStrictEqual(["orders"]);
    expect(danglingRefs(doc)).toStrictEqual([]);
  });
});
