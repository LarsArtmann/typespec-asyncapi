// TypeSpec AsyncAPI Library Definition - Core decorator infrastructure
// Following exact @typespec/http library pattern for compatibility

import "../dist/src/tsp-index.js";

using TypeSpec.Reflection;

namespace TypeSpec.AsyncAPI;

/**
 * Specify the channel address/path for a message operation
 * @param address The channel address (e.g., "user.events" or "orders/{orderId}")
 * @param id Optional channel identifier; defaults to the address
 */
extern dec channel(target: Operation, address: valueof string, id?: valueof string);

/**
 * Apply message metadata to a model representing an AsyncAPI message
 * @param config Message configuration object:
 *   - `title`: Message display name (also becomes `name`)
 *   - `description`: Human-readable summary
 *   - `contentType`: e.g., `"application/json"`, `"application/avro"`
 *   - `schemaFormat`: e.g., `"application/schema+json"`,
 *     `"application/vnd.apache.avro+json"`, `"application/vnd.google.protobuf"`.
 *     When non-JSON, the payload reference points to an external schema.
 *   - `examples`: Array of `{name?, summary?, headers?, payload?}` example objects
 */
extern dec message(target: Model, config: {} | valueof Record<unknown>);

/**
 * Define protocol-specific binding configuration
 * @param config Protocol binding configuration object
 */
extern dec protocol(target: Operation | Model, config: {} | valueof Record<unknown>);

/**
 * Apply security scheme information. When applied to a Namespace, registers
 * a `SecurityScheme` in `components.securitySchemes`. When applied to an
 * Operation, also registers the scheme so it can be referenced via
 * `@operationSecurity`.
 *
 * @param config Security configuration: `{name, scheme}` where `scheme` is
 *               the SecurityScheme object.
 */
extern dec security(target: Operation | Namespace, config: {} | valueof Record<unknown>);

/**
 * Apply a Security Requirement (a reference to an existing
 * `components.securitySchemes` entry) to an operation. The named scheme
 * must be defined elsewhere via `@security`. The requirement can include
 * optional OAuth2 scopes.
 *
 * @param config Security requirement: `{name, scopes?}`.
 */
extern dec operationSecurity(target: Operation, config: {} | valueof Record<unknown>);

/**
 * Define server configuration
 * @param name Server name (used as key in AsyncAPI servers object)
 * @param config Server configuration: `url`, `protocol`, optional `protocolVersion`,
 *               `pathname`, `description`, `variables` (map of var name to
 *               `{enum?, default?, description?, examples?}` or to the string
 *               or number that is its default), and `security`
 *               (array of Security Requirement Objects)
 *
 * Escape hatch: a server with the `http` or `https` protocol marks the
 * operations in its namespace as intentional AsyncAPI-over-HTTP channels
 * (e.g. webhooks delivered over REST). In mixed programs that also load
 * `@typespec/http`, such operations are exempt from the
 * `event-op-in-service-namespace` warning because the REST routing is
 * deliberate, not a leak.
 */
extern dec server(target: Namespace, name: valueof string, config: valueof Record<unknown>);

/**
 * Mark an operation as a publish operation (sends messages to the channel)
 * @param config Optional message configuration
 */
extern dec publish(target: Operation, config?: Model);

/**
 * Mark an operation as a subscribe operation (receives messages from the channel)
 */
extern dec subscribe(target: Operation);

/**
 * Apply tags metadata for categorization
 * @param value Array of tag strings or tag objects (with name, description, externalDocs)
 * Examples:
 *   @tags(#["user", "events"])                                    // simple strings
 *   @tags(#[#{ name: "user", description: "User operations" }])   // rich objects
 *   @tags(#["events", #{ name: "kafka", externalDocs: #{ url: "https://kafka.apache.org" } }]) // mixed
 */
extern dec tags(target: Model | Operation | Namespace, value: valueof (string | Record<unknown>)[]);

/**
 * Specify correlation ID configuration
 * @param location Location of the correlation ID (e.g., "$message.header#/correlationId")
 *
 * Decorate a Model to set its message correlationId, or an Operation to
 * apply it to every message that operation references (explicit model-level
 * correlationIds win).
 */
extern dec correlationId(target: Model | Operation, location: valueof string);

/**
 * Reference external documentation for a message, operation, or the whole
 * document (namespace target)
 * @param url Absolute URL of the external documentation
 * @param description Optional description of the linked documentation
 */
extern dec externalDocs(target: Model | Operation | Namespace, url: valueof string, description?: valueof string);

/**
 * Define protocol bindings (generic)
 * @param value Bindings configuration object
 */
extern dec bindings(target: Operation | Model | Namespace, value: {} | valueof Record<unknown>);

/**
 * Specify the default content type for all messages in the document
 * @param contentType The default content type (e.g., "application/json")
 */
extern dec defaultContentType(target: Namespace, contentType: valueof string);

/**
 * Define the reply for a request-reply operation: its model is the first reply message and the messages of the return type follow when an operation parameter is the message; the address is a runtime expression such as "$message.header#/replyTo" or the address of the channel the reply goes to
 * @param replyModel The model representing the reply message payload
 * @param address Where the reply goes: a runtime expression (e.g., "$message.header#/replyTo") that becomes the reply address, or the address of the channel the reply goes to
 */
extern dec reply(target: Operation, replyModel: Model, address?: valueof string);

/**
 * Define message header
 * @param name Header name
 * @param value Header value or configuration
 */
extern dec header(target: Model | ModelProperty, name: valueof string, value: valueof string | Model);

/**
 * Override the auto-generated operation name in the AsyncAPI document
 * @param id The custom operation identifier
 */
extern dec operationId(target: Operation, id: valueof string);

/**
 * Override the auto-generated message name in the AsyncAPI document
 * @param id The custom message identifier
 */
extern dec messageId(target: Model, id: valueof string);

/**
 * Set the API version for the AsyncAPI document's info.version field
 * @param version The version string (e.g., "2.1.0")
 */
extern dec apiVersion(target: Namespace, version: valueof string);

/**
 * Attach an arbitrary JSON Schema keyword to a schema. Repeatable; later
 * applications with the same key win. Applied inline and as a $ref sibling.
 * @param key The JSON Schema keyword (e.g. "x-custom-flag", "multipleOf")
 * @param value The keyword value (any JSON value)
 */
extern dec jsonSchemaExtension(
  target: Model | ModelProperty | Union | Enum | Scalar,
  key: valueof string,
  value: valueof unknown
);

/**
 * Attach a specification extension to an AsyncAPI object. Namespaces extend
 * the document root, Operations extend the operation object, Models extend
 * the message object. Repeatable; the key must start with "x-".
 * @param key The extension key (must start with "x-", e.g. "x-internal-id")
 * @param value The extension value (any JSON value)
 */
extern dec extension(
  target: Namespace | Operation | Model,
  key: valueof string,
  value: valueof unknown
);

/**
 * Define a reusable operation trait
 * @param name Trait name (used as key in components.operationTraits)
 * @param config Trait configuration (description, summary, title)
 */
extern dec operationTrait(target: Namespace, name: valueof string, config: {} | valueof Record<unknown>);

/**
 * Define a reusable message trait
 * @param name Trait name (used as key in components.messageTraits)
 * @param config Trait configuration (contentType, description, title)
 */
extern dec messageTrait(target: Namespace, name: valueof string, config: {} | valueof Record<unknown>);

/**
 * Reference an operation trait by name on an operation
 * @param name The trait name defined via @operationTrait
 */
extern dec useOperationTrait(target: Operation, name: valueof string);

/**
 * Reference a message trait by name on a model
 * @param name The trait name defined via @messageTrait
 */
extern dec useMessageTrait(target: Model, name: valueof string);

/**
 * Define a reusable channel parameter
 * @param name Parameter name (used as key in components.parameters)
 * @param config Parameter configuration (description, location, enum, default, examples)
 */
extern dec parameter(target: Namespace, name: valueof string, config: {} | valueof Record<unknown>);

/**
 * Define a reusable correlation ID
 * @param name Correlation ID name (used as key in components.correlationIds)
 * @param location Location path (e.g., "$message.header#/correlationId")
 */
extern dec reusableCorrelationId(target: Namespace, name: valueof string, location: valueof string);

/**
 * Define a reusable server in `components.servers`
 * @param name Server name (used as key in components.servers)
 * @param config Server configuration object (`#{ url, protocol, ... }`) — same fields as `@server`
 */
extern dec reusableServer(target: Namespace, name: valueof string, config: valueof Record<unknown>);

/**
 * Reference a reusable correlation ID by name on a model
 * @param name The correlation ID name defined via @reusableCorrelationId
 */
extern dec useCorrelationId(target: Model, name: valueof string);

/**
 * Define a reusable protocol binding
 * @param name Binding name (used as key in components.*Bindings)
 * @param config Binding configuration keyed by protocol
 */
extern dec reusableBinding(target: Namespace, name: valueof string, config: {} | valueof Record<unknown>);

/**
 * Reference a reusable binding by name on an operation, model, or namespace (server bindings)
 * @param name The binding name defined via @reusableBinding
 */
extern dec useBinding(target: Operation | Model | Namespace, name: valueof string);

/**
 * Apply a reusable binding to an operation's channel (populates components.channelBindings)
 * @param name The binding name defined via @reusableBinding
 */
extern dec useChannelBinding(target: Operation, name: valueof string);

/**
 * Reference a server by name on an operation's channel.
 * Populates the channel's `servers` field with `$ref` pointers to `components.servers[name]`.
 * The named server must be defined via `@server` on the namespace.
 * @param name The server name defined via @server
 */
extern dec useChannelServer(target: Operation, name: valueof string);

/**
 * Emitter options for `@lars-artmann/typespec-asyncapi`.
 *
 * Configure via tspconfig.yaml:
 * ```yaml
 * emit:
 *   - "@lars-artmann/typespec-asyncapi"
 * options:
 *   "@lars-artmann/typespec-asyncapi":
 *     output-file: "asyncapi"
 *     file-type: "yaml"
 * ```
 */
model EmitterOptions {
  /** Output file name without extension (default: "asyncapi") */
  "output-file"?: string;

  /** Output format: "yaml" or "json" (default: "yaml") */
  "file-type"?: "yaml" | "json";

  /** Document title (default: "Generated API") */
  title?: string;

  /** Document version, written to info.version (default: "1.0.0"). Quote it in tspconfig.yaml: an unquoted 1.10 is read as the number 1.1 */
  version?: string;

  /** Document description (takes precedence over the service namespace @doc) */
  description?: string;

  /** Contact information: name, email, url */
  contact?: { name?: string; email?: string; url?: string };

  /** License information: name (required), url */
  license?: { name: string; url?: string };

  /** URL to the Terms of Service */
  termsOfService?: string;

  /** External documentation: url (required), description */
  externalDocs?: { url: string; description?: string };

  /** Unique document identifier (AsyncAPI root `id`, e.g. a URN) */
  "asyncapi-id"?: string;

  /** Split schemas into individual files under schemas/ (default: false) */
  "split-schemas"?: boolean;
}
