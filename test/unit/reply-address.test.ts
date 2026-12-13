import { classifyReplyAddress } from "../../src/decorator-helpers.js";

describe("classifyReplyAddress", () => {
  it.each([
    ["$message.header#/replyTo", "runtime"],
    ["$message.payload#/status", "runtime"],
    ["$message.header#", "runtime"],
    ["$message.header#/a~1b/~0c", "runtime"],
    ["orders/replies", "channel"],
    ["orders/{orderId}/replies", "channel"],
    ["$message.foo", "invalid"],
    ["$message.header", "invalid"],
    ["$message", "invalid"],
    ["$", "invalid"],
    ["$Message.header#/replyTo", "invalid"],
  ])("classifies %s as %s", (address, kind) => {
    expect(classifyReplyAddress(address)).toStrictEqual(
      kind === "runtime"
        ? { kind, location: address }
        : kind === "channel"
          ? { kind, address }
          : undefined,
    );
  });
});
