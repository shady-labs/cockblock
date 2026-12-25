// Run against a disposable, empty localhost web + Go + PostgreSQL fixture only.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const origin='http://localhost:34875';
const browser=await chromium.launch({channel:'chrome'});
try {
  const page=await browser.newPage();
  page.setDefaultTimeout(8000);
  const client=await page.context().newCDPSession(page);
  await client.send('WebAuthn.enable');
  const add=()=>client.send('WebAuthn.addVirtualAuthenticator',{options:{
    protocol:'ctap2',transport:'internal',hasResidentKey:true,hasUserVerification:true,
    isUserVerified:true,automaticPresenceSimulation:true,
  }});
  const first=await add();
  const button=name=>page.getByRole('button',{name,exact:true});
  const handle='backup-'+Date.now().toString(36);
  await page.goto(origin+'/app');
  assert.equal(new URL(page.url()).origin,origin);
  await page.getByLabel('Workspace name').fill('Backup rehearsal');
  await page.getByLabel('Username').fill(handle);
  await button('Create account with a passkey').click();
  await button('Workspace & account').click();
  await button('Passkeys').click();
  await page.getByText('Saved passkeys (1)').waitFor();
  await page.evaluate(()=>{
    Object.defineProperty(navigator.credentials,'get',{configurable:true,value:async()=>{throw new DOMException('Cancelled','NotAllowedError');}});
  });
  await page.getByRole('dialog').getByRole('button',{name:'Add backup passkey'}).click();
  await page.getByText(/Passkey prompt cancelled/).waitFor();
  await page.evaluate(()=>delete navigator.credentials.get);
  await page.route('**/app/auth/passkeys/register',async route=>{
    const response=await route.fetch();
    assert.equal(response.status(),200);
    await client.send('WebAuthn.removeVirtualAuthenticator',first);
    await add();
    await route.fulfill({response});
  });
  await page.getByRole('dialog').getByRole('button',{name:'Add backup passkey'}).click();
  await page.getByText('Backup passkey saved.').waitFor();
  await page.getByText('Saved passkeys (2)').waitFor();
  await page.keyboard.press('Escape');
  await button('Workspace & account').click();
  await button('Sign out').click();
  await button('Sign in with a passkey').click();
  await button('Workspace & account').click();
  await page.getByText('Backup rehearsal · Current').waitFor();
  await button('Passkeys').click();
  await page.evaluate(()=>Object.defineProperty(window,'PublicKeyCredential',{value:undefined}));
  await page.getByRole('dialog').getByRole('button',{name:'Add backup passkey'}).click();
  await page.getByText(/current browser that supports passkeys/).waitFor();
  console.log('Backup passkey · cancellation, fresh verification, sign-in on second authenticator and unsupported browser passed');
} finally {await browser.close();}
