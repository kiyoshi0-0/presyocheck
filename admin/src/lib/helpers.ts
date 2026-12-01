import { supabase } from './supabase';

export const BUCKET = 'product-images';
export const MAX_IMAGE_BYTES = 500 * 1024; // matches the 500 KB limit set on the storage bucket
export const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// The three stores (these ids match the `stores` table).
export const STORES = [
  { id: 'dali', name: 'DALI' },
  { id: 'alfamart', name: 'Alfamart' },
  { id: 'seven_eleven', name: '7-Eleven' },
] as const;

export function storeName(id: string): string {
  return STORES.find((s) => s.id === id)?.name ?? id;
}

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

// Trims and squeezes repeated spaces.
export function collapse(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

// Two products are "the same" when name, brand, and size match, ignoring capitals and spacing.
export function productKey(name: string, brand: string, size: string): string {
  return [name, brand, size].map((t) => collapse(t).toLowerCase()).join('|');
}

export function formatPeso(amount: number): string {
  return `₱${amount.toFixed(2)}`;
}

// "45", "45.5", "₱1,234.50" -> a number. Returns null unless it is above 0 and up to 10,000.
export function parsePeso(text: string): number | null {
  const cleaned = text.replace(/[₱,\s]/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return value > 0 && value <= 10000 ? value : null;
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// Today's date (in this computer's time zone) as YYYY-MM-DD.
export function localDateString(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// A date typed as YYYY-MM-DD -> a time stamp for the database. Today means "right now";
// an earlier date means midday on that day. Returns null for invalid or future dates.
export function observedIso(dateText: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return null;
  if (dateText === localDateString()) return new Date().toISOString();
  const d = new Date(`${dateText}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  if (localDateString(d) !== dateText) return null; // catches impossible dates like 2026-02-31
  if (d.getTime() > Date.now()) return null;
  return d.toISOString();
}

export function ageInDays(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
}

export function ageLabel(iso: string): string {
  const days = ageInDays(iso);
  if (days === 0) return 'today';
  if (days === 1) return '1 day ago';
  return `${days} days ago`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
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
    case 'P0001':
      return message || 'The database refused that change.'; // our own messages, already readable
    default:
      return message ? `Something went wrong: ${message}` : 'Something went wrong.';
  }
}