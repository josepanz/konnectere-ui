import { Monitor, Moon, Sun } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import { IconButton } from '../ui/icon-button';
import { useTheme, type ThemeMode } from '../../theme/theme-provider';
import { useUiT } from '../../i18n/ui-t';

/** Menú para elegir modo claro / oscuro / sistema. Requiere `ThemeProvider`. */
export function ThemeToggle() {
  const t = useUiT();
  const { mode, resolvedMode, setMode } = useTheme();
  const Current = resolvedMode === 'dark' ? Moon : Sun;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton aria-label={t('theme.change')}>
          <Current className="size-4" aria-hidden />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup value={mode} onValueChange={(value) => setMode(value as ThemeMode)}>
          <DropdownMenuRadioItem value="light">
            <Sun aria-hidden /> {t('theme.light')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon aria-hidden /> {t('theme.dark')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor aria-hidden /> {t('theme.system')}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Selector de marca entre las del `ThemeProvider`. */
export function BrandSelector() {
  const t = useUiT();
  const { brand, brands, setBrand } = useTheme();
  return (
    <Select value={brand.id} onValueChange={setBrand}>
      <SelectTrigger className="h-9 w-44" aria-label={t('theme.brand')}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {brands.map((item) => (
          <SelectItem key={item.id} value={item.id}>
            {item.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
