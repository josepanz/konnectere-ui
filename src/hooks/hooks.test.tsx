import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useDebounce } from './use-debounce';
import { useDisclosure } from './use-disclosure';
import { useMediaQuery } from './use-media-query';

describe('useDisclosure', () => {
  it('abre, cierra y alterna', () => {
    const { result } = renderHook(() => useDisclosure());
    expect(result.current.isOpen).toBe(false);
    act(() => result.current.open());
    expect(result.current.isOpen).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.isOpen).toBe(false);
    act(() => result.current.setOpen(true));
    act(() => result.current.close());
    expect(result.current.isOpen).toBe(false);
  });
});

describe('useDebounce', () => {
  afterEach(() => vi.useRealTimers());
  it('retrasa el valor', () => {
    vi.useFakeTimers();
    const { result, rerender } = renderHook(({ value }) => useDebounce(value, 200), {
      initialProps: { value: 'a' },
    });
    rerender({ value: 'b' });
    expect(result.current).toBe('a');
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(result.current).toBe('b');
  });
});

describe('useMediaQuery', () => {
  it('refleja matchMedia y reacciona a cambios', () => {
    let listener: () => void = () => undefined;
    let matches = false;
    vi.spyOn(window, 'matchMedia').mockImplementation(
      () =>
        ({
          get matches() {
            return matches;
          },
          addEventListener: (_: string, cb: () => void) => {
            listener = cb;
          },
          removeEventListener: vi.fn(),
        }) as unknown as MediaQueryList,
    );
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(false);
    matches = true;
    act(() => listener());
    expect(result.current).toBe(true);
    vi.restoreAllMocks();
  });
});
