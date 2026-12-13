/**
 * Operation parameters are messages and the return type is the reply
 * (issue #332).
 *
 * A parameter that names a `{placeholder}` of the operation's channel
 * address is a channel parameter. Every other parameter is a message
 * parameter: the operation's messages are theirs, and the messages of the
 * return type become the reply. An operation without a message parameter
 * is emitted as before.
 */

import { danglingRefs } from "../utils/ref-integrity.js";
import { compileAndValidateOrThrow } from "../utils/schema-validator.js";
import type { ParsedAsyncAPIDocument } from "../utils/test-helpers.js";
import { inlineObject } from "../utils/type-guards.js";

async function compile(source: string): Promise<ParsedAsyncAPIDocument> {
  const doc = await compileAndValidateOrThrow(source);
  expect(danglingRefs(doc)).toStrictEqual([]);
  return doc;
}

const orderModels = `
  model Order {
    id: string;
  }

  model OrderConfirmation {
    orderId: string;
  }

  model Receipt {
    total: int32;
  }
`;

const eventModels = `
  @discriminator("type")
  model Event {
    type: string;
  }

  model Created extends Event {
    type: "created";
  }

  model Deleted extends Event {
    type: "deleted";
  }
`;

describe("operation with a message parameter", () => {
  it("lists the request as the message and the @reply model once", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @publish
      @reply(OrderConfirmation, "$message.header#/replyTo")
      op placeOrder(order: Order): OrderConfirmation;
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/Order" },
    ]);
    expect(doc.operations.placeOrder.reply).toStrictEqual({
      address: { location: "$message.header#/replyTo" },
      messages: [{ $ref: "#/channels/orders/messages/OrderConfirmation" }],
    });
    expect(Object.keys(doc.channels.orders.messages)).toStrictEqual([
      "Order",
      "OrderConfirmation",
    ]);
  });

  it("sends the reply of the README pattern to the channel its address names", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @publish
      @reply(OrderConfirmation, "orders/replies")
      op placeOrder(order: Order): OrderConfirmation;
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/Order" },
    ]);
    expect(doc.operations.placeOrder.reply).toStrictEqual({
      channel: { $ref: "#/channels/orders~1replies" },
      messages: [
        { $ref: "#/channels/orders~1replies/messages/OrderConfirmation" },
      ],
    });
    expect(Object.keys(doc.channels)).toStrictEqual([
      "orders",
      "orders/replies",
    ]);
  });

  it("lists the return type as the reply when there is no @reply", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @publish
      op placeOrder(order: Order): OrderConfirmation;
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/Order" },
    ]);
    expect(doc.operations.placeOrder.reply).toStrictEqual({
      messages: [{ $ref: "#/channels/orders/messages/OrderConfirmation" }],
    });
    expect(Object.keys(doc.channels.orders.messages)).toStrictEqual([
      "Order",
      "OrderConfirmation",
    ]);
  });

  it("treats the parameter of a @subscribe operation as the message", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @subscribe
      op receiveOrder(order: Order): OrderConfirmation;
    `);

    expect(doc.operations.receiveOrder.action).toBe("receive");
    expect(doc.operations.receiveOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/Order" },
    ]);
    expect(doc.operations.receiveOrder.reply).toStrictEqual({
      messages: [{ $ref: "#/channels/orders/messages/OrderConfirmation" }],
    });
  });

  it.each([
    ["a decorated", '@publish\n@channel("orders")', "orders"],
    ["a channel-only", '@channel("orders")', "orders"],
    ["a bare", "", "placeOrder"],
  ])(
    "resolves the parameters of %s operation",
    async (_label, decorators, channelKey) => {
      const doc = await compile(`
        namespace Demo;
        ${orderModels}
        ${decorators}
        op placeOrder(order: Order): OrderConfirmation;
      `);

      expect(doc.operations.placeOrder.messages).toStrictEqual([
        { $ref: `#/channels/${channelKey}/messages/Order` },
      ]);
      expect(doc.operations.placeOrder.reply).toStrictEqual({
        messages: [
          { $ref: `#/channels/${channelKey}/messages/OrderConfirmation` },
        ],
      });
    },
  );

  it("keeps a channel parameter out of the messages", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders/{orderId}")
      @publish
      op placeOrder(orderId: string, order: Order): Receipt;
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders~1%7BorderId%7D/messages/Order" },
    ]);
    expect(doc.operations.placeOrder.reply).toStrictEqual({
      messages: [{ $ref: "#/channels/orders~1%7BorderId%7D/messages/Receipt" }],
    });
    expect(
      Object.keys(doc.channels["orders/{orderId}"].parameters ?? {}),
    ).toStrictEqual(["orderId"]);
    expect(Object.keys(doc.components.messages).toSorted()).toStrictEqual([
      "Order",
      "Receipt",
    ]);
  });

  it("takes the messages from the parameters when the return type is void", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @publish
      op placeOrder(order: Order, confirmation: OrderConfirmation): void;
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/Order" },
      { $ref: "#/channels/orders/messages/OrderConfirmation" },
    ]);
    expect(doc.operations.placeOrder).not.toHaveProperty("reply");
  });

  it("uses the @reply model as the reply of a void operation", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @publish
      @reply(Receipt, "$message.header#/receiptTo")
      op placeOrder(order: Order): void;
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/Order" },
    ]);
    expect(doc.operations.placeOrder.reply).toStrictEqual({
      address: { location: "$message.header#/receiptTo" },
      messages: [{ $ref: "#/channels/orders/messages/Receipt" }],
    });
  });

  it("keys an inline reply payload by the operation", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @publish
      op placeOrder(order: Order): Receipt[];
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/Order" },
    ]);
    expect(doc.operations.placeOrder.reply).toStrictEqual({
      messages: [{ $ref: "#/channels/orders/messages/placeOrder" }],
    });
    expect(
      inlineObject(doc.components.messages.placeOrder, "placeOrder").payload,
    ).toStrictEqual({
      items: { $ref: "#/components/schemas/Receipt" },
      type: "array",
    });
  });

  it("expands a discriminated base model parameter to one message per variant", async () => {
    const doc = await compile(`
      namespace Demo;
      ${eventModels}
      @channel("events")
      @publish
      op publish(event: Event): void;
    `);

    expect(doc.operations.publish.messages).toStrictEqual([
      { $ref: "#/channels/events/messages/Created" },
      { $ref: "#/channels/events/messages/Deleted" },
    ]);
    expect(
      inlineObject(doc.components.messages.Created, "Created").payload,
    ).toStrictEqual({
      $ref: "#/components/schemas/Created",
    });
  });

  it("keys the parameter's message by the model's @messageId", async () => {
    const doc = await compile(`
      namespace Demo;
      @messageId("order_request")
      model Order {
        id: string;
      }

      @channel("orders")
      @publish
      op placeOrder(order: Order): void;
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/order_request" },
    ]);
    expect(
      inlineObject(doc.components.messages.order_request, "order_request")
        .payload,
    ).toStrictEqual({
      $ref: "#/components/schemas/Order",
    });
  });

  it("lists a message named by two parameters once", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @publish
      op placeOrder(order: Order, again: Order): void;
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/Order" },
    ]);
  });

  it("lists a reply message that @reply and the return type both name once", async () => {
    const doc = await compile(`
      namespace Demo;
      ${eventModels}
      @channel("events")
      @publish
      @reply(Deleted)
      op publish(event: Created): Event;
    `);

    expect(doc.operations.publish.messages).toStrictEqual([
      { $ref: "#/channels/events/messages/Created" },
    ]);
    expect(doc.operations.publish.reply).toStrictEqual({
      messages: [
        { $ref: "#/channels/events/messages/Deleted" },
        { $ref: "#/channels/events/messages/Created" },
      ],
    });
  });
});

describe("inline parameter payloads", () => {
  it.each([
    [
      "an array of scalars",
      "string[]",
      { items: { type: "string" }, type: "array" },
    ],
    ["a scalar", "string", { type: "string" }],
    [
      "an anonymous model",
      "{ street: string; city: string }",
      {
        properties: {
          street: { type: "string" },
          city: { type: "string" },
        },
        required: ["street", "city"],
        type: "object",
      },
    ],
    [
      "a record",
      "Record<string>",
      { additionalProperties: { type: "string" }, type: "object" },
    ],
    [
      "a tuple",
      "[string, int32]",
      {
        items: [{ type: "string" }, { format: "int32", type: "integer" }],
        type: "array",
      },
    ],
  ])(
    "emits a parameter of %s inline, keyed by operation and parameter",
    async (_label, parameterType, payload) => {
      const doc = await compile(`
        namespace Demo;

        @channel("c")
        @publish
        op publish(data: ${parameterType}): void;
      `);

      expect(doc.operations.publish.messages).toStrictEqual([
        { $ref: "#/channels/c/messages/publishData" },
      ]);
      expect(Object.keys(doc.components.messages)).toStrictEqual([
        "publishData",
      ]);
      expect(
        inlineObject(doc.components.messages.publishData, "publishData")
          .payload,
      ).toStrictEqual(payload);
    },
  );

  it("gives each operation's inline parameter message its own key", async () => {
    const doc = await compile(`
      namespace Demo;

      @channel("c")
      @publish
      op publish(data: string[]): void;

      @channel("c")
      @publish
      op emit(data: int32[]): void;
    `);

    expect(Object.keys(doc.components.messages).toSorted()).toStrictEqual([
      "emitData",
      "publishData",
    ]);
    expect(
      inlineObject(doc.components.messages.publishData, "publishData").payload,
    ).toStrictEqual({ items: { type: "string" }, type: "array" });
    expect(
      inlineObject(doc.components.messages.emitData, "emitData").payload,
    ).toStrictEqual({
      items: { format: "int32", type: "integer" },
      type: "array",
    });
    expect(doc.operations.emit.messages).toStrictEqual([
      { $ref: "#/channels/c/messages/emitData" },
    ]);
  });
});

describe("operation without a message parameter", () => {
  it("emits a send operation and a receive operation as before", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @publish
      @reply(OrderConfirmation, "$message.header#/replyTo")
      op placeOrder(): Order;

      @channel("orders")
      @subscribe
      op orderPlaced(): Order;
    `);

    expect(doc.operations.placeOrder).toStrictEqual({
      action: "send",
      channel: { $ref: "#/channels/orders" },
      messages: [{ $ref: "#/channels/orders/messages/Order" }],
      reply: {
        address: { location: "$message.header#/replyTo" },
        messages: [{ $ref: "#/channels/orders/messages/OrderConfirmation" }],
      },
    });
    expect(doc.operations.orderPlaced).toStrictEqual({
      action: "receive",
      channel: { $ref: "#/channels/orders" },
      messages: [{ $ref: "#/channels/orders/messages/Order" }],
    });
  });

  it("keeps the message of an explicit @publish(Message) decorator", async () => {
    const doc = await compile(`
      namespace Demo;
      ${orderModels}
      @channel("orders")
      @publish(Receipt)
      op placeOrder(order: Order): OrderConfirmation;
    `);

    expect(doc.operations.placeOrder.messages).toStrictEqual([
      { $ref: "#/channels/orders/messages/Receipt" },
    ]);
    expect(doc.operations.placeOrder).not.toHaveProperty("reply");
    expect(Object.keys(doc.components.messages)).toStrictEqual(["Receipt"]);
  });
});
