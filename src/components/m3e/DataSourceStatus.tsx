'use client';

import React from 'react';
import type { LanguageCode } from '@/types/airQuality';
import type { DataProvenance } from '@/types/dataProvenance';
import { getMessages } from '@/i18n/messages';

interface DataSourceStatusProps {
  readonly provenance?: DataProvenance;
  readonly dataSourceLabel: string;
  readonly language: LanguageCode;
  readonly compact?: boolean;
}

function getKindLabel(provenance: DataProvenance | undefined, language: LanguageCode): string {
  const msgs = getMessages(language);
  switch (provenance?.kind) {
    case 'measured': return msgs.dataStatus.measured;
    case 'forecast': return msgs.dataStatus.forecast;
    case 'cached': return msgs.dataStatus.cached;
    case 'model_estimate': return msgs.dataStatus.modelEstimated;
    default: return msgs.dataStatus.unavailable;
  }
}

function getFreshnessLabel(provenance: DataProvenance | undefined, language: LanguageCode): string {
  const msgs = getMessages(language);
  if (provenance?.freshness === 'fresh') return msgs.dataStatus.fresh;
  if (provenance?.freshness === 'stale') return msgs.dataStatus.stale;
  return msgs.dataStatus.unavailable;
}

/**
 * Makes measurement, model, forecast, cache, and freshness limitations visible
 * at the point where a user may act on air-quality information.
 */
export function DataSourceStatus({
  provenance,
  dataSourceLabel,
  language,
  compact = false,
}: DataSourceStatusProps): React.ReactElement {
  const msgs = getMessages(language);
  const freshness = provenance?.freshness ?? 'unavailable';
  const kindLabel = getKindLabel(provenance, language);
  const freshnessLabel = getFreshnessLabel(provenance, language);
  const ageLabel =
    typeof provenance?.ageMinutes === 'number'
      ? msgs.dataStatus.ageLabel(Math.max(0, Math.round(provenance.ageMinutes)))
      : null;

  return (
    <details className={compact ? 'text-xs' : 'rounded-2xl bg-[var(--md-sys-color-surface-container)] p-3 text-sm'}>
      <summary className="cursor-pointer list-none flex items-center gap-2 font-semibold text-[var(--md-sys-color-on-surface-variant)]">
        <span
          className={`inline-block h-2 w-2 rounded-full ${freshness === 'fresh' ? 'bg-[var(--md-sys-color-tertiary)]' : 'bg-[var(--md-sys-color-error)]'}`}
          aria-hidden="true"
        />
        <span>{freshnessLabel}</span>
        <span className="font-normal">· {kindLabel}</span>
        <span className="ml-auto text-[var(--md-sys-color-primary)]">{msgs.dataStatus.detailsLabel}</span>
      </summary>
      <div className="mt-2 space-y-1 text-[var(--md-sys-color-on-surface-variant)]">
        <p>{dataSourceLabel}</p>
        {provenance?.provider ? <p>{msgs.dataStatus.providerLabel}: {provenance.provider}</p> : null}
        {ageLabel ? <p>{ageLabel}</p> : null}
        {provenance?.limitations.map((limitation) => <p key={limitation}>{limitation}</p>)}
      </div>
    </details>
  );
}
