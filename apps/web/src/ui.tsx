import logoLight from './design-system/brand/concentus-claro.svg?url';
import logoDark from './design-system/brand/concentus-escuro.svg?url';
import type { ComponentProps } from 'react';
import { followRoute } from './routes';

export function RouteLink(props: ComponentProps<'a'>) {
  return <a {...props} onClick={followRoute} />;
}

export function Brand({ darkSurface = false }: { darkSurface?: boolean } = {}) {
  return (
    <RouteLink href="/" className="brand" aria-label="Concentus · Início">
      <span className={darkSurface ? 'brand-art brand-art--dark-surface' : 'brand-art'}>
        <img className="brand-logo brand-logo--light" src={logoLight} alt="" />
        <img className="brand-logo brand-logo--dark" src={logoDark} alt="" />
      </span>
    </RouteLink>
  );
}
