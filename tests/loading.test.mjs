import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {appHtml,homeHtml} from '../dist/render.mjs';

test('startup and radar show one labeled status with a decorative pixel bot',()=>{
  for(const html of [appHtml('workspace'),appHtml('demo'),appHtml('admin'),appHtml('visit'),homeHtml(),homeHtml('/radar'),homeHtml('/radar/github')]){
    assert.equal(html.match(/class="pixel-bot"/g)?.length,1);
    assert.match(html,/class="pixel-loader (screen|inline)-loader" role="status"/);
    assert.match(html,/class="pixel-bot" aria-hidden="true"/);
    assert.match(html,/is loading…|Loading live checks…/);
  }
});

test('both themes ship all ten frames and reduced motion has a static pose',()=>{
  const css=readFileSync('public/assets/app.css','utf8');
  const path=css.match(/pixel-bot-[A-Z0-9]+\.png/)?.[0];
  assert.ok(path);
  const png=readFileSync('public/assets/'+path);
  assert.equal(png.readUInt32BE(16),1300);
  assert.equal(png.readUInt32BE(20),88);
  assert.match(css,/prefers-reduced-motion:\s*no-preference\)\s*\{\.pixel-bot/);
});

test('AI setup prompt is readable before the controls become interactive',()=>{
  const section=homeHtml().split('id="ai"')[1].split('</section>')[0];
  assert.ok(section.includes('Set up monitoring for me using'));
  const controls=section.match(/<button[^>]*>/g);
  assert.equal(controls.length,6);
  assert.ok(controls.every(button=>button.includes('disabled')));
});
