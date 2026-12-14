/**
 * Shared re-exports for builder modules.
 *
 * Centralizes the cross-file imports that every builder needs:
 * `getDoc` from `@typespec/compiler`, the consolidated state type,
 * the builder function type and context, and the `nameOfType` helper.
 *
 * Builders then import from `./_imports.js` instead of repeating the same
 * 4-line import block across files.
 */
export {
  getDoc,
  getExamples,
  getSummary,
  serializeValueAsJson,
} from "@typespec/compiler";
export type { AsyncAPIConsolidatedState } from "../state.js";
export type { BuilderFn, DocumentBuildContext } from "./types.js";
export { nameOfType, operationOfType, withMessage } from "./types.js";
export { iterNamedTypes } from "./shared-utils.js";
export {
  getLatestBindingVersion,
  hasProtocolBindings,
  normalizeBindingProtocol,
  supportsBindingPlacement,
} from "../constants/binding-versions.js";
export { getOwn, setOwn } from "../domain/name-map.js";
export { validateBindingFields } from "../validation/binding-field-validator.js";
export type { BindingFieldIssue } from "../validation/binding-field-validator.js";
