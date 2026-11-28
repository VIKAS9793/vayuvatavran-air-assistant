import type { Metadata } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/roboto-flex';
import 'material-symbols/rounded.css';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'VayuVatavran (वायु-वातावरण) | Family Air Quality Guide',
  description:
    'Smart Indian family air quality guide helping households navigate winter smog with cleaner daily hours, simple indoor air tips, and low-emission habits.',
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
