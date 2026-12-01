import type { AllowedAudioMime } from '@/types/airQuality';

function startsWithBytes(bytes: Uint8Array, offset: number, signature: readonly number[]): boolean {
  if (bytes.length < offset + signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (bytes[offset + i] !== signature[i]) return false;
  }
  return true;
}

/**
 * Verifies container magic-byte headers for declared browser audio MIME types so non-audio
 * payloads cannot masquerade as audio attachments.
 */
export function hasValidAudioSignature(mimeType: AllowedAudioMime, bytes: Uint8Array): boolean {
  if (bytes.length < 12) return false;
  switch (mimeType) {
    case 'audio/webm':
      return startsWithBytes(bytes, 0, [0x1a, 0x45, 0xdf, 0xa3]);
    case 'audio/ogg':
      return startsWithBytes(bytes, 0, [0x4f, 0x67, 0x67, 0x53]);
    case 'audio/wav':
      return (
        startsWithBytes(bytes, 0, [0x52, 0x49, 0x46, 0x46]) &&
        startsWithBytes(bytes, 8, [0x57, 0x41, 0x56, 0x45])
      );
    case 'audio/mp4':
      return startsWithBytes(bytes, 4, [0x66, 0x74, 0x79, 0x70]);
    case 'audio/aac':
      return (
        (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xf0) === 0xf0) ||
        startsWithBytes(bytes, 0, [0x49, 0x44, 0x33]) ||
        startsWithBytes(bytes, 4, [0x66, 0x74, 0x79, 0x70])
      );
  }
}
