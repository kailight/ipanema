/**
 * Version of this copy of eve-core.
 *
 * The layer is copied between apps rather than published, so the number is the
 * only way to tell which copy a deployment is running. This file is the single
 * source of truth — there is deliberately no `package.json` in the layer. The
 * boot log and `/api/eve-core/version` print the value.
 *
 * History and the rules for bumping live in `CHANGELOG.md`.
 */
export const EVE_CORE_VERSION = '0.2.1'
