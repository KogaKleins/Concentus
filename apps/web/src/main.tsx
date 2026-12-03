import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import './styles.css';
import { ArrowRight, AudioLines } from 'lucide-react';
import { StrictMode } from 'react';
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

function Foundation({
  missing,
  appearance,
}: {
  missing: boolean;
  appearance: AppearanceSettings;
}) {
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
            {missing
              ? 'Escolha uma seção para continuar.'
              : 'Plataforma de gestão orquestral.'}
          </p>
          <RouteLink className="button" href={missing ? '/' : '/demo'}>
            {missing ? 'Voltar ao início' : 'Explorar protótipos'}
            <ArrowRight size={17} aria-hidden="true" />
          </RouteLink>
        </div>
        <div className="foundation-mark" aria-hidden="true">
          <AudioLines strokeWidth={1} />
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
  const demo = path === '/demo' || path.startsWith('/demo/');
  const organizationKey = organizationId(url.searchParams.get('orquestra') ?? '');
  usePageFocus(location, demo ? 'Protótipos S01 · Concentus' : 'Concentus');

  return (
    <>
      <a href="#conteudo" className="skip-link">
        Ir ao conteúdo
      </a>
      {demo ? (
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
