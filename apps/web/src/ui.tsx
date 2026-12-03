import { AudioLines } from 'lucide-react';
import type { ComponentProps } from 'react';
import { followRoute } from './routes';

export function RouteLink(props: ComponentProps<'a'>) {
  return <a {...props} onClick={followRoute} />;
}

export function Brand() {
  return (
    <RouteLink href="/" className="brand" aria-label="Concentus · Início">
      <span className="brand-mark">
        <AudioLines size={20} aria-hidden="true" />
      </span>
      <span>Concentus</span>
    </RouteLink>
  );
}
