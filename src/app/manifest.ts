import type { MetadataRoute } from 'next';

/** Declares installability metadata without claiming offline AQI support. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'VayuVatavran Family Air Guide',
    short_name: 'VayuVatavran',
    description: 'A plain-language Indian family air-quality guide.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f7f9f2',
    theme_color: '#355d43',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };
}
