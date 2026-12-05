/**
 * Security Builder
 *
 * Builds AsyncAPI security scheme objects from @security decorator state.
 * Applies OAuth2 scope normalization (scopes → availableScopes).
 */

import { setOwn } from "../domain/name-map.js";
import type { BuilderFn } from "./types.js";
import { normalizeOAuth2Scopes } from "./shared-utils.js";

/** Build all security schemes from state. */
export const buildSecuritySchemes: BuilderFn = (state, ctx) => {
  for (const [_type, data] of state.securityConfigs) {
    const entries = Array.isArray(data) ? data : [data];
    for (const secData of entries) {
      setOwn(
        ctx.securitySchemes,
        secData.name,
        normalizeOAuth2Scopes(secData.scheme),
      );
    }
  }
};
