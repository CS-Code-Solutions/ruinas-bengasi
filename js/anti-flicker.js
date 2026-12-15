(function () {
  const STORAGE_KEY = 'bengasi_perfil_ui';
  const MAX_LOCK_MS = 2500;
  let liberado = false;

  const root = document.documentElement;
  const pagina = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const ehPaginaPublica =
    root.hasAttribute('data-public-page') ||
    pagina === 'index.html' ||
    pagina === 'galeria.html' ||
    pagina === 'privacidade.html';

  let cachePerfil = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) cachePerfil = JSON.parse(raw);
  } catch (e) {}

  const ehAdmin = Boolean(cachePerfil && cachePerfil.uid && cachePerfil.ehAdmin);

  // Bloqueia acesso direto ao painel admin sem sessão em cache
  if (pagina === 'admin.html' && !ehAdmin) {
    root.classList.add('af-locked');
  }

  // Regras CSS injetadas antes do primeiro paint
  const cssAntiFlicker = `
    html:not(.af-is-admin) .admin-only-item,
    html:not(.af-is-admin) .btn-adm-nav {
      display: none !important;
    }
    html.af-is-admin .admin-only-item,
    html.af-is-admin .btn-adm-nav {
      display: inline-flex !important;
    }
    html.af-locked body {
      opacity: 0 !important;
      visibility: hidden !important;
      pointer-events: none !important;
    }
    html.af-ready body {
      opacity: 1 !important;
      visibility: visible !important;
      transition: opacity 0.14s ease-out;
    }
  `;

  const styleTag = document.createElement('style');
  styleTag.id = 'bengasi-anti-flicker-style';
  styleTag.textContent = cssAntiFlicker;
  document.head.appendChild(styleTag);

  root.classList.add(ehAdmin ? 'af-is-admin' : 'af-not-admin');

  if (ehPaginaPublica || ehAdmin) {
    root.classList.add('af-ready');
    liberado = true;
  }

  function revelar(novoPerfil) {
    if (novoPerfil && typeof novoPerfil.ehAdmin === 'boolean') {
      root.classList.toggle('af-is-admin', novoPerfil.ehAdmin);
      root.classList.toggle('af-not-admin', !novoPerfil.ehAdmin);
    }
    if (liberado) return;
    liberado = true;
    root.classList.remove('af-locked');
    root.classList.add('af-ready');
  }

  window.AntiFlicker = {
    revelar,
    estaLiberado: () => liberado
  };

  setTimeout(() => {
    if (!liberado) revelar({ ehAdmin: false });
  }, MAX_LOCK_MS);
})();
