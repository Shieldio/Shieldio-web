// Exercise the shared engine, deep links, dialog return and existing storage scopes.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {JSDOM} = require(process.env.JSDOM_TEST_PACKAGE || 'jsdom');
const source = name => readFileSync(new URL('../assets/js/' + name, import.meta.url), 'utf8');
const engine = source('guide-engine.js'), data = source('guide-data-parkovaci-asistent.js');
const markup = '<div id="guide-app"><div class="wrap"><div id="guide-progress"></div><div id="guide-steps"></div></div></div>';
const setup = (html, path) => {
  const dom = new JSDOM(html, {url: 'https://shieldio.cz' + path, runScripts: 'outside-only'});
  dom.window.matchMedia = () => ({matches: true});
  dom.window.HTMLElement.prototype.scrollIntoView = () => {};
  return dom;
};
for (const lang of ['cs', 'en']) {
  const dom = setup(markup, '/instructions/baseline/red/parkovaci-asistent/#step=connect-hcsr04');
  const w = dom.window;
  w.localStorage.setItem('shieldio-lang', lang);
  w.eval(data); w.eval(engine);
  assert.match(w.document.querySelector('.guide-step-title').textContent, /ultrazvuk/);
  assert.equal(w.document.querySelectorAll('.assembly-target.is-current').length, 0);
  assert.ok(w.document.querySelector('.assembly-text-only'), 'Text instructions remain when V4 placement photography is missing');
  assert.match(w.document.querySelector('figcaption').textContent, /V3/);
  assert.match(w.document.querySelector('figcaption').textContent, /V4/);
  w.document.querySelector('[data-action="ok"]').click();
  assert.equal(w.location.hash, '#step=connect-oled');
  assert.equal(w.document.querySelectorAll('.assembly-target.is-done').length, 0);
  assert.match(w.document.querySelector('.guide-step-title').textContent, /displej|display|OLED/i);
  w.document.querySelector('[data-action="ok"]').click();
  assert.equal(w.location.hash, '#step=connect');
  w.document.querySelector('[data-action="ok"]').click();
  const link = w.document.querySelector('a[href*="preset=parkovani"]');
  assert.equal(link.target, '');
  assert.equal(new URL(link.href).searchParams.get('reveal'), '1');
  // The old guide's saved index cannot override a direct link.
  w.history.replaceState(null, '', '#step=connect-hcsr04');
  w.dispatchEvent(new w.PopStateEvent('popstate'));
  assert.equal(w.document.querySelectorAll('.assembly-target.is-done').length, 0);
  dom.window.close();
}
{
  const dom = setup('<button id="opener">Osazení</button><textarea id="program">upravený program</textarea>', '/instructions/blokovy-editor.html?preset=parkovani');
  const w = dom.window;
  w.HTMLDialogElement.prototype.showModal = function() {this.open = true;};
  w.HTMLDialogElement.prototype.close = function() {this.open = false;};
  const stored = JSON.stringify({workspace: {blocks: [{type: 'math_number', fields: {NUM: 42}}]}});
  w.localStorage.setItem('shieldio-workspace-v1:preset:parkovani', stored);
  w.localStorage.setItem('shieldio-guide-parkovaci-asistent', '{"started":true,"stepIndex":5}');
  const guideState = w.localStorage.getItem('shieldio-guide-parkovaci-asistent');
  w.eval(data); w.eval(engine); w.eval(source('project-assembly.js'));
  const opener = w.document.querySelector('#opener');
  opener.focus(); w.SHIELDIO_OPEN_ASSEMBLY();
  assert.equal(w.document.querySelector('dialog').open, true);
  w.document.querySelector('.term').click();
  assert.equal(w.document.querySelector('#guide-modal-overlay').parentElement, w.document.querySelector('dialog'), 'glossary stays inside the active native dialog');
  w.document.querySelector('.modal-close').click();
  assert.match(w.document.querySelector('#guide-progress').textContent, /1.*3/);
  for (let i=0; i<3; i++) w.document.querySelector('[data-action="ok"]').click();
  assert.equal(w.document.querySelector('dialog').open, false);
  assert.equal(w.document.activeElement, opener);
  assert.equal(w.document.querySelector('#program').value, 'upravený program');
  assert.equal(w.localStorage.getItem('shieldio-workspace-v1:preset:parkovani'), stored);
  assert.equal(w.localStorage.getItem('shieldio-guide-parkovaci-asistent'), guideState);
  w.SHIELDIO_OPEN_ASSEMBLY();
  w.document.querySelector('dialog').dispatchEvent(new w.Event('cancel', {cancelable: true}));
  assert.equal(w.document.querySelector('dialog').open, false);
  dom.window.close();
}
{
  const dom = setup('', '/instructions/blokovy-editor.html?preset=parkovani');
  const w = dom.window, id = 'a'.repeat(36);
  w.localStorage.setItem('shieldio-guide-work:parkovani', id);
  w.localStorage.setItem('shieldio-creation:' + id, JSON.stringify({id, project: 'parkovani', title: 'Moje parkování'}));
  w.eval(source('creative-entry.js'));
  assert.equal(w.SHIELDIO_CREATIVE_ENTRY.id, id);
  assert.equal(new URL(w.location.href).searchParams.get('work'), id);
  dom.window.close();
}
console.log('Assembly: shared steps, CS/EN controls, revision evidence, deep links, dialog completion/Escape, program preservation and saved-work resume passed.');
// A cached module may execute after DOMContentLoaded, or before its adapter.
{
  const dom = setup('<div id="creativeDock"></div><div id="creativeEditorActions"></div><div id="creativePanel"></div>', '/instructions/blokovy-editor.html');
  const w = dom.window;
  let ready = 'complete';
  Object.defineProperty(w.document, 'readyState', {get: () => ready});
  w.bootCount = 0;
  const bootstrap = source('creative-editor.mjs').split('function start()')[0].replace(/^import .*;$/gm, '');
  w.eval(bootstrap + '\nfunction start() {window.bootCount++;}');
  assert.equal(w.bootCount, 0);
  w.SHIELDIO_CREATIVE_ENTRY = {id: ''};
  w.SHIELDIO_CREATION_EDITOR = {};
  w.dispatchEvent(new w.Event('shieldio:creation-editor-ready'));
  assert.equal(w.bootCount, 0, 'wait for Blockly workspace as well as the adapter');
  w.SHIELDIO_EDITOR = {};
  w.dispatchEvent(new w.Event('shieldio:editor-ready'));
  assert.equal(w.bootCount, 1);
  w.dispatchEvent(new w.Event('shieldio:editor-ready'));
  assert.equal(w.bootCount, 1, 'adviser starts only once');
  dom.window.close();
}
