import { ImageResponse } from 'next/og';

export const alt = 'VayuVatavran family air-quality guide';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Generates a lightweight social preview without exposing live telemetry. */
export default function OpenGraphImage(): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        background: '#f7f9f2',
        color: '#183524',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '80px',
        width: '100%',
        height: '100%',
      }}
    >
      <div style={{ color: '#355d43', fontSize: 30, fontWeight: 700 }}>वायु-वातावरण</div>
      <div style={{ fontSize: 72, fontWeight: 800, marginTop: 24 }}>Breathe easier today.</div>
      <div style={{ color: '#53665a', fontSize: 32, marginTop: 24 }}>
        A plain-language air guide for Indian families.
      </div>
    </div>,
    size
  );
}
