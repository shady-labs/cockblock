import { Input } from '../shared/controls';
import { useState } from 'react';
import { ActionForm, Brand } from '../shared/components';
import { ThemeButton } from '../shared/preferences';
import type { Request } from '../shared/http';

export default function Auth({ request, complete, initialLogin, admin, error }: {
  request: Request; complete(): void; initialLogin: boolean; admin: boolean; error?: string;
}) {
  const [login, setLogin] = useState(initialLogin || admin);
  const title = admin ? 'Confirm admin access' : login ? 'Sign in to Down Bad' : 'Create your workspace';

  async function authenticate(form: FormData) {
    const key = window.PublicKeyCredential;
    if (!key?.parseCreationOptionsFromJSON || !key.parseRequestOptionsFromJSON || !navigator.credentials) {
      throw new Error('Open Down Bad in a current browser that supports passkeys.');
    }
    const route = login ? '/app/auth/login' : '/app/auth/register';
    const payload = Object.fromEntries(form);
    const credential = login
      ? await navigator.credentials.get({ publicKey: key.parseRequestOptionsFromJSON(
          await request<PublicKeyCredentialRequestOptionsJSON>(route + '/options', 'POST', payload)) })
      : await navigator.credentials.create({ publicKey: key.parseCreationOptionsFromJSON(
          await request<PublicKeyCredentialCreationOptionsJSON>(route + '/options', 'POST', payload)) });
    if (!(credential instanceof PublicKeyCredential)) throw new Error('Select a passkey and try again.');
    await request(route + '/verify', 'POST', credential.toJSON());
    if (admin) location.replace('/admin');
    else complete();
  }

  return <main className="auth-layout">
    <section className="auth-brand">
      <div className="auth-heading"><Brand /><ThemeButton /></div>
      <div className="auth-copy"><h1>Know when things go down bad.</h1>
        <p>Monitor endpoints and get alerts, or keep people informed with a standalone status page.</p></div>
      <div className="auth-signal" aria-hidden="true">
        <svg viewBox="0 0 360 120" preserveAspectRatio="xMidYMid meet">
          <path className="auth-trace-ok" d="M0 42h24v-8h24v8h24v-16h24v16h24" />
          <path className="auth-trace-down" d="M120 42h24v60h24v-12h24v12h24v-68h24" />
          <path className="auth-trace-ok" d="M240 34h24v8h24v-8h24v8h48" />
        </svg>
      </div>
    </section>
    <section className="auth-content"><div className="auth-card">
      {!admin && <div className="switcher" aria-label="Account access">
        <button type="button" className={!login ? 'active' : ''} aria-pressed={!login} onClick={() => setLogin(false)}>Create account</button>
        <button type="button" className={login ? 'active' : ''} aria-pressed={login} onClick={() => setLogin(true)}>Sign in</button>
      </div>}
      <h2>{title}</h2>
      <p>Use a passkey from your device or password manager.</p>
      {error && <p className="error-message" role="alert">{error}</p>}
      <ActionForm key={String(login)} label={login ? 'Sign in with a passkey' : 'Create account with a passkey'} submit={authenticate}>
        {!login && <>
          <label>Workspace name<Input name="name" maxLength={60} placeholder="Acme Engineering" required /></label>
          <label>Username<Input name="handle" maxLength={32} minLength={3} spellCheck={false} autoComplete="username webauthn" placeholder="acme-eng" required /></label>
        </>}
      </ActionForm>
      <p><a className="link-inline" href="/demo">Try the interactive demo</a></p>
    </div></section>
  </main>;
}
