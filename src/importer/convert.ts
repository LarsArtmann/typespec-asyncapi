import { formatTypeSpec } from "@typespec/compiler";
import { fail, type ImportWarning } from "./diagnostics.js";
import { Graph } from "./graph.js";
import {
  child,
  entries,
  ImportDocument,
  object,
  text,
  type RecordValue,
} from "./input.js";
import { SchemaAdapter } from "./schema-adapter.js";
import { renderServers } from "./servers.js";
import { literal, Names } from "./source.js";

const inlinedSections = [
  "servers",
  "channels",
  "operations",
  "correlationIds",
  "serverVariables",
] as const;

function warnUnusedDefinitions(
  doc: ImportDocument,
  components: RecordValue,
): void {
  for (const section of inlinedSections) {
    const at = child("/components", section);
    for (const [key] of entries(components[section], at)) {
      const path = child(at, key);
      if (!doc.referencedPointers.has(path)) {
        doc.warn(path, "Reusable definition is not used and is not imported.");
      }
    }
  }
}

export async function importAsyncAPI(
  source: string,
  namespace?: string,
): Promise<{
  source: string;
  warnings: readonly ImportWarning[];
}> {
  const doc = new ImportDocument(source);
  const { root } = doc;
  doc.fields(root, "", [
    "asyncapi",
    "info",
    "servers",
    "channels",
    "operations",
    "components",
    "defaultContentType",
  ]);
  const info = object(root.info, "/info");
  const title = text(info.title, "/info/title");
  const version = text(info.version, "/info/version");
  doc.fields(info, "/info", ["title", "version"]);
  const names = new Names();
  const requested = namespace === undefined ? title : text(namespace, "");
  const namespaceName = names.allocate(requested, "Service");
  if (namespaceName !== requested) {
    doc.warn(
      namespace === undefined ? "/info/title" : "",
      `Namespace ${JSON.stringify(requested)} is emitted as ${JSON.stringify(namespaceName)}.`,
      "normalized-value",
    );
  }
  const adapter = new SchemaAdapter(doc, names);
  let contentType: string | undefined;
  if (root.defaultContentType !== undefined) {
    contentType = text(root.defaultContentType, "/defaultContentType");
    if (!/^[\w!#$&^.+-]+\/[\w!#$&^.+-]+(?:\s*;\s*.+)?$/u.test(contentType)) {
      fail("/defaultContentType", "Expected a specific media type.");
    }
  }
  const servers = renderServers(doc);
  const graph = new Graph(doc, adapter, names, servers.paths, contentType);
  const components =
    root.components === undefined ? {} : object(root.components, "/components");
  doc.fields(components, "/components", [
    "schemas",
    "messages",
    "servers",
    "channels",
    "operations",
    "correlationIds",
    "serverVariables",
  ]);
  for (const [key, value] of entries(
    components.schemas,
    "/components/schemas",
  )) {
    adapter.addComponent(key, value);
  }
  const operations = graph.operations();
  graph.warnUnusedMessages(components.messages);
  warnUnusedDefinitions(doc, components);
  const declarations = await adapter.render();
  const service = [
    `@service(#{ title: ${literal(title)} })`,
    `@apiVersion(${literal(version)})`,
  ];
  if (contentType) {
    service.push(`@defaultContentType(${literal(contentType)})`);
  }
  const output = [
    'import "@lars-artmann/typespec-asyncapi";\nusing TypeSpec.AsyncAPI;',
    [...service, ...servers.decorators, `namespace ${namespaceName};`].join(
      "\n",
    ),
    ...declarations,
    ...operations,
  ].join("\n\n");
  return { source: await formatTypeSpec(output), warnings: doc.warnings };
}
