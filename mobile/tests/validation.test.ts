import { describe, expect, it } from 'vitest';
import {
  validateConfirm,
  validateEmail,
  validateName,
  validatePassword,
} from '../src/lib/validation';

describe('validateName', () => {
  it('accepts normal names', () => {
    expect(validateName('Ana')).toBeNull();
    expect(validateName('  Juan dela Cruz  ')).toBeNull();
  });

  it('rejects empty, too short, and too long names', () => {
    expect(validateName('')).toMatch(/name/i);
    expect(validateName('   ')).toMatch(/name/i);
    expect(validateName('A')).toMatch(/at least 2/);
    expect(validateName('a'.repeat(41))).toMatch(/40 characters/);
  });

  it('accepts exactly 40 characters', () => {
    expect(validateName('a'.repeat(40))).toBeNull();
  });
});

describe('validateEmail', () => {
  it('accepts normal addresses, ignoring surrounding spaces', () => {
    expect(validateEmail('ana@example.com')).toBeNull();
    expect(validateEmail('  a@b.co  ')).toBeNull();
  });

  it('rejects empty and malformed addresses', () => {
    expect(validateEmail('')).toMatch(/email/i);
    expect(validateEmail('abc')).toMatch(/valid email/i);
    expect(validateEmail('a@b')).toMatch(/valid email/i);
    expect(validateEmail('a b@c.com')).toMatch(/valid email/i);
    expect(validateEmail('@example.com')).toMatch(/valid email/i);
  });
});

describe('validatePassword', () => {
  it('accepts 8 or more characters with a letter and a number', () => {
    expect(validatePassword('Grocery123')).toBeNull();
    expect(validatePassword('abcdefg1')).toBeNull();
  });

  it('rejects an empty password', () => {
    expect(validatePassword('')).toMatch(/password/i);
  });

  it('rejects passwords shorter than 8 characters', () => {
    expect(validatePassword('abc123')).toMatch(/at least 8/);
    expect(validatePassword('abcdefg')).toMatch(/at least 8/);
  });

  it('requires both a letter and a number', () => {
    expect(validatePassword('abcdefgh')).toMatch(/letter and one number/);
    expect(validatePassword('12345678')).toMatch(/letter and one number/);
  });

  it('allows up to 72 characters and no more', () => {
    expect(validatePassword('a1'.repeat(36))).toBeNull(); // 72
    expect(validatePassword('a1'.repeat(37))).toMatch(/72 characters/); // 74
  });
});

describe('validateConfirm', () => {
  it('requires the same password twice', () => {
    expect(validateConfirm('Grocery123', 'Grocery123')).toBeNull();
    expect(validateConfirm('Grocery123', 'Grocery124')).toMatch(/do not match/);
    expect(validateConfirm('Grocery123', '')).toMatch(/re-enter/i);
  });
});