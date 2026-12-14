import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { heroAsyncAPI, heroTypeSpec } from "../../website/src/data/hero.js";
import {
  highlightTypeSpec,
  highlightYaml,
} from "../../website/src/lib/highlight.js";

const websiteRoot = fileURLToPath(new URL("../../website/", import.meta.url));
const highlightFile = fileURLToPath(
  new URL("../../website/src/lib/highlight.ts", import.meta.url),
);
const heroFile = fileURLToPath(
  new URL("../../website/src/data/hero.ts", import.meta.url),
);
const componentPath = join(
  websiteRoot,
  "src",
  "components",
  "HeroSection.astro",
);
const component = readFileSync(componentPath, "utf8");
const identifier = /^[A-Za-z_$][\w$]*$/u;

interface Pane {
  id: string;
  expression: string;
}

interface Binding {
  imported: string;
  file: string;
}

interface DomElement {
  id: string;
  innerHTML: string;
  textContent: string | null;
  click: () => void;
}

interface DomButton extends DomElement {
  dataset: { copyTarget?: string };
}

interface DomDocument {
  body: { append: (element: DomElement) => void };
  createElement: (tag: string) => DomElement;
  querySelector: (selector: string) => DomElement | null;
  querySelectorAll: (selector: string) => Iterable<DomButton>;
}

interface DomWindow {
  document: DomDocument;
  navigator: { clipboard?: { writeText: (text: string) => Promise<void> } };
  eval: (script: string) => unknown;
  close: () => void;
}

interface Jsdom {
  window: DomWindow;
}

type JsdomConstructor = new (
  html: string,
  options: { runScripts: "outside-only" },
) => Jsdom;

interface CopyResult {
  copied: string[];
  shown: string | null;
  label: string | null;
}

function splitComponent(source: string): { front: string; template: string } {
  const match = /^---\r?\n(?<front>[\s\S]*?)\r?\n---\r?\n/u.exec(source);
  if (match === null) {
    throw new Error("HeroSection.astro has no front matter");
  }
  return {
    front: match.groups?.front ?? "",
    template: source.slice(match[0].length),
  };
}

function panes(template: string): Pane[] {
  return [
    ...template.matchAll(
      /<code\s+(?<attributes>[^>]*?)\s*set:html=\{(?<expression>[^}]*)\}\s*\/>/gu,
    ),
  ].map((match) => ({
    id:
      /\bid="(?<id>[^"]+)"/u.exec(match.groups?.attributes ?? "")?.groups?.id ??
      "",
    expression: (match.groups?.expression ?? "").trim(),
  }));
}

function bindings(front: string): Map<string, Binding> {
  const found = new Map<string, Binding>();
  for (const match of front.matchAll(
    /import\s*\{(?<names>[\s\S]*?)\}\s*from\s*["'](?<source>[^"']+)["']/gu,
  )) {
    for (const entry of (match.groups?.names ?? "").split(",")) {
      const [imported, local] = entry.trim().split(/\s+as\s+/u);
      if (imported === undefined || imported === "") {
        continue;
      }
      found.set(local ?? imported, {
        imported,
        file: resolve(dirname(componentPath), match.groups?.source ?? ""),
      });
    }
  }
  return found;
}

function initializer(front: string, name: string): string {
  if (!identifier.test(name)) {
    return "";
  }
  const match = new RegExp(
    `const\\s+${name}\\s*=\\s*(?<value>[^;]+);`,
    "u",
  ).exec(front);
  return (match?.groups?.value ?? "").replaceAll(/\s+/gu, "");
}

const copyTargets = (template: string): string[] =>
  [...template.matchAll(/data-copy-target="(?<id>[^"]+)"/gu)].map(
    (match) => match.groups?.id ?? "",
  );

function pane(template: string, id: string): Pane {
  const found = panes(template).filter((candidate) => candidate.id === id);
  if (found.length !== 1) {
    throw new Error(
      `expected one code element with id ${id}, found ${found.length}`,
    );
  }
  return found[0] ?? { id, expression: "" };
}

function buttonMarkup(template: string, id: string): string {
  const match = new RegExp(
    `<button[^>]*data-copy-target="${id}"[^>]*>[\\s\\S]*?<\\/button>`,
    "u",
  ).exec(template);
  if (match === null) {
    throw new Error(`expected one copy button for ${id}`);
  }
  return match[0];
}

function copyScript(template: string): string {
  const source =
    /<script\s+is:inline\s+src="(?<source>\/[^"]+)"><\/script>/u.exec(template)
      ?.groups?.source;
  if (source === undefined) {
    throw new Error("expected one inline script tag in the hero");
  }
  const file = join(websiteRoot, "public", source.slice(1));
  if (!existsSync(file)) {
    throw new Error(`missing ${file}`);
  }
  return readFileSync(file, "utf8");
}

function loadJsdom(): JsdomConstructor {
  const requireWebsite = createRequire(join(websiteRoot, "package.json"));
  const loaded = requireWebsite("jsdom") as { JSDOM: JsdomConstructor };
  return loaded.JSDOM;
}

async function copyThroughThePageScript(
  template: string,
  targetId: string,
  markupById: Record<string, string>,
): Promise<CopyResult> {
  const buttons = copyTargets(template)
    .map((id) => buttonMarkup(template, id))
    .join("");
  const dom = new (loadJsdom())(`<!doctype html><body>${buttons}</body>`, {
    runScripts: "outside-only",
  });
  const { window } = dom;
  const copied: string[] = [];
  try {
    for (const id of copyTargets(template)) {
      const code = window.document.createElement("code");
      code.id = id;
      code.innerHTML = markupById[id] ?? "";
      window.document.body.append(code);
    }
    window.navigator.clipboard = {
      writeText: async (text) => {
        copied.push(text);
      },
    };
    window.eval(copyScript(template));
    const button = [
      ...window.document.querySelectorAll("[data-copy-target]"),
    ].find((candidate) => candidate.dataset.copyTarget === targetId);
    if (button === undefined) {
      throw new Error(
        `expected the page script to wire a button for ${targetId}`,
      );
    }
    button.click();
    for (
      let attempt = 0;
      attempt < 100 && button.textContent?.trim() !== "Copied";
      attempt++
    ) {
      await new Promise((resolveTurn) => {
        setTimeout(resolveTurn, 10);
      });
    }
    return {
      copied,
      shown: window.document.querySelector(`#${targetId}`)?.textContent ?? null,
      label: button.textContent,
    };
  } finally {
    window.close();
  }
}

describe("hero copy target", () => {
  const { front, template } = splitComponent(component);

  it("renders each pane from one named expression over the hero fixture", () => {
    expect(copyTargets(template)).toStrictEqual(["hero-tsp", "hero-yaml"]);
    const names = bindings(front);
    const highlightModule = highlightFile.replace(/\.ts$/u, "");
    const heroModule = heroFile.replace(/\.ts$/u, "");

    const input = pane(template, "hero-tsp");
    const output = pane(template, "hero-yaml");
    expect(initializer(front, input.expression)).toBe(
      "highlightTypeSpec(heroTypeSpec)",
    );
    expect(initializer(front, output.expression)).toBe(
      "highlightYaml(heroAsyncAPI)",
    );

    expect(names.get("highlightTypeSpec")).toStrictEqual({
      imported: "highlightTypeSpec",
      file: highlightModule,
    });
    expect(names.get("highlightYaml")).toStrictEqual({
      imported: "highlightYaml",
      file: highlightModule,
    });
    expect(names.get("heroTypeSpec")).toStrictEqual({
      imported: "heroTypeSpec",
      file: heroModule,
    });
    expect(names.get("heroAsyncAPI")).toStrictEqual({
      imported: "heroAsyncAPI",
      file: heroModule,
    });
  });

  it("copies exactly heroAsyncAPI from the element its button targets", async () => {
    const output = pane(template, "hero-yaml");
    expect(initializer(front, output.expression)).toBe(
      "highlightYaml(heroAsyncAPI)",
    );
    const result = await copyThroughThePageScript(template, output.id, {
      "hero-tsp": highlightTypeSpec(heroTypeSpec),
      "hero-yaml": highlightYaml(heroAsyncAPI),
    });
    expect(result.label).toBe("Copied");
    expect(result.shown).toBe(heroAsyncAPI);
    expect(result.copied).toStrictEqual([heroAsyncAPI]);
  });

  it("copies exactly heroTypeSpec from the input pane", async () => {
    const input = pane(template, "hero-tsp");
    expect(initializer(front, input.expression)).toBe(
      "highlightTypeSpec(heroTypeSpec)",
    );
    const result = await copyThroughThePageScript(template, input.id, {
      "hero-tsp": highlightTypeSpec(heroTypeSpec),
      "hero-yaml": highlightYaml(heroAsyncAPI),
    });
    expect(result.label).toBe("Copied");
    expect(result.shown).toBe(heroTypeSpec);
    expect(result.copied).toStrictEqual([heroTypeSpec]);
  });
});
