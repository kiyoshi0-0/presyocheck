import { supabase } from './supabase';

export const BUCKET = 'product-images';
export const MAX_IMAGE_BYTES = 500 * 1024; // matches the 500 KB limit set on the storage bucket
export const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// The public web address of a photo stored in the bucket.
export function imageUrl(path: string | null): string | null {
  if (!path) return null;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}

// "Sample Milk, 1 L" -> "sample-milk-1-l" (safe for file names)
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

type ErrorLike = { code?: string; message?: string; statusCode?: string | number } | null | undefined;

// Plain-language messages for the errors an administrator is likely to see.
export function friendlyError(error: ErrorLike): string {
  if (!error) return 'Something went wrong.';
  const message = error.message ?? '';
  if (/network|fetch/i.test(message)) return 'Could not connect. Check your internet connection.';
  switch (error.code) {
    case '42501':
      return 'You do not have permission to do that. Make sure you are signed in as an administrator.';
    case '23505':
      return 'An entry with the same details already exists.';
    case '23514':
      return 'One of the values is not allowed. Check the lengths and amounts.';
    case '23503':
      return 'A linked item does not exist.';
    default:
      return message ? `Something went wrong: ${message}` : 'Something went wrong.';
  }
}