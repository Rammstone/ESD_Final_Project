import { describe, it, expect } from 'vitest';
import { validateContact, validateEducation, validateWork, formatMonth, isRealDate, normaliseContact } from '../lib/validate.js';

describe('validateContact', () => {
  it('accepts valid and empty numbers', () => {
    for (const v of ['9876543210', '+91 98765-43210', '', '   ']) expect(validateContact(v)).toBeNull();
  });
  it('rejects invalid numbers', () => {
    for (const v of ['abc', '12345', '1234567890123456', '++91123456789', '98765 4321a']) expect(validateContact(v)).toBeTruthy();
  });
  it('normalises', () => expect(normaliseContact(' +91 98765-43210 ')).toBe('+919876543210'));
});

describe('validateEducation', () => {
  const ok = { degree: 'MBA', collegeName: 'IIM B', address: 'Bengaluru', joiningYear: '2022', passingYear: '2024' };
  it('accepts a valid form', () => expect(validateEducation(ok)).toEqual({}));
  it('requires everything', () => expect(Object.keys(validateEducation({})).sort())
    .toEqual(['address', 'collegeName', 'degree', 'joiningYear', 'passingYear']));
  it('checks year order and range', () => {
    expect(validateEducation({ ...ok, passingYear: '2020' }).passingYear).toMatch(/earlier/);
    expect(validateEducation({ ...ok, joiningYear: '1900' }).joiningYear).toBeTruthy();
    expect(validateEducation({ ...ok, joiningYear: '20x2' }).joiningYear).toBeTruthy();
  });
});

describe('validateWork', () => {
  const ok = { organisationId: '1', position: 'Engineer', joiningDate: '2021-01-01', leavingDate: '2022-01-01', currentlyWorking: false };
  it('accepts valid', () => expect(validateWork(ok)).toEqual({}));
  it('accepts current job without leaving date', () => expect(validateWork({ ...ok, leavingDate: '', currentlyWorking: true })).toEqual({}));
  it('requires a leaving date unless current', () => expect(validateWork({ ...ok, leavingDate: '' }).leavingDate).toBeTruthy());
  it('rejects bad dates', () => {
    expect(validateWork({ ...ok, joiningDate: '2999-01-01' }).joiningDate).toMatch(/future/);
    expect(validateWork({ ...ok, leavingDate: '2020-01-01' }).leavingDate).toMatch(/before/);
    expect(validateWork({ ...ok, joiningDate: '2021-02-30' }).joiningDate).toBeTruthy();
  });
  it('requires organisation and position', () => {
    const e = validateWork({ ...ok, organisationId: '', position: ' ' });
    expect(e.organisationId).toBeTruthy();
    expect(e.position).toBeTruthy();
  });
});

describe('dates', () => {
  it('formats without timezone drift', () => {
    expect(formatMonth('2024-12-31')).toBe('Dec 2024');
    expect(formatMonth('2024-01-01')).toBe('Jan 2024');
    expect(formatMonth(null)).toBe('');
  });
  it('detects impossible dates', () => { expect(isRealDate('2023-02-29')).toBe(false); expect(isRealDate('2024-02-29')).toBe(true); });
});
