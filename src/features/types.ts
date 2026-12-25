import type { FeatureId, FeatureOptions, FeatureResolvedConfig } from './index';

/**
 * A feature, configured in layers (see `settings.ts`). Every feature has an
 * `enabled` user setting, handled by the framework: sanitized in
 * `settings.ts`, applied by `runner.ts`, switched in the popup.
 *
 * - `SiteConfig`: what a site may declare in `Site.features` (defaults and
 *   adapters such as a scroll container or ad selectors).
 * - `Options`: the user settings besides `enabled`, if any (e.g. a ratio).
 *   The user may store them and `enabled`, globally or per site.
 *
 * The registry (`features/index.ts`) infers both from the definition.
 */
export type Feature<SiteConfig extends object, Options extends object = Record<never, never>> = {
  /** Global defaults, the bottom layer. */
  defaults: ResolvedConfig<SiteConfig, Options>;
  /**
   * Keep only the options of an untrusted stored object that have the right
   * type and range; the rest falls through to the defaults. Leaves `enabled`
   * to the framework. Must not set keys to `undefined`, and must be
   * idempotent.
   */
  sanitizeOptions?: (raw: Record<string, unknown>) => Options;
  /**
   * Only applies to sites that configure it in `Site.features` (it needs their
   * selectors, URL rules, …). The global settings still list it, so the user
   * can turn it off on every site at once. Such a feature must define
   * `isUsable`.
   */
  siteSpecific?: boolean;
  /**
   * Whether a site config (one layer of it) gives the feature something to
   * act on, e.g. a selector. Tests check it against every registered site.
   */
  isUsable?: (config: SiteConfig) => boolean;
};

/**
 * A feature's effective settings, `{ ...defaults, ...site, ...user }`: the
 * site fields, and every option and `enabled`, which the defaults provide.
 */
export type ResolvedConfig<SiteConfig, Options> = SiteConfig &
  Required<Options> & { enabled: boolean };

/** What a feature knows about the page besides its config. */
export type FeatureContext = {
  /** The page's site (`Site.name`), as the content script resolved it. */
  siteName: string;
};

/**
 * Content-script side of a feature: install it on the page with `config`,
 * synchronously at document_start (wrap DOM work in `onDomReady()` from
 * `utils/dom` if needed), and undo it when `signal` aborts. `context` stays
 * the same across restarts; a feature that doesn't need it may leave it out.
 *
 * Called when the feature turns on, and again whenever its effective config
 * changes (the site's defaults until the user settings load). `signal` aborts
 * when it turns off, before such a restart, or when this content-script
 * instance retires.
 */
export type FeatureStart<Config> = (
  config: Config,
  signal: AbortSignal,
  context: FeatureContext,
) => void;

/**
 * Props of feature `K`'s options controls, shown below its on/off switch (see
 * `features/controls.ts`).
 */
export type FeatureOptionsProps<K extends FeatureId> = Readonly<{
  /** Effective settings. */
  value: FeatureResolvedConfig<K>;
  /** What `value` would be without the layer being edited. */
  defaults: FeatureResolvedConfig<K>;
  /**
   * Merged into the user layer. `persist: false` updates the UI only (e.g.
   * while dragging a slider).
   */
  onChange: (patch: FeatureOptions<K>, persist: boolean) => void;
}>;
