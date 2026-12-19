import { cardDescription } from "../../website/src/lib/social-card-text.js";

const mixingTitle = "Mixing with OpenAPI (REST + Events)";
const mixingDescription =
  "Serve REST and event contracts from one TypeSpec program — @typespec/openapi3 owns routed operations, this emitter owns events, and ownership never collides.";

describe("cardDescription", () => {
  it("returns a description that fits unchanged, without an ellipsis", () => {
    const short =
      "Split schemas into individual files with rewritten $ref pointers via split-schemas.";

    expect(cardDescription("Multi-File Output", short)).toBe(short);
  });

  it("keeps four description lines under a one-line title", () => {
    const examples =
      "16 runnable TypeSpec projects covering Kafka, MQTT, WebSocket, reusable components, split schemas, mixed REST/event systems, and an imported AsyncAPI document.";

    expect(cardDescription("Examples", examples)).toBe(examples);
  });

  it("cuts a description that would need a fourth line under a two-line title", () => {
    const cut = cardDescription(mixingTitle, mixingDescription);

    expect(cut.endsWith("…")).toBe(true);
    expect(cut.length).toBeLessThanOrEqual(126);
    expect(mixingDescription.startsWith(cut.slice(0, -1))).toBe(true);
    expect(cut).not.toContain(" collides");
    expect(cut.slice(0, -1).trimEnd()).toBe(cut.slice(0, -1));
  });

  it("cuts a single long word when there is no word boundary", () => {
    const cut = cardDescription(mixingTitle, "x".repeat(300));

    expect(cut).toBe(`${"x".repeat(125)}…`);
  });

  it("answers an empty string for a page without a description", () => {
    expect(cardDescription("Changelog")).toBe("");
    expect(cardDescription("Changelog", "")).toBe("");
  });
});
