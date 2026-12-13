import { useEffect, type ReactNode } from 'react';
import { Command as CommandPrimitive } from 'cmdk';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';
import { useUiT } from '../../i18n/ui-t';

export interface CommandPaletteItem {
  id: string;
  label: string;
  /** Agrupa visualmente los items. */
  group?: string;
  keywords?: string[];
  icon?: ReactNode;
  onSelect: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: readonly CommandPaletteItem[];
  placeholder?: string;
  emptyText?: string;
  /** Registra Ctrl/Cmd + K para alternar la paleta. Por defecto true. */
  enableShortcut?: boolean;
}

/** Paleta de comandos (cmdk) en un diálogo. */
export function CommandPalette({
  open,
  onOpenChange,
  items,
  placeholder,
  emptyText,
  enableShortcut = true,
}: CommandPaletteProps) {
  const t = useUiT();
  useEffect(() => {
    if (!enableShortcut) return undefined;
    const handler = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        onOpenChange(!open);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [enableShortcut, open, onOpenChange]);

  const groups = new Map<string, CommandPaletteItem[]>();
  for (const item of items) {
    const key = item.group ?? '';
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent hideClose className="top-1/4 max-w-xl translate-y-0 gap-0 overflow-hidden p-0">
        <DialogTitle className="sr-only">{t('commandPalette.title')}</DialogTitle>
        <DialogDescription className="sr-only">{t('commandPalette.description')}</DialogDescription>
        <CommandPrimitive className="flex flex-col">
          <CommandPrimitive.Input
            placeholder={placeholder ?? t('commandPalette.placeholder')}
            className="h-12 border-b bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
          />
          <CommandPrimitive.List className="max-h-80 overflow-y-auto p-2">
            <CommandPrimitive.Empty className="py-6 text-center text-sm text-muted-foreground">
              {emptyText ?? t('common.noResults')}
            </CommandPrimitive.Empty>
            {[...groups.entries()].map(([group, entries]) => (
              <CommandPrimitive.Group
                key={group}
                heading={group || undefined}
                className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground"
              >
                {entries.map((item) => (
                  <CommandPrimitive.Item
                    key={item.id}
                    value={item.label}
                    keywords={item.keywords}
                    onSelect={() => {
                      onOpenChange(false);
                      item.onSelect();
                    }}
                    className="flex cursor-default items-center gap-2 rounded-sm px-2 py-2 text-sm outline-none select-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"
                  >
                    {item.icon}
                    {item.label}
                  </CommandPrimitive.Item>
                ))}
              </CommandPrimitive.Group>
            ))}
          </CommandPrimitive.List>
        </CommandPrimitive>
      </DialogContent>
    </Dialog>
  );
}
