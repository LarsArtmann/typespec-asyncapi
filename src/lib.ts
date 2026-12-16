import { createTypeSpecLibrary, paramMessage } from "@typespec/compiler";

export const $lib = createTypeSpecLibrary({
  diagnostics: {
    "invalid-binding-version": {
      messages: {
        default: paramMessage`Binding version '${"version"}' is not valid for protocol '${"protocol"}'. Valid versions: ${"validVersions"}.`,
      },
      severity: "warning",
    },
    "invalid-bindings-config": {
      messages: {
        default: paramMessage`Protocol bindings missing for '${"targetKind"}'. Use @bindings with configuration object.`,
      },
      severity: "error",
    },
    "invalid-correlationId-config": {
      messages: {
        default: paramMessage`Correlation ID location missing for model '${"modelName"}'. Use @correlationId with location path.`,
      },
      severity: "error",
    },
    "invalid-operation-correlationId-config": {
      messages: {
        default: paramMessage`Correlation ID location missing for operation '${"operationName"}'. Use @correlationId with location path.`,
      },
      severity: "error",
    },
    "invalid-external-docs-config": {
      messages: {
        default: paramMessage`External docs url '${"url"}' is not a valid absolute URI. Provide a full URL (e.g. "https://example.com/docs").`,
      },
      severity: "warning",
    },
    "invalid-header-config": {
      messages: {
        default: paramMessage`Header name missing for '${"targetKind"}'. Use @header with name and value.`,
      },
      severity: "error",
    },
    "invalid-message-config": {
      messages: {
        default: paramMessage`Message model '${"modelName"}' missing configuration. Use @message with configuration object.`,
      },
      severity: "error",
    },
    "invalid-protocol-config": {
      messages: {
        default: paramMessage`Protocol configuration missing for '${"targetKind"}'. Use @protocol with configuration object.`,
      },
      severity: "error",
    },
    "invalid-security-config": {
      messages: {
        default: paramMessage`Security configuration missing for '${"targetKind"}'. Use @security with configuration object.`,
      },
      severity: "error",
    },
    "invalid-security-scheme-type": {
      messages: {
        default: paramMessage`Unsupported security scheme type '${"schemeType"}'. Valid types: ${"validTypes"}.`,
      },
      severity: "error",
    },
    "invalid-server-config": {
      messages: {
        default: paramMessage`Server '${"serverName"}' configuration is missing. Must include url and protocol.`,
      },
      severity: "error",
    },
    "invalid-server-url": {
      messages: {
        default: paramMessage`Server URL '${"url"}' is not valid. URL must not be empty or contain spaces/control characters.`,
      },
      severity: "error",
    },
    "invalid-tags-config": {
      messages: {
        default:
          "Tags configuration missing or invalid. Use @tags with string array.",
        "non-string": "All tags must be strings.",
      },
      severity: "error",
    },
    "misplaced-binding": {
      messages: {
        default: paramMessage`Binding protocol '${"protocol"}' is not defined for ${"targetKind"} bindings in the AsyncAPI specification. Valid placements: ${"validPlacements"}.`,
      },
      severity: "warning",
    },
    "missing-channel-path": {
      messages: {
        default: paramMessage`Operation '${"operationName"}' missing @channel decorator path.`,
        blank: paramMessage`Operation '${"operationName"}' has a @channel address of whitespace only. Give the channel a real address.`,
      },
      severity: "error",
    },
    "invalid-channel-id": {
      messages: {
        default: paramMessage`@channel on operation '${"operationName"}' must use a non-empty channel ID.`,
        "control-character": paramMessage`@channel on operation '${"operationName"}' has a control character (${"codePoint"}) in its ${"field"}. Remove it: the ${"field"} becomes a channel key in the document.`,
      },
      severity: "error",
    },
    "conflicting-channel-address": {
      messages: {
        default: paramMessage`Channel ID '${"channelId"}' is used for different addresses: '${"firstAddress"}' and '${"secondAddress"}'. Use a different ID for each address.`,
      },
      severity: "error",
    },
    "schema-generation-failed": {
      messages: {
        default: paramMessage`Schema generation failed: ${"error"}.`,
      },
      severity: "warning",
    },
    "duplicate-schema-name": {
      messages: {
        default: paramMessage`Two schemas resolve to the same name '${"name"}' (e.g. a model named 'PageUser' colliding with a template instantiation 'Page<User>'). Rename one of them; the last declaration wins in the output.`,
      },
      severity: "warning",
    },
    "invalid-json-schema-extension-key": {
      messages: {
        default: paramMessage`Invalid @jsonSchemaExtension key '${"key"}': must be a non-empty string matching /^[A-Za-z_][A-Za-z0-9_.-]*$/. The extension was skipped.`,
      },
      severity: "warning",
    },
    "invalid-extension-key": {
      messages: {
        default: paramMessage`Invalid @extension key '${"key"}': AsyncAPI specification extension keys must start with "x-". The extension was skipped.`,
      },
      severity: "warning",
    },
    "server-protocol-required": {
      messages: {
        default: "Server protocol is required.",
      },
      severity: "error",
    },
    "server-target-invalid": {
      messages: {
        default: "@server can only be applied to namespaces.",
      },
      severity: "error",
    },
    "server-url-required": {
      messages: {
        default: "Server URL is required.",
      },
      severity: "error",
    },
    "unknown-binding-protocol": {
      messages: {
        default: paramMessage`Binding key '${"protocol"}' is not a recognized AsyncAPI protocol. Valid protocols: ${"validProtocols"}.`,
      },
      severity: "warning",
    },
    "unsupported-protocol": {
      messages: {
        default: paramMessage`Protocol '${"protocol"}' is not supported. Supported protocols: ${"validProtocols"}.`,
      },
      severity: "error",
    },
    "invalid-operation-id": {
      messages: {
        default: paramMessage`@operationId on operation '${"operationName"}' must be a non-empty string.`,
      },
      severity: "error",
    },
    "invalid-message-id": {
      messages: {
        default: paramMessage`@messageId on model '${"modelName"}' must be a non-empty string.`,
      },
      severity: "error",
    },
    "invalid-binding-field": {
      messages: {
        default: paramMessage`Binding field '${"field"}' has invalid value. ${"detail"}`,
      },
      severity: "warning",
    },
    "invalid-trait-config": {
      messages: {
        default: paramMessage`Trait name missing or invalid for '${"traitName"}'. Use @operationTrait or @messageTrait with a name and configuration object.`,
      },
      severity: "error",
    },
    "invalid-parameter-config": {
      messages: {
        default: paramMessage`Parameter name missing or invalid for '${"parameterName"}'. Use @parameter with a name and configuration object.`,
      },
      severity: "error",
    },
    "invalid-parameter-location": {
      messages: {
        default: paramMessage`Parameter location '${"location"}' should be a runtime expression starting with '$message.' and containing a '#' JSON pointer (e.g., '$message.header#/correlationId').`,
      },
      severity: "warning",
    },
    "invalid-channel-server-config": {
      messages: {
        default: paramMessage`@channelServer requires a non-empty server name string.`,
      },
      severity: "error",
    },
    "invalid-default-content-type": {
      messages: {
        default: paramMessage`@defaultContentType value '${"contentType"}' is not a valid MIME type (expected e.g. 'application/json').`,
      },
      severity: "warning",
    },
    "conflicting-default-content-type": {
      messages: {
        default: paramMessage`Multiple @defaultContentType values found; using '${"contentType"}' and ignoring '${"ignoredContentType"}'.`,
      },
      severity: "warning",
    },
    "conflicting-api-version": {
      messages: {
        default: paramMessage`Multiple @apiVersion values found; using '${"version"}' and ignoring '${"ignoredVersion"}'.`,
      },
      severity: "warning",
    },
    "protocol-model-fields-unplaced": {
      messages: {
        default: paramMessage`@protocol on Model '${"model"}': field(s) ${"fields"} only apply to channel or operation bindings and were not attached to the message. For message-level binding fields use @bindings on the model.`,
        "no-message": paramMessage`@protocol on Model '${"model"}': field(s) ${"fields"} could not be attached because the model is not used by any channel operation (no message was emitted).`,
      },
      severity: "warning",
    },
    "event-op-in-service-namespace": {
      messages: {
        default: paramMessage`AsyncAPI operation '${"operationName"}' is declared inside the @service namespace '${"serviceName"}' while @typespec/http is loaded.${"routeDetail"} Every operation under a @service namespace is also routed as a REST endpoint (verb-less operations default to GET), which leaks events into OpenAPI output and can cause duplicate-operation errors.${"additional"} Move event operations to a namespace outside the REST @service namespace, or suppress this warning if the operation is intentionally an AsyncAPI-over-HTTP channel.`,
      },
      severity: "warning",
    },
    "bare-op-assumed-rest": {
      messages: {
        default: paramMessage`Operation '${"operationName"}' was routed by @typespec/http as ${"verb"} ${"path"} and is therefore excluded from the AsyncAPI document. Rename it or add @publish/@subscribe if it is meant to be an event operation.`,
        assumed: paramMessage`Operation '${"operationName"}' is assumed to be a REST operation because it is declared under the @service namespace '${"serviceName"}' and therefore excluded from the AsyncAPI document. Add @publish/@subscribe if it is meant to be an event operation.`,
      },
      severity: "warning",
    },
    "bare-op-inference-deprecated": {
      messages: {
        default: paramMessage`Bare operation ownership in mixed programs is inferred from namespace geometry because the @typespec/http route table was not readable. This inference is deprecated and will be removed in 2.0; operation '${"operationName"}' was excluded based on containment in @service namespace '${"serviceName"}'.`,
      },
      severity: "warning",
    },
    "missing-security-scheme": {
      messages: {
        default: paramMessage`@security for '${"schemeName"}' needs a scheme object. Use @security(#{ name: "${"schemeName"}", scheme: #{ type: "http", scheme: "bearer" } }).`,
        "inline-fields": paramMessage`@security for '${"schemeName"}' needs a scheme object; the field(s) ${"inlineFields"} belong inside it. Use @security(#{ name: "${"schemeName"}", scheme: #{ type: "http", scheme: "bearer" } }).`,
      },
      severity: "error",
    },
    "unknown-security-scheme": {
      messages: {
        default: paramMessage`Operation '${"operationName"}' requires security scheme '${"schemeName"}', which no @security defines. Define it with @security(#{ name: "${"schemeName"}", scheme: #{ ... } }) on the operation or its namespace.`,
      },
      severity: "error",
    },
    "unmapped-visibility": {
      messages: {
        default: paramMessage`${"decorator"}(${"value"}) on property "${"property"}" has no JSON Schema mapping; only Lifecycle.Read (readOnly) and Lifecycle.Create or Lifecycle.Update (writeOnly) change the emitted schema.`,
        invisible: paramMessage`@invisible(${"value"}) on property "${"property"}" hides the property from every context of that class; JSON Schema cannot express this, so the property is emitted without a readOnly or writeOnly marker.`,
      },
      severity: "warning",
    },
    "invalid-reply-address": {
      messages: {
        default: paramMessage`@reply address '${"address"}' starts with '$' but is not a runtime expression. Use a runtime expression such as '$message.header#/replyTo', or the address of the channel the reply goes to.`,
      },
      severity: "error",
    },
    "non-string-version": {
      messages: {
        default: paramMessage`Emit option 'version' is the number ${"value"}; info.version is written as the text "${"value"}". Quote the value in tspconfig.yaml (version: "1.10.0"): an unquoted 1.10 is read as the number 1.1.`,
        other: paramMessage`Emit option 'version' is a ${"kind"}, not a string; it is ignored and info.version is "${"fallback"}". Write the version in quotes: version: "1.0.0".`,
      },
      severity: "warning",
    },
  },
  name: "@lars-artmann/typespec-asyncapi",
  state: {
    channelPaths: { description: "Operation to channel path" },
    correlationIds: { description: "Models to correlation ID configs" },
    defaultContentType: { description: "Namespace to default content type" },
    messageConfigs: { description: "Models to message configs" },
    messageHeaders: { description: "Model properties marked as headers" },
    operationTypes: { description: "Operations to pub/sub type" },
    operationReplies: { description: "Operations to reply data" },
    operationIds: { description: "Operations to custom IDs" },
    protocolBindings: { description: "Protocol-specific bindings" },
    protocolConfigs: { description: "Protocol configurations" },
    securityConfigs: { description: "Security configurations" },
    securitySchemes: { description: "Security scheme configurations" },
    reusableServers: {
      description:
        "Namespace to reusable server definitions (components.servers)",
    },
    externalDocs: { description: "Targets to external docs references" },
    serverConfigs: { description: "Server configurations" },
    tags: { description: "Targets to tag arrays" },
    apiVersion: { description: "Namespace to API version string" },
    operationTraits: {
      description: "Namespace to operation trait definitions",
    },
    messageTraits: { description: "Namespace to message trait definitions" },
    reusableParameters: {
      description: "Namespace to reusable parameter definitions",
    },
    reusableCorrelationIds: {
      description: "Namespace to reusable correlation ID definitions",
    },
    reusableBindings: {
      description: "Namespace to reusable binding definitions",
    },
    operationTraitRefs: { description: "Operations to referenced trait names" },
    messageTraitRefs: { description: "Models to referenced trait names" },
    correlationIdRefs: {
      description: "Models to referenced correlation ID names",
    },
    bindingRefs: { description: "Targets to referenced binding names" },
    channelBindingRefs: {
      description: "Operations to referenced channel binding names",
    },
    channelServerRefs: {
      description: "Operations to referenced server names for channel.servers",
    },
    operationSecurityRefs: {
      description: "Operations to security requirement references",
    },
  },
} as const);

export const stateSymbols = {
  channelPaths: Symbol("channelPaths"),
  correlationIds: Symbol("correlationIds"),
  defaultContentType: Symbol("defaultContentType"),
  messageConfigs: Symbol("messageConfigs"),
  messageHeaders: Symbol("messageHeaders"),
  operationTypes: Symbol("operationTypes"),
  operationReplies: Symbol("operationReplies"),
  operationIds: Symbol("operationIds"),
  protocolBindings: Symbol("protocolBindings"),
  protocolConfigs: Symbol("protocolConfigs"),
  securityConfigs: Symbol("securityConfigs"),
  securitySchemes: Symbol("securitySchemes"),
  reusableServers: Symbol("reusableServers"),
  externalDocs: Symbol("externalDocs"),
  serverConfigs: Symbol("serverConfigs"),
  tags: Symbol("tags"),
  apiVersion: Symbol("apiVersion"),
  operationTraits: Symbol("operationTraits"),
  messageTraits: Symbol("messageTraits"),
  reusableParameters: Symbol("reusableParameters"),
  reusableCorrelationIds: Symbol("reusableCorrelationIds"),
  reusableBindings: Symbol("reusableBindings"),
  operationTraitRefs: Symbol("operationTraitRefs"),
  messageTraitRefs: Symbol("messageTraitRefs"),
  correlationIdRefs: Symbol("correlationIdRefs"),
  bindingRefs: Symbol("bindingRefs"),
  channelBindingRefs: Symbol("channelBindingRefs"),
  channelServerRefs: Symbol("channelServerRefs"),
  operationSecurityRefs: Symbol("operationSecurityRefs"),
  jsonSchemaExtensions: Symbol("jsonSchemaExtensions"),
  objectExtensions: Symbol("objectExtensions"),
} as const;
