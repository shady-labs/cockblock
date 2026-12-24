import { useState } from 'react';
import { createDemo } from './demo-model.mjs';
import Workspace from './Workspace';

export default function Demo() {
  const [demo] = useState(() => createDemo(new URLSearchParams(location.search).has('outage')));
  return <Workspace demo={demo} />;
}
