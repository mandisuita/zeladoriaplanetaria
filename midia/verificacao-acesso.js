(() => {
  const dialog = document.getElementById('verificacao-acesso');
  if (!dialog) return;
  const host = document.getElementById('verificacao-widget');
  const status = document.getElementById('verificacao-status');
  const retry = document.getElementById('verificacao-repetir');
  const idleMs = 10 * 60 * 1000;
  const updateMs = 10 * 1000;
  const key = 'maretorio-ultima-atividade-verificada-v1';
  const local = location.protocol === 'file:' ||
    ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const sitekey = local ? '1x00000000000000000000AA' : dialog.dataset.sitekey;
  let last = 0, persisted = 0, locked = false, timer, loadTimeout, widget;
  let generation = 0;

  function readActivity() {
    try {
      const value = Number(localStorage.getItem(key));
      return Number.isFinite(value) && value > 0 && value <= Date.now() ? value : 0;
    } catch { return 0; }
  }
  function writeActivity(time) {
    persisted = time;
    try { localStorage.setItem(key, String(time)); } catch {}
  }
  function schedule() {
    clearTimeout(timer);
    if (!locked) timer = setTimeout(check, Math.max(0, last + idleMs - Date.now()));
  }
  function check() {
    if (locked) return;
    last = Math.max(last, readActivity());
    if (!last || Date.now() - last >= idleMs) openChallenge();
    else schedule();
  }
  function onActivity(event) {
    if (locked || !event.isTrusted || document.hidden) return;
    const now = Date.now();
    last = Math.max(last, readActivity());
    if (!last || now - last >= idleMs) {
      openChallenge();
      return;
    }
    last = now;
    if (now - persisted >= updateMs) {
      writeActivity(now);
      schedule();
    }
  }
  function showError(message) {
    status.textContent = message;
    retry.hidden = false;
  }
  function renderChallenge() {
    if (!locked || !window.turnstile || widget !== undefined) return;
    clearTimeout(loadTimeout);
    retry.hidden = true;
    status.textContent = 'Conclua a verificação para continuar.';
    const current = ++generation;
    try {
      widget = window.turnstile.render(host, {
        sitekey, action:'acesso_maretorio', theme:'auto',
        callback(token) {
          if (!locked || generation !== current || !token) return;
          locked = false;
          last = Date.now();
          writeActivity(last);
          dialog.close();
          schedule();
        },
        'expired-callback'() {
          if (locked && generation === current) showError('A verificação expirou. Gere uma nova.');
        },
        'error-callback'() {
          if (locked && generation === current) showError('Não foi possível concluir a verificação. Confira a conexão e tente novamente.');
        },
        'timeout-callback'() {
          if (locked && generation === current) showError('O tempo expirou. Tente novamente.');
        }
      });
    } catch {
      showError('O serviço de verificação está indisponível. Tente novamente.');
    }
  }
  function openChallenge() {
    if (locked) return;
    locked = true;
    clearTimeout(timer);
    generation++;
    if (widget !== undefined && window.turnstile) window.turnstile.remove(widget);
    widget = undefined;
    retry.hidden = true;
    status.textContent = 'Carregando a verificação…';
    dialog.showModal();
    loadTimeout = setTimeout(() => {
      if (locked && !window.turnstile) showError('A verificação ainda não carregou. Confira a conexão e tente novamente.');
    }, 12000);
    renderChallenge();
  }
  function loadProvider() {
    if (window.turnstile) { renderChallenge(); return; }
    const previous = document.getElementById('verificacao-turnstile-retry');
    if (previous) previous.remove();
    const script = document.createElement('script');
    script.id = 'verificacao-turnstile-retry';
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.onload = renderChallenge;
    script.onerror = () => showError('Não foi possível carregar a verificação. Confira a conexão e tente novamente.');
    document.head.append(script);
  }

  if (local) document.getElementById('verificacao-teste').hidden = false;
  dialog.addEventListener('cancel', event => event.preventDefault());
  retry.addEventListener('click', () => {
    generation++;
    if (widget !== undefined && window.turnstile) window.turnstile.remove(widget);
    widget = undefined;
    retry.hidden = true;
    status.textContent = 'Carregando a verificação…';
    clearTimeout(loadTimeout);
    loadTimeout = setTimeout(() => {
      if (locked && !window.turnstile) showError('A verificação não carregou. Tente novamente.');
    }, 12000);
    loadProvider();
  });
  for (const type of ['pointerdown','pointermove','keydown','touchstart','scroll','input']) {
    document.addEventListener(type,onActivity,{passive:true,capture:true});
  }
  document.addEventListener('visibilitychange',()=>{if (!document.hidden) check();});
  window.addEventListener('pageshow',check);
  window.addEventListener('mares-turnstile-pronto',renderChallenge);
  last = readActivity();
  check();
})();
