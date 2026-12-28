import Link from 'next/link';
import type { ComponentProps } from 'react';
import { buttonClasses, type ButtonOptions } from '@poadio/ui-core';

/** Lien à l'allure de PoadButton (mêmes classes : buttonClasses de @poadio/ui-core) */
export function LinkButton({ severity, variant, size, block, className, ...rest }: ComponentProps<typeof Link> & ButtonOptions) {
  const classes = buttonClasses({ severity, variant, size, block });
  return <Link {...rest} className={className ? `${classes} ${className}` : classes} />;
}
