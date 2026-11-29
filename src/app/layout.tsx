import type { Metadata } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/roboto-flex';
import 'material-symbols/rounded.css';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'VayuVatavran (वायु-वातावरण) | Family Air Quality Guide',
  description:
    'Smart Indian family air quality guide helping households navigate winter smog with cleaner daily hours, simple indoor air tips, and low-emission habits.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://vayuvatavran.netlify.app'),
  applicationName: 'VayuVatavran',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: '/icon.svg',
    apple: '/apple-icon.svg',
  },
  openGraph: {
    type: 'website',
    title: 'VayuVatavran | Family Air Quality Guide',
    description: 'Understand today\'s Indian air quality and choose practical family-friendly actions.',
    images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: 'VayuVatavran family air-quality guide' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'VayuVatavran | Family Air Quality Guide',
    description: 'Plain-language air guidance for Indian families.',
    images: ['/opengraph-image'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>): React.ReactElement {
  return (
    <html lang="en" data-theme="light" data-aqi-band="satisfactory">
      <body>{children}</body>
    </html>
  );
}
