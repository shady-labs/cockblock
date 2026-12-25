import {PasskeyHelp, friendlyPasskeyError, requirePasskeys} from './Passkeys';
import {announceChange} from '../shared/access';
import { BlockGraph } from '../shared/BlockGraph';
import { Input } from '../shared/controls';
import { useState } from 'react';
import { ActionForm, Brand } from '../shared/components';
import { ThemeButton } from '../shared/preferences';
import type { Request } from '../shared/http';

export default function Auth({ request, complete, initialLogin, admin, connect, error }: {
  request: Request; complete(): void; initialLogin: boolean; admin: boolean; connect?: boolean; error?: string;
}) {
  const [login, setLogin] = useState(initialLogin || admin);
  const title = admin ? 'Confirm admin access' : login ? 'Sign in to down bad' : 'Create your workspace';

  async function authenticate(form: FormData) {
    const key = requirePasskeys();
    const route = login ? '/app/auth/login' : '/app/auth/register';
    const payload = Object.fromEntries(form);
    const credential = login
      ? await navigator.credentials.get({ publicKey: key.parseRequestOptionsFromJSON(
          await request<PublicKeyCredentialRequestOptionsJSON>(route + '/options', 'POST', payload)) })
      : await navigator.credentials.create({ publicKey: key.parseCreationOptionsFromJSON(
          await request<PublicKeyCredentialCreationOptionsJSON>(route + '/options', 'POST', payload)) });
    if (!(credential instanceof PublicKeyCredential)) throw new Error('Select a passkey and try again.');
    await request(route + '/verify', 'POST', credential.toJSON());
    announceChange('session');
    if (admin) location.replace('/admin');
    else complete();
  }

  return <main className="auth-layout">
    <section className="auth-brand">
      <div className="auth-heading"><Brand /><ThemeButton /></div>
      <div className="auth-copy"><h1>Know when things go down bad.</h1>
        <p>Monitor endpoints and get alerts, or keep people informed with a standalone status page.</p></div>
      <div className="auth-signal" aria-hidden="true">
        <BlockGraph columns={[6,7,6,7,8,6,6,7,8,7,4,2,1,2,3,6,8,7,6,7,7,8,7,7].map(level => ({
          level, tone: level < 3 ? 'down' : level < 5 ? 'degraded' : 'healthy',
        }))} />
      </div>
    </section>
    <section className="auth-content"><div className="auth-card">
      {!admin && <div className="switcher" aria-label="Account access">
        <button type="button" className={!login ? 'active' : ''} aria-pressed={!login} onClick={() => setLogin(false)}>Create account</button>
        <button type="button" className={login ? 'active' : ''} aria-pressed={login} onClick={() => setLogin(true)}>Sign in</button>
      </div>}
      <h2>{title}</h2>
      <p>{connect ? 'Use a passkey to choose where to monitor your machine. You’ll review the installation before connecting.' : 'Use a passkey from your device or password manager.'}</p>
      {login ? <details><summary>Can’t use your passkey?</summary>
        <p>Retry a cancelled prompt or choose another device in your browser. Open the same address you used to register.</p>
        <PasskeyHelp/>
      </details> : <><PasskeyHelp/><p>After signup, open your workspace menu → Passkeys to add a backup.</p></>}
      {error && <p className="error-message" role="alert">{error}</p>}
      <ActionForm key={String(login)} label={login ? 'Sign in with a passkey' : 'Create account with a passkey'} submit={async data=>{try { await authenticate(data); } catch (err) {throw friendlyPasskeyError(err);}}}>
        {!login && <>
          <label>Workspace name<Input name="name" maxLength={60} placeholder="Acme Engineering" required /></label>
          <label>Username<Input name="handle" maxLength={32} minLength={3} spellCheck={false} autoComplete="username webauthn" placeholder="acme-eng" required /></label>
        </>}
      </ActionForm>
      <p><a className="link-inline" href="/demo">Try the interactive demo</a></p>
    </div></section>
  </main>;
}
