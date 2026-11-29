import type { MetadataRoute } from 'next';

/** Provides the single public landing route to search engines. */
export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://vayuvatavran.netlify.app';
  return [{ url: baseUrl, changeFrequency: 'daily', priority: 1 }];
}
