import { createElement, type SVGProps } from 'react';
import { CircleHelp } from 'lucide-react';
import { getIcon, type IconName } from './registry';

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  /** Clave del registro de iconos (`NavItem.icon`). */
  name: IconName;
  /** Tamaño en px. Por defecto 16. */
  size?: number;
  /** Etiqueta accesible; si se omite el icono es decorativo (`aria-hidden`). */
  label?: string;
}

/**
 * Renderiza un icono del registro; si la clave no existe muestra un icono de ayuda.
 * Registrar los iconos (`registerIcons`) antes del primer render.
 */
export function Icon({ name, size = 16, label, ...props }: IconProps) {
  return createElement(getIcon(name) ?? CircleHelp, {
    width: size,
    height: size,
    'aria-hidden': label ? undefined : true,
    'aria-label': label,
    role: label ? 'img' : undefined,
    ...props,
  });
}
