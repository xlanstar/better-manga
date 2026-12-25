import { featureIds, type FeatureId, type FeatureUserConfig } from '@/features';
import {
  featureControls,
  featureDescription,
  featureGroups,
  featureTitle,
} from '@/features/controls';
import {
  resolveFeatures,
  type ResolvedFeatures,
  type SiteScope,
  type UserSettings,
} from '@/features/settings';
import { i18n } from '@/utils/i18n';
import { FeatureToggle } from './feature-toggle';

/** No layers beneath: a stable default. */
const NONE: readonly UserSettings[] = [];

/** `persist: false` updates the UI only (e.g. while dragging a slider). */
export type OnLayerChange = (next: UserSettings, persist: boolean) => void;

/**
 * The switch and options of every feature that applies in `scope` (a site's
 * layer from `settingsFeatures`, or `ALL_SITES`), grouped under headings,
 * editing one user layer (`layer`) on top of the layers `beneath` it (bottom
 * first). Controls show the effective value, and as their default what the
 * layers beneath give.
 */
export function FeatureList({
  scope,
  beneath = NONE,
  layer,
  onChange,
}: Readonly<{
  scope: SiteScope;
  beneath?: readonly UserSettings[];
  layer: UserSettings;
  onChange: OnLayerChange;
}>) {
  const resolved = resolveFeatures(scope, ...beneath, layer);
  const defaults = resolveFeatures(scope, ...beneath);
  // `null` = the feature doesn't apply to this site; it gets no controls.
  const available = featureIds.filter((id) => resolved[id] && defaults[id]);

  const groups = featureGroups
    .map((group) => ({ group, ids: available.filter((id) => featureControls[id].group === group) }))
    .filter(({ ids }) => ids.length);

  if (!groups.length) {
    return <p className="text-xs text-muted-foreground">{i18n.t('siteSettings.noSettings')}</p>;
  }
  // Groups split by rules; in each, its heading over its features.
  return (
    <div className="flex flex-col gap-4 divide-y *:not-last:pb-4">
      {groups.map(({ group, ids }) => (
        <section className="flex flex-col gap-2" key={group}>
          <h3 className="text-xs font-medium text-muted-foreground">
            {i18n.t(`featureGroups.${group}`)}
          </h3>
          <div className="flex flex-col gap-4">
            {ids.map((id) => (
              <FeatureSettings
                defaults={defaults}
                id={id}
                key={id}
                layer={layer}
                onChange={onChange}
                resolved={resolved}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

/**
 * One feature's switch and options (shown only while it's on, in an inset
 * panel under it), wired to its slice of the layer.
 */
function FeatureSettings<K extends FeatureId>({
  id,
  resolved,
  defaults,
  layer,
  onChange,
}: Readonly<{
  id: K;
  resolved: ResolvedFeatures;
  defaults: ResolvedFeatures;
  layer: UserSettings;
  onChange: OnLayerChange;
}>) {
  const { Options } = featureControls[id];
  const value = resolved[id];
  const defaultValue = defaults[id];
  if (!value || !defaultValue) return null;
  const change = (patch: FeatureUserConfig<K>, persist: boolean) =>
    onChange({ ...layer, [id]: { ...layer[id], ...patch } }, persist);
  return (
    <div className="flex flex-col gap-2">
      <FeatureToggle
        checked={value.enabled}
        description={featureDescription(id)}
        onCheckedChange={(enabled) => change({ enabled }, true)}
        title={featureTitle(id)}
      />
      {value.enabled && Options && (
        <div className="rounded-lg bg-muted/64 p-3">
          <Options defaults={defaultValue} onChange={change} value={value} />
        </div>
      )}
    </div>
  );
}
