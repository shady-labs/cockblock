import { adminLogin, auth } from '../lib/api.mjs';
import { session } from '../lib/session.mjs';
import { byId, dialog, workspaceActions } from '../components/elements.mjs';

function showAuth() {
  byId('palette').close();
  session.account = null;
  session.refreshNumber++;
  if (dialog.open) dialog.close();
  workspaceActions.open = false;
  byId('auth').hidden = false;
  byId('dashboard').hidden = true;
  byId('loading').hidden = true;
}

function selectAuth(tab) {
  byId('signup').hidden = tab !== 'create';
  byId('signin').hidden = tab !== 'login';
  byId('auth-error').hidden = true;
  for (const control of document.querySelectorAll('[data-auth-tab]')) {
    const selected = control.dataset.authTab === tab;
    control.classList.toggle('active', selected);
    control.setAttribute('aria-pressed', String(selected));
  }
}

function passkeyError(error) {
  if (error.name === 'NotAllowedError') return 'The passkey prompt was closed or timed out. Try again.';
  if (error.name === 'InvalidStateError') return 'This device already has a passkey for this account. Try signing in.';
  return error.message;
}

async function authenticate(form, action, init) {
  const submit = form.querySelector('[type=submit]');
  const errorBox = byId('auth-error');
  submit.disabled = true;
  errorBox.hidden = true;
  try {
    const credentialType = window.PublicKeyCredential;
    if (!credentialType?.parseCreationOptionsFromJSON || !credentialType?.parseRequestOptionsFromJSON || !navigator.credentials) {
      throw new Error('Open Overline in a current browser that supports passkeys.');
    }
    const data = action === 'register' ? Object.fromEntries(new FormData(form)) : {};
    const options = await auth('/' + action + '/options', 'POST', data);
    const credential = action === 'register'
      ? await navigator.credentials.create({ publicKey: credentialType.parseCreationOptionsFromJSON(options) })
      : await navigator.credentials.get({ publicKey: credentialType.parseRequestOptionsFromJSON(options) });
    if (!credential) throw new Error('A passkey was not selected. Try again.');
    await auth('/' + action + '/verify', 'POST', credential.toJSON());
    if (adminLogin) return location.replace('/admin');
    await init();
  } catch (error) {
    errorBox.textContent = passkeyError(error);
    errorBox.hidden = false;
  } finally {
    submit.disabled = false;
  }
}


export { authenticate, selectAuth, showAuth };
