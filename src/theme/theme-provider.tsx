import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Brand } from './brand';
import { BRAND_ATTRIBUTE, brandToCss } from './css';
import { brands as builtInBrands, defaultBrand } from './brands';

export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedMode = 'light' | 'dark';

export interface ThemeContextValue {
  brand: Brand;
  /** Marcas disponibles para el selector. */
  brands: readonly Brand[];
  mode: ThemeMode;
  /** Modo efectivo (`system` resuelto con `prefers-color-scheme`). */
  resolvedMode: ResolvedMode;
  setBrand: (id: string) => void;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

export interface ThemeProviderProps {
  children: ReactNode;
  /**
   * Marca inicial (la persistida en localStorage tiene prioridad al montar). Si la prop cambia
   * después, el nuevo valor se aplica (y se persiste, como `setBrand`).
   */
  brand?: Brand;
  /** Marcas seleccionables. Por defecto, las 3 de ejemplo. */
  brands?: readonly Brand[];
  /**
   * Modo inicial (el persistido tiene prioridad al montar). Por defecto `system`. Si la prop
   * cambia después, el nuevo valor se aplica (y se persiste, como `setMode`).
   */
  mode?: ThemeMode;
  /** Prefijo de las claves de localStorage. Por defecto `knx:ui`. */
  storageKey?: string;
  /** Desactiva la persistencia en localStorage. */
  disablePersistence?: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const useIsomorphicLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const STYLE_ID = 'knx-brand-style';

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* almacenamiento no disponible: se ignora */
  }
}

function isMode(value: string | null): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system';
}

function systemMode(): ResolvedMode {
  return typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

/** Ejecuta `callback` cuando `value` cambia respecto del render anterior (no en el montaje). */
function useOnChange<V>(value: V, callback: (value: V) => void): void {
  const previous = useRef(value);
  const latest = useRef(callback);
  useEffect(() => {
    latest.current = callback;
  });
  useEffect(() => {
    if (previous.current === value) return;
    previous.current = value;
    latest.current(value);
  }, [value]);
}

interface PropSyncTargets {
  setBrandId: (id: string) => void;
  setModeState: (mode: ThemeMode) => void;
  disablePersistence: boolean;
  storageKey: string;
}

/** Propaga cambios posteriores de las props `brand`/`mode` al estado (no el montaje inicial). */
function usePropSync(brandId: string, mode: ThemeMode, targets: PropSyncTargets): void {
  const persist = (suffix: 'brand' | 'mode', value: string) => {
    if (!targets.disablePersistence) writeStorage(`${targets.storageKey}:${suffix}`, value);
  };
  useOnChange(brandId, (id) => {
    targets.setBrandId(id);
    persist('brand', id);
  });
  useOnChange(mode, (next) => {
    targets.setModeState(next);
    persist('mode', next);
  });
}

/** Aplica marca y modo al `<html>` y mantiene los tokens de todas las marcas en un `<style>`. */
export function ThemeProvider({
  children,
  brand = defaultBrand,
  brands = builtInBrands,
  mode: initialMode = 'system',
  storageKey = 'knx:ui',
  disablePersistence = false,
}: ThemeProviderProps) {
  const available = useMemo(
    () => (brands.some((item) => item.id === brand.id) ? brands : [brand, ...brands]),
    [brands, brand],
  );
  const [brandId, setBrandId] = useState<string>(() => {
    const stored = disablePersistence ? null : readStorage(`${storageKey}:brand`);
    return stored !== null && available.some((item) => item.id === stored) ? stored : brand.id;
  });
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const stored = disablePersistence ? null : readStorage(`${storageKey}:mode`);
    return isMode(stored) ? stored : initialMode;
  });
  const [system, setSystem] = useState<ResolvedMode>(systemMode);

  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const list = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystem(list.matches ? 'dark' : 'light');
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, []);

  usePropSync(brand.id, initialMode, { setBrandId, setModeState, disablePersistence, storageKey });

  const activeBrand = available.find((item) => item.id === brandId) ?? brand;
  const resolvedMode: ResolvedMode = mode === 'system' ? system : mode;

  useIsomorphicLayoutEffect(() => {
    let style = document.getElementById(STYLE_ID);
    if (!style) {
      style = document.createElement('style');
      style.id = STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent = available.map((item) => brandToCss(item)).join('\n');
  }, [available]);

  useIsomorphicLayoutEffect(() => {
    const root = document.documentElement;
    root.setAttribute(BRAND_ATTRIBUTE, activeBrand.id);
    root.classList.remove('light', 'dark');
    root.classList.add(resolvedMode);
  }, [activeBrand.id, resolvedMode]);

  const setBrand = useCallback(
    (id: string) => {
      if (!available.some((item) => item.id === id)) return;
      setBrandId(id);
      if (!disablePersistence) writeStorage(`${storageKey}:brand`, id);
    },
    [available, disablePersistence, storageKey],
  );
  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next);
      if (!disablePersistence) writeStorage(`${storageKey}:mode`, next);
    },
    [disablePersistence, storageKey],
  );
  const toggleMode = useCallback(
    () => setMode(resolvedMode === 'dark' ? 'light' : 'dark'),
    [resolvedMode, setMode],
  );

  const value = useMemo<ThemeContextValue>(
    () => ({
      brand: activeBrand,
      brands: available,
      mode,
      resolvedMode,
      setBrand,
      setMode,
      toggleMode,
    }),
    [activeBrand, available, mode, resolvedMode, setBrand, setMode, toggleMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** Acceso al tema actual. Debe usarse dentro de `ThemeProvider`. */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return ctx;
}
