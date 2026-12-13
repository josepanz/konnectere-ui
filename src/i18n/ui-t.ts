import { useT, type TFunction } from './i18n-provider';
import { uiMessages } from './ui-messages';

/** Traductor del namespace `ui` (referencia `uiMessages` para que el catálogo se registre siempre). */
export function useUiT(): TFunction {
  return useT(uiMessages.ns);
}
