// @vitest-environment jsdom
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import axe from 'axe-core';
import { DEFAULT_CITY, INDIAN_CITY_PRESETS } from '@/data/indianCities';
import type { AirQualityAssessment } from '@/types/airQuality';
import type { DataProvenance } from '@/types/dataProvenance';
import { calculateCpcbAqi } from '@/utils/cpcbAqi';
import { countCompletedRoutineHabits } from '@/data/familyGuidanceContent';
import { DataSourceStatus } from '@/components/m3e/DataSourceStatus';
import { ButtonGroup } from '@/components/m3e/ButtonGroup';
import { BottomSheet } from '@/components/m3e/Overlays';
import { CitySelectorSheet } from '@/components/vayuvatavran/CitySelectorSheet';
import { TodayPulseView } from '@/components/vayuvatavran/TodayPulseView';
import { CompanionView } from '@/components/vayuvatavran/CompanionView';
import { PollutantBreakdownSheet } from '@/components/vayuvatavran/PollutantBreakdownSheet';
import { ImpactLedgerView } from '@/components/vayuvatavran/ImpactLedgerView';

async function assertZeroAxeViolations(container: HTMLElement): Promise<void> {
  const results = await axe.run(container, {
    rules: {
      'color-contrast': { enabled: false },
    },
  });
  expect(results.violations).toEqual([]);
}

function createSampleAssessment(): AirQualityAssessment {
  const cpcb = calculateCpcbAqi({
    pm25: 92,
    pm10: 150,
    no2: 34,
    so2: 11,
    coMgM3: 0.9,
    o3: 38,
  });
  return {
    city: DEFAULT_CITY,
    updatedAtIso: new Date().toISOString(),
    updatedAtLabel: '3:00 PM IST',
    dataSourceLabel: 'Regional atmospheric model (Open-Meteo CAMS) · India scale',
    isCachedFallback: false,
    cpcb,
    pollutants: { pm25: 92, pm10: 150, no2: 34, so2: 11, coMgM3: 0.9, o3: 38 },
    weather: { temperatureC: 27, humidityPct: 60, windSpeedKmh: 9, inversionRisk: 'moderate' },
    hourly24h: [
      { isoTime: '2026-12-01T14:00', hourLabel: '2 PM', aqi: 130, pm25: 62, band: 'moderate', windSpeedKmh: 11, temperatureC: 28 },
      { isoTime: '2026-12-01T15:00', hourLabel: '3 PM', aqi: 118, pm25: 55, band: 'moderate', windSpeedKmh: 12, temperatureC: 28 },
      { isoTime: '2026-12-01T16:00', hourLabel: '4 PM', aqi: 124, pm25: 58, band: 'moderate', windSpeedKmh: 10, temperatureC: 27 },
    ],
    bestWindow: {
      startHourLabel: '2 PM',
      endHourLabel: '5 PM',
      avgAqi: 124,
      avgPm25: 58,
      peakPm25: 130,
      exposureReductionPct: 36,
      summary: 'Air is comparatively clearer between 2 PM and 5 PM.',
      hindiSummary: '2 PM से 5 PM के बीच हवा तुलनात्मक रूप से साफ है।',
    },
    provenance: {
      kind: 'model_estimate',
      freshness: 'fresh',
      isMeasured: false,
      calculationBasis: 'cpcb_24h_official',
      provider: 'Open-Meteo CAMS',
      observedAtIso: '2026-12-01T14:30:00+05:30',
      forecastRunAtIso: '2026-12-01T14:30:00+05:30',
      fetchedAtIso: new Date().toISOString(),
      locationResolution: 'city_model',
      limitations: ['Regional atmospheric model estimate, not a local ground sensor.'],
    },
  };
}

describe('Real DOM Rendering, Focus Stability, State Recovery & Axe Accessibility Audits', () => {
  afterEach(() => {
    cleanup();
    document.body.style.overflow = '';
  });

  it('renders all DataSourceStatus kinds including stale with non-color icons, timestamps, and zero axe violations', async () => {
    const staleProvenance: DataProvenance = {
      kind: 'stale',
      freshness: 'stale',
      isMeasured: false,
      provider: 'Open-Meteo CAMS',
      fetchedAtIso: '2026-12-01T08:00:00Z',
      observedAtIso: '2026-12-01T07:30:00Z',
      ageMinutes: 140,
      locationResolution: 'city_model',
      limitations: ['Older cached estimate only.'],
    };

    const { container } = render(
      <main>
        <DataSourceStatus
          provenance={staleProvenance}
          dataSourceLabel="Outdated cached air estimate"
          language="en"
          onRefresh={() => {}}
        />
      </main>
    );

    expect(screen.getAllByText('Data outdated').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('140 min old').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: 'Refresh check' })).toBeTruthy();
    await assertZeroAxeViolations(container);

    const measuredProvenance: DataProvenance = {
      kind: 'measured',
      freshness: 'fresh',
      isMeasured: true,
      provider: 'WAQI Station',
      stationName: 'BKC Mumbai',
      stationDistanceKm: 2.4,
      fetchedAtIso: new Date().toISOString(),
      locationResolution: 'station',
      limitations: ['Station particulate measurements blended with model gases.'],
    };
    const measuredView = render(
      <DataSourceStatus
        provenance={measuredProvenance}
        dataSourceLabel="Station reading"
        language="en"
      />
    );
    expect(measuredView.getByText('Station measurement')).toBeTruthy();
    expect(measuredView.getByText(/BKC Mumbai, ~2\.4 km/)).toBeTruthy();
  });

  it('renders Action-First TodayPulseView cleanly with 0-habit baseline and zero axe violations', async () => {
    const assessment = createSampleAssessment();
    const { container } = render(
      <main>
        <TodayPulseView
          assessment={assessment}
          activeShape="Cookie9Sided"
          isLoading={false}
          profile="general"
          onChangeProfile={() => {}}
          language="en"
          completedActionsCount={0}
          sharedCommuteTrips={0}
          onAskPrompt={() => {}}
          onOpenWhySheet={() => {}}
          onOpenVoiceSheet={() => {}}
          onNavigateIndoor={() => {}}
          onOpenCompanion={() => {}}
          onCopyAdvisory={() => {}}
          whatsAppHref="https://wa.me/"
        />
      </main>
    );

    expect(screen.getAllByText(String(assessment.cpcb.aqi)).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Priority guidance right now')).toBeTruthy();
    expect(screen.getByText(/~0% modelled exposure change/)).toBeTruthy();
    await assertZeroAxeViolations(container);
  });

  it('supports keyboard ArrowRight navigation with roving tabIndex in ButtonGroup', () => {
    const onChange = vi.fn();
    render(
      <ButtonGroup
        ariaLabel="Household profile"
        value="general"
        onChange={onChange}
        options={[
          { id: 'general', label: 'Family' },
          { id: 'kids', label: 'Kids' },
          { id: 'elderly', label: 'Elders' },
        ]}
      />
    );

    const familyBtn = screen.getByRole('radio', { name: 'Family' });
    const kidsBtn = screen.getByRole('radio', { name: 'Kids' });
    expect(familyBtn.tabIndex).toBe(0);
    expect(kidsBtn.tabIndex).toBe(-1);

    familyBtn.focus();
    fireEvent.keyDown(familyBtn, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenCalledWith('kids');
    expect(document.activeElement).toBe(kidsBtn);
  });

  it('preserves typing focus in CitySelectorSheet across controlled prop re-renders and dismisses BottomSheet via Escape', async () => {
    const onClose = vi.fn();
    function Harness() {
      const [query, setQuery] = React.useState('');
      return (
        <CitySelectorSheet
          open
          onClose={onClose}
          language="en"
          activeCity={DEFAULT_CITY}
          cityQuery={query}
          onCityQueryChange={setQuery}
          searchingCities={false}
          searchResults={INDIAN_CITY_PRESETS.slice(0, 2)}
          onSelectCity={() => {}}
        />
      );
    }

    const { container, unmount } = render(<Harness />);
    const input = screen.getByRole('textbox') as HTMLInputElement;
    input.focus();
    expect(document.activeElement).toBe(input);

    fireEvent.change(input, { target: { value: 'Beng' } });
    await waitFor(() => {
      expect(input.value).toBe('Beng');
      expect(document.activeElement).toBe(input);
    });

    await assertZeroAxeViolations(container);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();

    const closed = render(
      <BottomSheet open={false} onClose={() => {}} title="Hidden sheet">
        <p>Body</p>
      </BottomSheet>
    );
    expect(closed.queryByRole('dialog')).toBeNull();
  });

  it('preserves user draft text in CompanionView on transient error and exposes Retry action', async () => {
    const onSubmitQuestion = vi.fn().mockResolvedValue(null);
    const { container } = render(
      <main>
        <CompanionView
          state={{
            status: 'rate_limited',
            turns: [],
            activeShape: 'Slanted',
            synthesizingVoice: false,
            errorMessage: 'Too many questions right now. Please wait about 60 seconds and try again.',
            retryAfterSeconds: 60,
          }}
          assessment={createSampleAssessment()}
          language="en"
          onSubmitQuestion={onSubmitQuestion}
          onClearChat={() => {}}
          onCopyText={() => {}}
        />
      </main>
    );

    const textbox = screen.getByPlaceholderText('Ask about today’s air...') as HTMLInputElement;
    fireEvent.change(textbox, { target: { value: 'Can kids go out at 4 PM?' } });
    fireEvent.submit(textbox.closest('form') as HTMLFormElement);

    await waitFor(() => expect(onSubmitQuestion).toHaveBeenCalledWith('Can kids go out at 4 PM?'));
    expect(textbox.value).toBe('Can kids go out at 4 PM?');
    expect(screen.getByRole('button', { name: 'Retry question' })).toBeTruthy();
    await assertZeroAxeViolations(container);
  });

  it('renders structured tables without unsolicited recommendations, preserves turn city across city switches, and aligns Today/My Habits impact math (Test L + UAT)', async () => {
    const mumbaiAssessment = createSampleAssessment();
    const delhiCity = INDIAN_CITY_PRESETS.find((c) => c.id === 'delhi-ncr') ?? DEFAULT_CITY;
    const delhiAssessment: AirQualityAssessment = { ...mumbaiAssessment, city: delhiCity };

    const { container, rerender } = render(
      <main>
        <CompanionView
          state={{
            status: 'ready',
            turns: [
              {
                id: 'turn-1',
                question: 'Return only a table with pollutant values and data sources.',
                cityId: 'mumbai',
                cityName: 'Mumbai',
                observedAtLabel: '3:00 PM IST',
                sourceLabel: 'Open-Meteo CAMS',
                timestampLabel: '03:00 pm',
                response: {
                  intent: 'pollutant_lookup',
                  formatMode: 'table_only',
                  answer: '| Pollutant | Value |\n| --- | --- |\n| PM2.5 | 92 |',
                  table: {
                    caption: 'Mumbai (3:00 PM IST)',
                    headers: ['Pollutant', 'Value', 'Unit', 'Data Source', 'Measurement Type'],
                    rows: [
                      ['PM2.5', '92', 'µg/m³', 'Open-Meteo CAMS', 'Regional atmospheric model estimate'],
                    ],
                  },
                  quickActions: [],
                  whyThisMatters: '',
                  estimatedImpact: '',
                  safetyValidated: true,
                  modelUsed: 'gemini-3.1-flash-lite',
                  mode: 'gemini',
                },
              },
            ],
            activeShape: 'Flower',
            synthesizingVoice: false,
            errorMessage: null,
          }}
          assessment={delhiAssessment}
          language="en"
          onSubmitQuestion={() => {}}
          onClearChat={() => {}}
          onCopyText={() => {}}
        />
      </main>
    );

    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByText('Open-Meteo CAMS')).toBeTruthy();
    expect(screen.queryByText('Why this helps today')).toBeNull();
    expect(screen.getByText(/Mumbai · 3:00 PM IST/)).toBeTruthy();
    await assertZeroAxeViolations(container);

    // UAT parity check: non-routine indoor tips (no-incense, diy-filter) must not inflate Today exposure math beyond My Habits
    const mixedTipIds = ['hack-no-indoor-smoke', 'hack-diy-filter'];
    expect(countCompletedRoutineHabits(mixedTipIds)).toBe(0);

    rerender(
      <main>
        <TodayPulseView
          assessment={mumbaiAssessment}
          activeShape="Cookie9Sided"
          isLoading={false}
          profile="general"
          onChangeProfile={() => {}}
          language="en"
          completedActionsCount={countCompletedRoutineHabits(mixedTipIds)}
          sharedCommuteTrips={0}
          onAskPrompt={() => {}}
          onOpenWhySheet={() => {}}
          onOpenVoiceSheet={() => {}}
          onNavigateIndoor={() => {}}
          onOpenCompanion={() => {}}
          onCopyAdvisory={() => {}}
          whatsAppHref="https://wa.me/"
        />
        <ImpactLedgerView
          assessment={mumbaiAssessment}
          profile="general"
          language="en"
          completedHackIds={mixedTipIds}
          onToggleHack={() => {}}
          sharedCommuteTrips={0}
          onChangeCommuteTrips={() => {}}
        />
      </main>
    );
    expect(screen.getByText(/~0% modelled exposure change/)).toBeTruthy();
    expect(screen.getByText('0%')).toBeTruthy();

    // PollutantBreakdownSheet renders Unavailable & Unknown cleanly
    const partialAssessment: AirQualityAssessment = {
      ...mumbaiAssessment,
      pollutants: { pm25: 0, pm10: null, no2: 20, so2: null, coMgM3: 0.5, o3: 30 },
    };
    render(
      <PollutantBreakdownSheet
        open
        onClose={() => {}}
        assessment={partialAssessment}
        language="en"
      />
    );
    expect(screen.getAllByText('Unavailable').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('Unit: Unknown').length).toBeGreaterThanOrEqual(1);
  });
});
