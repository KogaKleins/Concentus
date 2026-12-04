import { useRef, useState, type FormEvent } from 'react';
import { Button, Checkbox, Field, Notice, PageHeading, TextInput } from '../design-system';
import { RouteLink } from '../ui';
import { formValue, identityError, updateIdentity, type Account } from './identity-client';

export function SignIn({
  onSignIn,
  verified,
}: {
  onSignIn: (account: Account) => void;
  verified: boolean;
}) {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    busy.current = true;
    setPending(true);
    setError('');
    try {
      const { account } = await updateIdentity<{ account: Account }>({
        path: '/login',
        body: {
          email: formValue(data, 'email'),
          password: formValue(data, 'password'),
          remember: data.has('remember'),
        },
      });
      form.reset();
      onSignIn(account);
    } catch (failure) {
      setError(identityError(failure, 'Confira suas credenciais e a confirmação do e-mail.'));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <PageHeading title="Entrar" subtitle="Acesse sua conta Concentus." />
      {verified && (
        <div role="status">
          <Notice tone="success" title="E-mail confirmado">
            Entre com seu e-mail e sua senha.
          </Notice>
        </div>
      )}
      <form onSubmit={submit} className="identity-form">
        <Field label="E-mail">
          <TextInput name="email" type="email" autoComplete="username" required />
        </Field>
        <Field label="Senha">
          <TextInput name="password" type="password" autoComplete="current-password" required />
        </Field>
        <Checkbox name="remember">Manter conectado</Checkbox>
        {error && (
          <div role="alert">
            <Notice tone="danger" title="Não foi possível entrar">
              {error}
            </Notice>
          </div>
        )}
        <Button type="submit" busy={pending}>
          Entrar
        </Button>
      </form>
      <RouteLink className="identity-link" href="/verificar-email">
        Verificar e-mail
      </RouteLink>
    </>
  );
}

export function VerifyEmail({ onVerified }: { onVerified: () => void }) {
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy.current) return;
    const form = event.currentTarget;
    busy.current = true;
    setPending(true);
    setError('');
    try {
      await updateIdentity({
        path: '/verify',
        body: { code: formValue(new FormData(form), 'code').trim() },
      });
      form.reset();
      onVerified();
    } catch (failure) {
      setError(identityError(failure, 'O código de confirmação é inválido ou expirou.'));
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <>
      <PageHeading title="Verificar e-mail" subtitle="Informe o código de confirmação recebido." />
      <form onSubmit={submit} className="identity-form">
        <Field label="Código de confirmação">
          <TextInput
            name="code"
            autoCapitalize="none"
            autoComplete="one-time-code"
            spellCheck={false}
            required
          />
        </Field>
        {error && (
          <div role="alert">
            <Notice tone="danger" title="Não foi possível confirmar">
              {error}
            </Notice>
          </div>
        )}
        <Button type="submit" busy={pending}>
          Confirmar e-mail
        </Button>
      </form>
      <RouteLink className="identity-link" href="/entrar">
        Voltar para entrar
      </RouteLink>
    </>
  );
}
