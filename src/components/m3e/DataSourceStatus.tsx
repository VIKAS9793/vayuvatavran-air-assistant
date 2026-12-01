'use client';

import React from 'react';
import type { LanguageCode } from '@/types/airQuality';
import type { DataProvenance, LocationResolution } from '@/types/dataProvenance';
import { getMessages, type UiMessages } from '@/i18n/messages';
import { M3Icon } from '@/components/m3e/M3Icon';

interface DataSourceStatusProps {
  readonly provenance?: DataProvenance;
  readonly dataSourceLabel: string;
  readonly language: LanguageCode;
  readonly compact?: boolean;
  readonly onRefresh?: () => void;
}

function getKindMeta(
  provenance: DataProvenance | undefined,
  msgs: UiMessages
): { readonly label: string; readonly icon: string } {
  switch (provenance?.kind) {
    case 'measured':
      return { label: msgs.dataStatus.measured, icon: 'verified' };
    case 'forecast':
      return { label: msgs.dataStatus.forecast, icon: 'schedule' };
    case 'cached':
      return { label: msgs.dataStatus.cached, icon: 'inventory_2' };
    case 'stale':
      return { label: msgs.dataStatus.staleKind, icon: 'warning' };
    case 'model_estimate':
      return { label: msgs.dataStatus.modelEstimated, icon: 'public' };
    default:
      return { label: msgs.dataStatus.unavailable, icon: 'cloud_off' };
  }
}

function getFreshnessMeta(
  provenance: DataProvenance | undefined,
  msgs: UiMessages
): { readonly label: string; readonly icon: string; readonly toneClass: string } {
  if (provenance?.freshness === 'fresh') {
    return {
      label: msgs.dataStatus.fresh,
      icon: 'check_circle',
      toneClass: 'text-[var(--md-sys-color-primary)]',
    };
  }
  if (provenance?.freshness === 'stale') {
    return {
      label: msgs.dataStatus.stale,
      icon: 'history',
      toneClass: 'text-[var(--md-sys-color-error)]',
    };
  }
  return {
    label: msgs.dataStatus.unavailable,
    icon: 'cloud_off',
    toneClass: 'text-[var(--md-sys-color-error)]',
  };
}

function getResolutionText(
  resolution: LocationResolution | undefined,
  msgs: UiMessages
): string {
  switch (resolution) {
    case 'station':
      return msgs.dataStatus.stationResolutionText;
    case 'coordinate_model':
      return msgs.dataStatus.coordinateResolutionText;
    case 'city_model':
      return msgs.dataStatus.cityResolutionText;
    default:
      return msgs.dataStatus.unknownResolutionText;
  }
}

function formatIstTimestamp(iso: string | undefined, language: LanguageCode): string | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  const formatted = new Intl.DateTimeFormat(language === 'hi' ? 'hi-IN' : 'en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    day: 'numeric',
    month: 'short',
    hour12: true,
  }).format(new Date(parsed));
  return `${formatted} IST`;
}

function formatStationSuffix(provenance: DataProvenance): string {
  if (!provenance.stationName) return '';
  const dist =
    typeof provenance.stationDistanceKm === 'number' ? `, ~${provenance.stationDistanceKm} km` : '';
  return ` (${provenance.stationName}${dist})`;
}

interface DataSourceDetailsProps {
  readonly provenance?: DataProvenance;
  readonly dataSourceLabel: string;
  readonly language: LanguageCode;
  readonly msgs: UiMessages;
  readonly ageLabel: string | null;
  readonly onRefresh?: () => void;
}

function DataSourceDetails({
  provenance,
  dataSourceLabel,
  language,
  msgs,
  ageLabel,
  onRefresh,
}: DataSourceDetailsProps): React.ReactElement {
  const basisLabel = provenance?.isMeasured
    ? msgs.dataStatus.measuredBasisText
    : msgs.dataStatus.modelBasisText;
  const timestampRows = [
    { label: msgs.dataStatus.observedAtLabel, value: formatIstTimestamp(provenance?.observedAtIso, language) },
    { label: msgs.dataStatus.forecastAtLabel, value: formatIstTimestamp(provenance?.forecastRunAtIso, language) },
    { label: msgs.dataStatus.refreshedAtLabel, value: formatIstTimestamp(provenance?.fetchedAtIso, language) },
  ].filter((row): row is { readonly label: string; readonly value: string } => Boolean(row.value));

  return (
    <div className="mt-3 pt-2.5 border-t border-[var(--md-sys-color-outline-variant)]/40 space-y-1.5 text-[var(--md-sys-color-on-surface-variant)]">
      <p className="font-medium text-[var(--md-sys-color-on-surface)]">{dataSourceLabel}</p>
      {provenance?.provider ? (
        <p>
          <strong>{msgs.dataStatus.providerLabel}:</strong> {provenance.provider}
          {formatStationSuffix(provenance)}
        </p>
      ) : null}
      <p>
        <strong>{msgs.dataStatus.sourceBasisLabel}:</strong> {basisLabel}
      </p>
      <p>
        <strong>{msgs.dataStatus.resolutionLabel}:</strong>{' '}
        {getResolutionText(provenance?.locationResolution, msgs)}
      </p>
      {timestampRows.map((row) => (
        <p key={row.label}>
          <strong>{row.label}:</strong> {row.value}
        </p>
      ))}
      {ageLabel ? <p>{ageLabel}</p> : null}
      {provenance?.limitations.map((limitation) => (
        <p key={limitation} className="text-xs opacity-90">
          {limitation}
        </p>
      ))}
      {onRefresh ? (
        <div className="pt-1">
          <button
            type="button"
            onClick={onRefresh}
            className="m3e-pressable inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] text-xs font-semibold cursor-pointer"
          >
            <M3Icon name="refresh" size={15} />
            <span>{msgs.dataStatus.refreshBtn}</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Reusable accessible provenance disclosure surfacing station vs model origin,
 * freshness state (fresh/cached/stale/unavailable), timestamps, and limitations.
 */
export function DataSourceStatus({
  provenance,
  dataSourceLabel,
  language,
  compact = false,
  onRefresh,
}: DataSourceStatusProps): React.ReactElement {
  const msgs = getMessages(language);
  const kindMeta = getKindMeta(provenance, msgs);
  const freshnessMeta = getFreshnessMeta(provenance, msgs);
  const ageLabel =
    typeof provenance?.ageMinutes === 'number'
      ? msgs.dataStatus.ageLabel(Math.max(0, Math.round(provenance.ageMinutes)))
      : null;

  return (
    <details
      className={
        compact
          ? 'text-xs rounded-2xl bg-[var(--md-sys-color-surface-container)]/75 px-3 py-2'
          : 'rounded-2xl bg-[var(--md-sys-color-surface-container)] p-3.5 text-sm'
      }
    >
      <summary className="cursor-pointer list-none min-h-[32px] flex flex-wrap items-center gap-2 font-semibold text-[var(--md-sys-color-on-surface)]">
        <M3Icon name={freshnessMeta.icon} filled size={16} className={freshnessMeta.toneClass} />
        <span>{freshnessMeta.label}</span>
        <span aria-hidden="true">·</span>
        <M3Icon name={kindMeta.icon} size={15} className="text-[var(--md-sys-color-on-surface-variant)]" />
        <span className="font-medium text-[var(--md-sys-color-on-surface-variant)]">
          {kindMeta.label}
        </span>
        {ageLabel ? (
          <span className="px-2 py-0.5 rounded-full bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)] text-[11px] font-bold">
            {ageLabel}
          </span>
        ) : null}
        <span className="ml-auto inline-flex items-center gap-1 text-[var(--md-sys-color-primary)]">
          <span>{msgs.dataStatus.detailsLabel}</span>
          <M3Icon name="expand_more" size={16} />
        </span>
      </summary>

      <DataSourceDetails
        provenance={provenance}
        dataSourceLabel={dataSourceLabel}
        language={language}
        msgs={msgs}
        ageLabel={ageLabel}
        onRefresh={onRefresh}
      />
    </details>
  );
}
