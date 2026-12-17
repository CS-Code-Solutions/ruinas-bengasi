document.addEventListener('DOMContentLoaded', () => {
  if (typeof verificarConsentimentoLGPD === 'function') {
    verificarConsentimentoLGPD();
  }
  if (typeof ativarProtecaoAntiCopia === 'function') {
    ativarProtecaoAntiCopia();
  }

  // Controle do Banner em Vídeo MP4 (trava no último frame até atualizar ou clicar)
  const videoFrame = document.getElementById('videoBannerFrame') || document.querySelector('.video-banner-frame');
  const videoEl = document.getElementById('bannerVideoMp4');
  const videoSkeleton = document.getElementById('videoSkeleton');
  const videoReplayBadge = document.getElementById('videoReplayBadge');

  if (videoEl && videoFrame) {
    videoEl.loop = false;

    const marcarVideoPronto = () => {
      videoFrame.classList.add('has-video');
      if (videoSkeleton) videoSkeleton.remove();
    };

    const marcarVideoIndisponivel = () => {
      videoFrame.classList.remove('has-video');
      if (videoReplayBadge) videoReplayBadge.classList.add('hidden');
      if (videoSkeleton) videoSkeleton.remove();
    };

    const travarNoUltimoFrame = () => {
      try {
        if (Number.isFinite(videoEl.duration) && videoEl.duration > 0) {
          const ultimoPonto = Math.max(0, videoEl.duration - 0.04);
          if (Math.abs(videoEl.currentTime - ultimoPonto) > 0.05) {
            videoEl.currentTime = ultimoPonto;
          }
        }
        videoEl.pause();
      } catch (_) {}

      if (videoReplayBadge) {
        videoReplayBadge.classList.remove('hidden');
      }
    };

    videoEl.addEventListener('loadeddata', marcarVideoPronto);
    videoEl.addEventListener('canplay', marcarVideoPronto);
    videoEl.addEventListener('error', marcarVideoIndisponivel);
    videoEl.addEventListener('ended', travarNoUltimoFrame);

    if (videoEl.readyState >= 2) {
      marcarVideoPronto();
    }

    if (!videoFrame.dataset.replayBound) {
      videoFrame.dataset.replayBound = 'true';
      videoFrame.addEventListener('click', async () => {
        if (!videoFrame.classList.contains('has-video')) return;
        if (videoReplayBadge) videoReplayBadge.classList.add('hidden');
        try {
          videoEl.currentTime = 0;
          await videoEl.play();
        } catch (_) {}
      });
    }
  }

  let albunsCache = [];
  let categoriaAtiva = 'TODOS';

  const botoesFiltro = document.querySelectorAll('#filtrosCategoriaAlbum button[data-cat]');
  botoesFiltro.forEach((btn) => {
    btn.addEventListener('click', () => {
      categoriaAtiva = btn.dataset.cat || 'TODOS';
      botoesFiltro.forEach((b) => {
        const selecionado = b.dataset.cat === categoriaAtiva;
        b.className = selecionado ? 'btn-primary' : 'btn-outline';
      });
      renderizarAlbuns();
    });
  });

  function renderizarAlbuns() {
    const grid = document.getElementById('listaAlbuns');
    if (!grid) return;

    const filtrados = categoriaAtiva === 'TODOS'
      ? albunsCache
      : albunsCache.filter((a) => (a.categoria || 'JOGOS') === categoriaAtiva);

    if (!filtrados.length) {
      grid.innerHTML = '<p style="color:#9ca3af;">Nenhum álbum publicado nesta categoria ainda.</p>';
      return;
    }

    grid.innerHTML = filtrados.map((album) => {
      const fotos = Array.isArray(album.fotosBase64) ? album.fotosBase64 : [];
      const capa = fotos[0] || 'images/banner-share.jpg';
      const imgHtml = typeof renderizarImagemSegura === 'function'
        ? renderizarImagemSegura(capa, album.nome || 'Álbum')
        : `<div class="img-frame"><img src="${escaparHTML(capa)}" alt="${escaparHTML(album.nome)}" class="img-fade is-loaded"></div>`;

      return `
        <article class="supporter-card">
          ${imgHtml}
          <div class="supporter-body">
            <span class="badge-live">${escaparHTML(album.categoria || 'JOGOS')}</span>
            <h4>${escaparHTML(album.nome)}</h4>
            <p>${fotos.length} foto(s) no álbum</p>
            <button type="button" class="btn-primary w-full" onclick="abrirAlbumGaleria('${escaparHTML(album.id)}')">
              Abrir Álbum
            </button>
          </div>
        </article>
      `;
    }).join('');
  }

  const modalAlbum = document.getElementById('modalAlbum');
  const fecharModalAlbum = document.getElementById('fecharModalAlbum');

  function fecharModalGaleria() {
    if (!modalAlbum) return;
    modalAlbum.classList.add('hidden');
    modalAlbum.style.display = 'none';
  }

  window.abrirAlbumGaleria = (albumId) => {
    const album = albunsCache.find((a) => a.id === albumId);
    const titulo = document.getElementById('tituloModalAlbum');
    const fotosContainer = document.getElementById('fotosModalAlbum');
    if (!album || !modalAlbum || !fotosContainer) return;

    if (titulo) titulo.textContent = album.nome || 'Álbum';
    const fotos = Array.isArray(album.fotosBase64) ? album.fotosBase64 : [];

    fotosContainer.innerHTML = fotos.length
      ? fotos.map((foto, idx) => `
          <article class="supporter-card">
            ${typeof renderizarImagemSegura === 'function'
              ? renderizarImagemSegura(foto, `${album.nome} - Foto ${idx + 1}`)
              : `<div class="img-frame"><img src="${escaparHTML(foto)}" alt="${escaparHTML(album.nome)}" class="img-fade is-loaded"></div>`}
          </article>
        `).join('')
      : '<p style="color:#9ca3af;">Este álbum não possui fotos.</p>';

    modalAlbum.classList.remove('hidden');
    modalAlbum.style.display = 'flex';
  };

  fecharModalAlbum?.addEventListener('click', fecharModalGaleria);

  modalAlbum?.addEventListener('click', (e) => {
    if (e.target === modalAlbum) {
      fecharModalGaleria();
    }
  });

  db.collection('albuns')
    .orderBy('criadoEm', 'desc')
    .onSnapshot(
      (snap) => {
        albunsCache = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
        renderizarAlbuns();
      },
      (err) => {
        console.error('Erro ao carregar álbuns:', err);
      }
    );
});
