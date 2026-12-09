import { compileAndValidateOrThrow } from "../utils/schema-validator.js";
import { inlineObject } from "../utils/type-guards.js";

describe("documentation nobody wrote", () => {
  it("emits a server without a description when none was given", async () => {
    const doc = await compileAndValidateOrThrow(`
      @server("broker", #{ url: "broker.example.test", protocol: "mqtt" })
      namespace Demo;
    `);

    const server = inlineObject(doc.servers.broker);
    expect(Object.hasOwn(server, "description")).toBeFalsy();
  });

  it("keeps a server description that was given", async () => {
    const doc = await compileAndValidateOrThrow(`
      @server("broker", #{
        url: "broker.example.test",
        protocol: "mqtt",
        description: "The order broker",
      })
      namespace Demo;
    `);

    const server = inlineObject(doc.servers.broker);
    expect(server.description).toBe("The order broker");
  });

  it("emits a message without a summary when @message has no description", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Demo;

      @channel("events")
      @publish
      op send(): Event;

      @message(#{ title: "Event" })
      model Event {
        id: string;
      }
    `);

    const message = inlineObject(doc.components.messages.Event);
    expect(message.title).toBe("Event");
    expect(Object.hasOwn(message, "summary")).toBeFalsy();
    expect(Object.hasOwn(message, "description")).toBeFalsy();
  });

  it("keeps a message summary that was given as a description", async () => {
    const doc = await compileAndValidateOrThrow(`
      namespace Demo;

      @channel("events")
      @publish
      op send(): Event;

      @message(#{ title: "Event", description: "An event that happened" })
      model Event {
        id: string;
      }
    `);

    const message = inlineObject(doc.components.messages.Event);
    expect(message.summary).toBe("An event that happened");
  });
});
