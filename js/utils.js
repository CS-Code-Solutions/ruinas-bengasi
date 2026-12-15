// Escapa caracteres perigosos contra XSS antes de renderizar na tela
function escaparHTML(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// Compacta e redimensiona imagem para Base64 leve (ideal para Firestore)
function compactarImagemBase64(file, maxLargura = 900, qualidade = 0.72) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type || !file.type.startsWith('image/')) {
      return reject(new Error('Arquivo inválido. Selecione uma imagem.'));
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (!width || !height) {
          return reject(new Error('Dimensões de imagem inválidas.'));
        }

        if (width > maxLargura) {
          height = Math.round((height * maxLargura) / width);
          width = maxLargura;
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Canvas indisponível no navegador.'));
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Gera data URL JPEG compactado
        const base64Compacto = canvas.toDataURL('image/jpeg', qualidade);
        resolve(base64Compacto);
      };
      img.onerror = () => reject(new Error('Falha ao processar imagem.'));
      img.src = event.target.result;
    };
    reader.onerror = () => reject(new Error('Erro ao ler arquivo.'));
    reader.readAsDataURL(file);
  });
}

// Controle de Consentimento LGPD
function verificarConsentimentoLGPD() {
  const banner = document.getElementById('lgpdBanner');
  const btnAceitar = document.getElementById('btnAceitarLgpd');
  if (!banner || !btnAceitar) return;

  try {
    if (!localStorage.getItem('bengasi_lgpd_aceito')) {
      banner.classList.remove('hidden');
    } else {
      banner.classList.add('hidden');
    }
  } catch (_) {
    banner.classList.remove('hidden');
  }

  if (!btnAceitar.dataset.bound) {
    btnAceitar.dataset.bound = 'true';
    btnAceitar.addEventListener('click', () => {
      try {
        localStorage.setItem('bengasi_lgpd_aceito', JSON.stringify({
          aceito: true,
          data: new Date().toISOString(),
          versao: '1.0'
        }));
      } catch (_) {}
      banner.classList.add('hidden');
    });
  }
}

// Renderiza container anti-imagem-fantasma com placeholder animado e fade-in suave
function renderizarImagemSegura(src, altText, className = 'foto-tatica') {
  const valor = typeof src === 'string' ? src.trim() : '';
  const srcValido =
    /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(valor) ||
    /^https:\/\/[^\s"'<>]+$/i.test(valor) ||
    /^images\/[A-Za-z0-9_./-]+\.(png|jpe?g|webp|gif)$/i.test(valor);

  const srcFinal = srcValido ? valor : 'images/logob.png';
  const classeFinal = escaparHTML(className);

  return `
    <div class="img-frame">
      <div class="img-skeleton" aria-hidden="true">CARREGANDO...</div>
      <img
        src="${escaparHTML(srcFinal)}"
        alt="${escaparHTML(altText)}"
        class="${classeFinal} img-fade"
        loading="lazy"
        decoding="async"
        onload="this.classList.add('is-loaded'); if (this.previousElementSibling) this.previousElementSibling.remove();"
        onerror="this.classList.add('is-loaded'); if (this.previousElementSibling) this.previousElementSibling.textContent = 'SEM FOTO';"
      >
    </div>
  `;
}
