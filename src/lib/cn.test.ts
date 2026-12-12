import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('une clases y resuelve conflictos de tailwind', () => {
    expect(cn('px-2 py-1', 'px-4')).toBe('py-1 px-4');
  });
  it('ignora valores falsy', () => {
    const off = false as boolean;
    expect(cn('a', off && 'b', undefined, null, 'c')).toBe('a c');
  });
});
