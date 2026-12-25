import {useState} from 'react';

export function DiagnosticCopy({report}:{report:string}) {
  const [notice,setNotice] = useState('');
  return <>
    <button className="button secondary compact" type="button"
      title="Copy a diagnostic report without names, URLs or free text"
      onClick={async () => {
        try {await navigator.clipboard.writeText(report); setNotice('Copied · names and free text omitted');}
        catch {setNotice('Clipboard access denied. Allow clipboard access and retry.');}
      }}>Copy for AI</button>
    <small role="status">{notice}</small>
  </>;
}
