// src/lib/validation.ts
// Rules for sign-in and registration forms. Each function returns an error message, or null if OK.

export function validateName(name: string): string | null {
  const n = name.trim();
  if (n.length === 0) return 'Enter your name.';
  if (n.length < 2) return 'Your name must be at least 2 characters.';
  if (n.length > 40) return 'Your name must be 40 characters or fewer.';
  return null;
}

export function validateEmail(email: string): string | null {
  const e = email.trim();
  if (e.length === 0) return 'Enter your email address.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return 'Enter a valid email, like name@example.com.';
  return null;
}

export function validatePassword(password: string): string | null {
  if (password.length === 0) return 'Enter a password.';
  if (password.length < 8) return 'Your password must be at least 8 characters.';
  if (password.length > 72) return 'Your password must be 72 characters or fewer.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    return 'Use at least one letter and one number.';
  }
  return null;
}

export function validateConfirm(password: string, confirm: string): string | null {
  if (confirm.length === 0) return 'Re-enter your password.';
  if (confirm !== password) return 'The passwords do not match.';
  return null;
}