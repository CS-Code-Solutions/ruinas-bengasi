document.addEventListener('DOMContentLoaded', () => {
  let albunsCache = [];
  let categoriaAtiva = 'TODOS';

  // Botões de filtro
  document.querySelectorAll('.filtro-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      categoriaAtiva = btn.dataset.categoria;
      document.querySelectorAll('.filtro-btn').forEach((b) => {
        b.classList.toggle('btn-primary', b.dataset.categoria === categoriaAtiva);
        b.classList.toggle('btn-outline', b.dataset.categoria !== categoriaAtiva);
      });
      renderizarAlbuns();
    });
  });

  // Escuta álbuns em tempo real
  db.collection('albuns')
    .orderBy('criadoEm', 'desc')
    .onSnapshot((snap) => {
      albunsCache = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      renderizarAlbuns();
    });

  function renderizarAlbuns() {
    const container = document.getElementById('listaAlbuns');
    if (!container) return;

    const filtrados = categoriaAtiva === 'TODOS'
      ? albunsCache
      : albunsCache.filter((a) => a.categoria === categoriaAtiva);

    if (!filtrados.length) {
      container.innerHTML = '<p style="color:#9ca3af;">Nenhum álbum encontrado nesta categoria.</p>';
      return;
    }

    container.innerHTML = filtrados.map((album) => {
      const fotosHtml = (album.fotosBase64 || []).map((foto, idx) => `
        <div class="supporter-card" style="cursor:pointer;" onclick="abrirFotoLightbox('${album.id}', ${idx})">
          ${renderizarImagemSegura(foto, `${album.nome} - foto ${idx + 1}`, 'album-thumb')}
        </div>
      `).join('');

      return `
        <article class="briefing-card">
          <div class="briefing-header">
            <div>
              <span class="badge-live">${escaparHTML(album.categoria || 'JOGOS')}</span>
              <h3>${escaparHTML(album.nome)}</h3>
            </div>
            <span class="counter">${(album.fotosBase64 || []).length} fotos</span>
          </div>
          <div class="supporters-grid">${fotosHtml}</div>
        </article>
      `;
    }).join('');
  }

  window.abrirFotoLightbox = (albumId, index) => {
    const album = albunsCache.find((a) => a.id === albumId);
    if (!album || !album.fotosBase64 || !album.fotosBase64[index]) return;
    document.getElementById('lightboxTitulo').textContent = `${album.nome} (${index + 1}/${album.fotosBase64.length})`;
    document.getElementById('lightboxImg').src = album.fotosBase64[index];
    document.getElementById('lightboxModal').classList.remove('hidden');
  };

  document.getElementById('fecharLightbox')?.addEventListener('click', () => {
    document.getElementById('lightboxModal').classList.add('hidden');
  });
});
