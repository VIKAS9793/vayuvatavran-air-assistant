import { describe, expect, it } from 'vitest';
import { calculateCpcbAqi, computeSubIndex, getBandForAqi } from '@/utils/cpcbAqi';

describe('CPCB NAQI Breakpoint & Calculation Engine', () => {
  it('computes PM2.5 sub-indices accurately across all 6 CPCB bands', () => {
    expect(computeSubIndex('pm25', 15)).toBe(25); // Good (0-50)
    expect(computeSubIndex('pm25', 45)).toBe(76); // Satisfactory (51-100)
    expect(computeSubIndex('pm25', 75)).toBe(151); // Moderate (101-200)
    expect(computeSubIndex('pm25', 108)).toBe(260); // Poor (201-300)
    expect(computeSubIndex('pm25', 185)).toBe(351); // Very Poor (301-400)
    expect(computeSubIndex('pm25', 375)).toBe(451); // Severe (401-500)
  });

  it('clamps extreme and negative concentrations safely', () => {
    expect(computeSubIndex('pm25', -10)).toBe(0);
    expect(computeSubIndex('pm25', 999)).toBe(500);
    expect(computeSubIndex('pm10', 800)).toBe(500);
  });

  it('selects the highest sub-index as the overall AQI and dominant pollutant', () => {
    const result = calculateCpcbAqi({
      pm25: 40, // Sub-index ~67
      pm10: 210, // Sub-index ~174 (Moderate)
      no2: 30,
      so2: 10,
      coMgM3: 0.8,
      o3: 32,
    });

    expect(result.dominantPollutant).toBe('pm10');
    expect(result.band).toBe('moderate');
    expect(result.aqi).toBeGreaterThanOrEqual(170);
    expect(result.aqi).toBeLessThanOrEqual(180);
  });

  it('maps each band to distinct M3 Expressive shapes and accessible icons', () => {
    expect(getBandForAqi(30).m3Shape).toBe('Flower');
    expect(getBandForAqi(80).m3Shape).toBe('Clover4Leaf');
    expect(getBandForAqi(150).m3Shape).toBe('Cookie9Sided');
    expect(getBandForAqi(250).m3Shape).toBe('Cookie6Sided');
    expect(getBandForAqi(350).m3Shape).toBe('Cookie4Sided');
    expect(getBandForAqi(450).m3Shape).toBe('Burst8');
  });
});
