// Reuses the guide engine and data inside the editor. Blockly is never rebuilt.
(() => {
  const data = window.SHIELDIO_GUIDE;
  if (!data?.assembly) return;
  const params = new URLSearchParams(location.search);
  const supported = params.get('preset') === 'parkovani' || params.get('project') === 'parkovani';
  if (!supported) return;
  const t = (cs, en) => document.documentElement.lang === 'en' ? en : cs;
  let dialog, mounted = false, opener;
  const close = () => {
    dialog?.close();
    if (location.hash.startsWith('#assembly')) history.replaceState(null, '', location.pathname + location.search);
    window.SHIELDIO_EDITOR?.resize();
    opener?.focus();
  };
  window.SHIELDIO_OPEN_ASSEMBLY = () => {
    opener = document.activeElement;
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.className = 'assembly-dialog';
      dialog.setAttribute('aria-labelledby', 'assemblyHeading');
      dialog.innerHTML = `<header><h1 id="assemblyHeading"></h1><button type="button" class="btn btn-ghost" data-close></button></header>
        <div id="assemblyGuide" class="guide-app"><div class="wrap"><div id="guide-progress"></div><div id="guide-steps"></div></div></div>`;
      dialog.querySelector('[data-close]').addEventListener('click', close);
      dialog.addEventListener('cancel', event => {event.preventDefault(); close();});
      document.body.append(dialog);
    }
    dialog.querySelector('h1').textContent = t('Osazení · Parkovací asistent', 'Assembly · Parking assistant');
    dialog.querySelector('[data-close]').textContent = t('Zpět k programu', 'Back to program');
    dialog.showModal();
    if (!mounted) {
      // All paths in scene/wiring data are absolute to work at either entry point.
      window.SHIELDIO_MOUNT_GUIDE(data, dialog.querySelector('#assemblyGuide'), {assemblyOnly: true, onComplete: close});
      mounted = true;
    }
    dialog.querySelector('.guide-step-title')?.focus();
  };
  document.addEventListener('DOMContentLoaded', () => {
    if (params.get('reveal') === '1' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const studio = document.querySelector('#programmingStudio');
      studio.classList.add('assembly-editor-reveal');
      studio.addEventListener('animationend', () => studio.classList.remove('assembly-editor-reveal'), {once: true});
    }
    if (location.hash.startsWith('#assembly')) window.SHIELDIO_OPEN_ASSEMBLY();
  }, {once: true});
  window.addEventListener('hashchange', () => {
    if (location.hash.startsWith('#assembly')) window.SHIELDIO_OPEN_ASSEMBLY();
    else if (dialog?.open) close();
  });
})();
