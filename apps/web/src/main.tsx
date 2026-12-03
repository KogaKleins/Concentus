import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import './styles.css';
import { ArrowRight } from 'lucide-react';
import symbolDark from './design-system/brand/simbolo-escuro.svg?url';
import { StrictMode, Suspense, lazy, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AppearanceControl,
  useAppearance,
  type AppearanceSettings,
} from './appearance/AppearanceControl';
import { Demo } from './demo/Demo';
import { organizationId } from './demo/fixtures';
import { useLocation, usePageFocus } from './routes';
import { Brand, RouteLink } from './ui';

const DesignLab = import.meta.env.DEV ? lazy(() => import('./design-system/DesignLab')) : null;

function DesignLabRoute({ appearance }: { appearance: AppearanceSettings }) {
  const transferFocus = useRef(false);
  const loadingRef = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    return () => {
      transferFocus.current = document.activeElement === element;
    };
  }, []);
  const contentRef = useCallback((element: HTMLElement | null) => {
    if (element && transferFocus.current) {
      element.focus({ preventScroll: true });
      transferFocus.current = false;
    }
  }, []);

  return (
    DesignLab && (
      <Suspense
        fallback={
          <main id="conteudo" tabIndex={-1} ref={loadingRef}>
            Carregando catálogo…
          </main>
        }
      >
        <DesignLab appearance={appearance} contentRef={contentRef} />
      </Suspense>
    )
  );
}

function Foundation({ missing, appearance }: { missing: boolean; appearance: AppearanceSettings }) {
  return (
    <div className="foundation">
      <header className="foundation-header">
        <Brand />
        <AppearanceControl {...appearance} />
      </header>
      <main id="conteudo" tabIndex={-1} className="foundation-main">
        <div>
          <h1>{missing ? 'Página indisponível' : 'Concentus'}</h1>
          <p>
            {missing ? 'Escolha uma seção para continuar.' : 'Plataforma de gestão orquestral.'}
          </p>
          <RouteLink className="ds-button ds-button--primary" href={missing ? '/' : '/demo'}>
            {missing ? 'Voltar ao início' : 'Explorar protótipos'}
            <ArrowRight size={17} aria-hidden="true" />
          </RouteLink>
          {import.meta.env.DEV && !missing && (
            <p>
              <RouteLink href="/design-lab">Abrir Design Lab</RouteLink>
            </p>
          )}
        </div>
        <div className="foundation-mark" aria-hidden="true">
          <img src={symbolDark} alt="" />
        </div>
      </main>
    </div>
  );
}

function App() {
  const location = useLocation();
  const appearance = useAppearance();
  const url = new URL(location, window.location.origin);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const lab = import.meta.env.DEV && path === '/design-lab';
  const demo = path === '/demo' || path.startsWith('/demo/');
  const organizationKey = organizationId(url.searchParams.get('orquestra') ?? '');
  usePageFocus(
    location,
    lab ? 'Design Lab · Concentus' : demo ? 'Protótipos S01 · Concentus' : 'Concentus',
  );

  return (
    <>
      <a href="#conteudo" className="skip-link">
        Ir ao conteúdo
      </a>
      {lab ? (
        <DesignLabRoute appearance={appearance} />
      ) : demo ? (
        <Demo
          key={organizationKey}
          path={path}
          organizationKey={organizationKey}
          appearance={appearance}
        />
      ) : (
        <Foundation missing={path !== '/'} appearance={appearance} />
      )}
    </>
  );
}

const root = document.getElementById('root');
if (!root) throw new Error('Elemento raiz ausente.');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
