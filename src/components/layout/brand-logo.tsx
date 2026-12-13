import type { ComponentProps } from 'react';
import { cn } from '../../lib/cn';
import { useTheme } from '../../theme/theme-provider';

export interface BrandLogoProps extends ComponentProps<'span'> {
  /** Muestra el nombre de la marca junto al logo. */
  showName?: boolean;
}

/** Logo (y nombre) de la marca activa del `ThemeProvider`. */
export function BrandLogo({ showName = true, className, ...props }: BrandLogoProps) {
  const { brand, resolvedMode } = useTheme();
  const logo = resolvedMode === 'dark' && brand.logoDarkUrl ? brand.logoDarkUrl : brand.logo;
  return (
    <span
      data-slot="brand-logo"
      className={cn('inline-flex items-center gap-2', className)}
      {...props}
    >
      {typeof logo === 'string' ? (
        <img src={logo} alt={showName ? '' : brand.name} className="size-8 rounded-md" />
      ) : (
        logo
      )}
      {showName ? <span className="truncate font-semibold">{brand.name}</span> : null}
    </span>
  );
}
