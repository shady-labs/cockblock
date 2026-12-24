import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('public', {recursive:true});
cpSync('src/client', 'public/app', {recursive:true});
for (const file of ['styles/theme.css','styles/status.css','assets/overline.svg','pages/status-history.js']) {
  cpSync('src/client/' + file, 'public/' + file.split('/').at(-1));
}
