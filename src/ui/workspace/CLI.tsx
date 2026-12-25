import {useCallback, useState} from 'react';
import {cliCommands} from '../shared/cli';
import {cliAvailable} from '../shared/http';
import {useResource} from '../shared/useResource';
import {Snippet} from './DeveloperTools';

function Installer({demo,windows}:{demo:boolean;windows:boolean}) {
  const load=useCallback(async(signal:AbortSignal)=>!demo && cliAvailable(windows,signal),[windows,demo]);
  const {data,error,refresh}=useResource(load,0);
  if (data) return <Snippet code={windows?cliCommands.powershell:cliCommands.shell}/>;
  if (demo) return <p>Demo · Sign in to check installer availability.</p>;
  if (data===undefined && !error) return <p role="status">Checking installer…</p>;
  return <p role="status">Signed installer unavailable. Use the manual build below. <button className="button compact secondary" onClick={refresh}>Check again</button></p>;
}

export function CLI({demo}:{demo:boolean}) {
  const [windows,setWindows]=useState(()=>/Windows/i.test(navigator.userAgent));
  return <div className="dev-grid">
    <section className="card card-body dev-tools">
      <h2>1 · Install the CLI</h2>
      <div className="actions" role="group" aria-label="Operating system">
        {['macOS / Linux','Windows'].map((os,i)=><button key={os} aria-pressed={windows===Boolean(i)}
          className={windows===Boolean(i)?'button primary compact':'button secondary compact'}
          onClick={()=>setWindows(Boolean(i))}>{os}</button>)}
      </div>
      <p>{windows?'PowerShell 7.4+':'Shell with curl and sha256sum or shasum'} · Detects x64 (amd64) or ARM64. Review the script before running it.</p>
      <p>Use an authenticated GitHub CLI with <code>gh attestation verify</code> support.</p>
      <Installer key={String(windows)} demo={demo} windows={windows}/>
      <details><summary>Manual build</summary>
      <p>Use Git and Go 1.25+ in a new directory. Review the checkout before installing.</p>
      <Snippet code={cliCommands.manual}/></details>
    </section>
    <section className="card card-body dev-tools">
      <h2>2 · Verify and connect</h2>
      <p>Add <code>$HOME/.local/bin</code> to PATH, or your Go bin directory for manual builds. Expect the published release version from the signed installer or dev for a local build. Check the <a href="https://github.com/shady-labs/downbad-infra/releases">release</a>.</p>
      <Snippet code={cliCommands.verify}/>
      <p>Open the login link from your terminal. Select one workspace, check the permissions and enter your terminal code. Review access under Connections.</p>
      <a href="/docs#cli">CLI guide ↗</a>
    </section>
  </div>;
}
