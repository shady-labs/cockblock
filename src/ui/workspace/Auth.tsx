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
  const [choosing,choose]=useState(Boolean(connect && !admin));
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
      <div className="auth-copy"><h1>{connect?'Connect a server.':'Know when things go down bad.'}</h1>
        <p>{connect?'Choose your account, review the server and wait for its first report.':'Monitor endpoints and get alerts, or keep people informed with a standalone status page.'}</p></div>
      <div className="auth-signal" aria-hidden="true">
        <BlockGraph columns={[6,7,6,7,8,6,6,7,8,7,4,2,1,2,3,6,8,7,6,7,7,8,7,7].map(level => ({
          level, tone: level < 3 ? 'down' : level < 5 ? 'degraded' : 'healthy',
        }))} />
      </div>
    </section>
    <section className="auth-content"><div className="auth-card">
      {choosing ? <div className="account-entry">
        <h2>Let’s connect your server.</h2>
        <p>New to down bad? Create a workspace with a passkey. You’ll return here to review the installation.</p>
        <button className="button primary" onClick={()=>{setLogin(false);choose(false);}}>Create a free account</button>
        <button className="button secondary" onClick={()=>{setLogin(true);choose(false);}}>Already have an account? Sign in</button>
        <small>Keep the installer open. Account access alone won’t install anything.</small>
      </div> : <>
      {!admin && <div className="switcher" aria-label="Account access">
        <button type="button" className={!login ? 'active' : ''} aria-pressed={!login} onClick={() => setLogin(false)}>Create account</button>
        <button type="button" className={login ? 'active' : ''} aria-pressed={login} onClick={() => setLogin(true)}>Sign in</button>
      </div>}
      <h2>{title}</h2>
      <p>{connect ? 'Keep the installer open. After this step, check the server name and workspace before connecting.' : 'Use a passkey from your device or password manager.'}</p>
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
      {!connect && <p><a className="link-inline" href="/demo">Try the interactive demo</a></p>}
      </>}
    </div></section>
  </main>;
}
