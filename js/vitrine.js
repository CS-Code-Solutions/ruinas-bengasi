document.addEventListener('DOMContentLoaded', () => {
  try {
    if (typeof verificarConsentimentoLGPD === 'function') {
      verificarConsentimentoLGPD();
    }
  } catch (err) {
    console.warn('Aviso LGPD:', err);
  }

  try {
    if (typeof ativarProtecaoAntiCopia === 'function') {
      ativarProtecaoAntiCopia();
    }
  } catch (err) {
    console.warn('Aviso anti-cópia:', err);
  }

  const cfg = window.BENGASI_CONFIG || {};
  const VAGAS_BASE_PADRAO = 25;
  const CHAVE_PIX = cfg.chavePix || '67.244.853/0001-40';
  const WHATSAPP_ADM = cfg.whatsappAdm || '555185435481';

  let limiteInicialVagas = VAGAS_BASE_PADRAO;
  let limiteMaximoTotalJogadores = 70; // Ex: 70 total = 35 por facção (0 = sem teto)

  let jogadoresPmcCache = [];
  let jogadoresExercitoCache = [];
  let totalPmcAtual = 0;
  let totalExercitoAtual = 0;

  let brandingsCache = [];
  let apoiadoresCache = [];
  let lojistasAutorizadosCache = [];

  let configAtualCache = {
    titulo: 'Sábado 19/12/2026 (Manhã)',
    dataJogo: '19/12/2026',
    horaPortao: '07h30',
    horaBriefing: '08h15',
    horaGame: '08h30 às 12h00',
    especificacao: '',
    especificacaoVideoTipo: 'NENHUM',
    especificacaoVideoUrl: '',
    especificacaoVideoBase64: '',
    brandingSelecionado: 'PMC Mercenário vs Exército Militar',
    limiteVagas: VAGAS_BASE_PADRAO,
    limiteMaximoJogadores: 70
  };

  function formatarDataExibicao(valorData) {
    const raw = String(valorData || '').trim();
    if (!raw) return '19/12/2026';
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (isoMatch) {
      return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }
    return raw;
  }

  // Preserva integralmente os 11 dígitos nacionais (DDD + 9 + 8 dígitos) sem remover o 9
  function normalizarTelefoneWhatsapp(telefone) {
    let limpo = String(telefone || '').replace(/\D/g, '');
    if (!limpo) return '';

    if (limpo.length === 13 && limpo.startsWith('55')) {
      return limpo;
    }

    if (limpo.length === 11) {
      return '55' + limpo;
    }

    if (!limpo.startsWith('55')) {
      return '55' + limpo;
    }

    return limpo;
  }

  function obterTetoPorFaccao() {
    const tetoTotal = Number(limiteMaximoTotalJogadores) || 0;
    if (tetoTotal <= 0) return 0;
    return Math.max(1, Math.floor(tetoTotal / 2));
  }

  // Abre vagas espelhadas nos dois times (ex: começa em 25/25; ao bater 25 em um lado, abre 26 nos dois até o teto de 35 cada)
  function calcularVagasEspelhadas() {
    const base = Math.max(1, Number(limiteInicialVagas) || VAGAS_BASE_PADRAO);
    const tetoPorLado = obterTetoPorFaccao();
    const maiorTime = Math.max(totalPmcAtual, totalExercitoAtual);

    let slots = base;
    if (maiorTime >= base) {
      slots = maiorTime + 1;
    }
    if (tetoPorLado > 0 && slots > tetoPorLado) {
      slots = tetoPorLado;
    }
    return slots;
  }

  function atualizarListasFaccoes() {
    const vagasEspelhadas = calcularVagasEspelhadas();

    renderizarSlots('listaPmc', jogadoresPmcCache, vagasEspelhadas, 'countPmc');
    renderizarSlots('listaExercito', jogadoresExercitoCache, vagasEspelhadas, 'countExercito');
  }

  // 0. Controle do Banner em Vídeo MP4 (executa 1 vez e trava no último frame)
  const videoFrame = document.getElementById('videoBannerFrame') || document.querySelector('.video-banner-frame');
  const videoEl = document.getElementById('bannerVideoMp4');
  const videoSkeleton = document.getElementById('videoSkeleton');

  if (videoEl && videoFrame) {
    videoEl.loop = false;

    const marcarVideoPronto = () => {
      videoFrame.classList.add('has-video');
      if (videoSkeleton) videoSkeleton.remove();
    };

    const marcarVideoIndisponivel = () => {
      videoFrame.classList.remove('has-video');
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
        try {
          videoEl.currentTime = 0;
          await videoEl.play();
        } catch (_) {}
      });
    }
  }

  // 1. Botão Copiar Pix
  const btnCopiarPix = document.getElementById('btnCopiarPix');
  if (btnCopiarPix && !btnCopiarPix.dataset.bound) {
    btnCopiarPix.dataset.bound = 'true';
    btnCopiarPix.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(CHAVE_PIX);
      } catch (_) {
        const tempInput = document.createElement('input');
        tempInput.value = CHAVE_PIX;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand('copy');
        document.body.removeChild(tempInput);
      }

      const textoOriginal = btnCopiarPix.textContent;
      btnCopiarPix.textContent = 'CNPJ Copiado!';
      setTimeout(() => {
        btnCopiarPix.textContent = textoOriginal || 'Copiar CNPJ Pix';
      }, 2500);
    });
  }

  // 2. Flutuante de lembrete antes de enviar comprovante no PV do ADM
  const btnComprovante = document.getElementById('btnEnviarComprovante');
  const modalComprovante = document.getElementById('modalComprovanteAviso');
  const btnFecharComprovante = document.getElementById('fecharModalComprovante');
  const btnCancelarComprovante = document.getElementById('btnCancelarComprovante');
  const btnIrWhatsappComprovante = document.getElementById('btnConfirmarIrWhatsappComprovante');

  function atualizarLinkWhatsappComprovante() {
    if (!btnIrWhatsappComprovante) return;
    const nomeOperador = (document.getElementById('nomeOperador')?.value || '').trim();
    const saudacaoOperador = nomeOperador ? ` (${nomeOperador})` : '';
    const msg = encodeURIComponent(
      `Fala Leandro! Segue meu comprovante do Pix${saudacaoOperador} para validar minha presença no jogo no Ruínas Bengasi.`
    );
    const foneAdm = normalizarTelefoneWhatsapp(WHATSAPP_ADM);
    btnIrWhatsappComprovante.href = `https://api.whatsapp.com/send?phone=${foneAdm}&text=${msg}`;
  }

  function abrirModalComprovante() {
    atualizarLinkWhatsappComprovante();
    if (modalComprovante) {
      modalComprovante.classList.remove('hidden');
      modalComprovante.style.display = 'flex';
    }
  }

  function fecharModalComprovante() {
    if (modalComprovante) {
      modalComprovante.classList.add('hidden');
      modalComprovante.style.display = 'none';
    }
  }

  if (btnComprovante && !btnComprovante.dataset.bound) {
    btnComprovante.dataset.bound = 'true';
    btnComprovante.addEventListener('click', (e) => {
      e.preventDefault();
      abrirModalComprovante();
    });
  }

  btnFecharComprovante?.addEventListener('click', fecharModalComprovante);
  btnCancelarComprovante?.addEventListener('click', fecharModalComprovante);
  btnIrWhatsappComprovante?.addEventListener('click', () => {
    atualizarLinkWhatsappComprovante();
    fecharModalComprovante();
  });
  modalComprovante?.addEventListener('click', (e) => {
    if (e.target === modalComprovante) fecharModalComprovante();
  });

  // 3. Compartilhar no WhatsApp com preview da página
  const btnCompartilharWpp = document.getElementById('btnCompartilharWpp');
  if (btnCompartilharWpp && !btnCompartilharWpp.dataset.bound) {
    btnCompartilharWpp.dataset.bound = 'true';
    btnCompartilharWpp.addEventListener('click', () => {
      const urlBase = window.location.href.split('#')[0].split('?')[0];
      const tituloAtual = document.getElementById('jogoTitulo')?.textContent || 'Lista Aberta — 19/12/2026';
      const texto = encodeURIComponent(
        `*LISTA ABERTA — RUÍNAS BENGASI AIRSOFT*\n` +
        `${tituloAtual}\n` +
        `PMC Mercenário x Exército Militar\n` +
        `Garanta sua vaga na lista em tempo real:\n${urlBase}`
      );
      window.open(`https://api.whatsapp.com/send?text=${texto}`, '_blank', 'noopener,noreferrer');
    });
  }

  // 4. Escuta em Tempo Real da Lista de Inscritos (Firestore)
  db.collection('inscricoes_jogo')
    .orderBy('criadoEm', 'asc')
    .onSnapshot(
      (snapshot) => {
        const pmc = [];
        const exercito = [];

        snapshot.forEach((doc) => {
          const item = { id: doc.id, ...doc.data() };
          if (item.faccao === 'PMC') pmc.push(item);
          else exercito.push(item);
        });

        jogadoresPmcCache = pmc;
        jogadoresExercitoCache = exercito;
        totalPmcAtual = pmc.length;
        totalExercitoAtual = exercito.length;

        atualizarListasFaccoes();
      },
      (err) => {
        console.error('Erro ao escutar lista de jogo:', err);
      }
    );

  function renderizarSlots(elementId, jogadores, totalVagas, counterId) {
    const ul = document.getElementById(elementId);
    const counter = document.getElementById(counterId);
    if (!ul) return;

    if (counter) {
      counter.textContent = `${jogadores.length}/${totalVagas}`;
    }

    let html = '';
    for (let i = 0; i < totalVagas; i++) {
      const jogador = jogadores[i];
      const num = String(i + 1).padStart(2, '0');
      if (jogador) {
        const seloPago = jogador.pago ? `<span class="badge-pago">💰 PAGO</span>` : '';
        html += `
          <li>
            <span><strong class="player-slot">${num}.</strong> ${escaparHTML(jogador.nome)}</span>
            ${seloPago}
          </li>`;
      } else {
        html += `<li><span><strong class="player-slot">${num}.</strong> <span class="slot-empty">Vaga disponível</span></span></li>`;
      }
    }
    ul.innerHTML = html;
  }

  // 5. Cadastrar Operador na Lista
  const formAlistamento = document.getElementById('formAlistamento');
  if (formAlistamento && !formAlistamento.dataset.bound) {
    formAlistamento.dataset.bound = 'true';
    formAlistamento.addEventListener('submit', async (e) => {
      e.preventDefault();

      const inputNome = document.getElementById('nomeOperador');
      const selectFaccao = document.getElementById('faccaoOperador');
      const btnSubmit = formAlistamento.querySelector('button[type="submit"]');

      const nome = (inputNome?.value || '').trim();
      const faccao = selectFaccao?.value || 'PMC';

      if (!nome) return;

      const tetoPorLado = obterTetoPorFaccao();
      if (tetoPorLado > 0) {
        if (faccao === 'PMC' && totalPmcAtual >= tetoPorLado) {
          alert(`As ${tetoPorLado} vagas máximas da facção PMC / MERCENÁRIO já foram preenchidas.`);
          return;
        }
        if (faccao === 'EXERCITO' && totalExercitoAtual >= tetoPorLado) {
          alert(`As ${tetoPorLado} vagas máximas da facção EXÉRCITO MILITAR já foram preenchidas.`);
          return;
        }
      }

      if (btnSubmit) btnSubmit.disabled = true;

      try {
        await db.collection('inscricoes_jogo').add({
          nome,
          faccao,
          pago: false,
          criadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        inputNome.value = '';
      } catch (err) {
        alert('Não foi possível incluir seu nome na lista: ' + err.message);
      } finally {
        if (btnSubmit) btnSubmit.disabled = false;
      }
    });
  }

  // 6. Briefing Selecionado, Vídeo Explicativo e Especificação do Jogo em Tempo Real
  function atualizarExibicaoBriefing() {
    const tituloBriefingEl = document.getElementById('briefingSelecionadoTitulo');
    const badgeDataEl = document.getElementById('briefingDataBadge');
    const descExtraEl = document.getElementById('briefingDescricaoExtra');
    const midiaBoxEl = document.getElementById('briefingMidiaBox');
    const videoBoxEl = document.getElementById('especificacaoVideoBox');
    const especConteudoEl = document.getElementById('especificacaoJogoConteudo');

    const nomeBriefing = configAtualCache.brandingSelecionado || 'PMC Mercenário vs Exército Militar';
    const briefingObj = brandingsCache.find((b) => b.nome === nomeBriefing);

    if (tituloBriefingEl) {
      tituloBriefingEl.textContent = nomeBriefing;
    }

    if (badgeDataEl) {
      badgeDataEl.textContent = formatarDataExibicao(configAtualCache.dataJogo || '19/12/2026');
    }

    if (descExtraEl) {
      descExtraEl.textContent = briefingObj && briefingObj.descricao ? briefingObj.descricao : '';
    }

    if (midiaBoxEl) {
      if (briefingObj && briefingObj.imagemBase64) {
        midiaBoxEl.classList.remove('hidden');
        midiaBoxEl.innerHTML = typeof renderizarImagemSegura === 'function'
          ? renderizarImagemSegura(briefingObj.imagemBase64, briefingObj.nome, 'briefing-img')
          : `<img src="${escaparHTML(briefingObj.imagemBase64)}" alt="${escaparHTML(briefingObj.nome)}" class="img-fade is-loaded">`;
      } else {
        midiaBoxEl.classList.add('hidden');
        midiaBoxEl.innerHTML = '';
      }
    }

    if (videoBoxEl) {
      const tipoVid = configAtualCache.especificacaoVideoTipo || 'NENHUM';
      const srcVideo = tipoVid === 'URL'
        ? (configAtualCache.especificacaoVideoUrl || '').trim()
        : (tipoVid === 'ARQUIVO' ? (configAtualCache.especificacaoVideoBase64 || '').trim() : '');

      if (srcVideo) {
        videoBoxEl.classList.remove('hidden');
        videoBoxEl.innerHTML = `
          <div class="info-box" style="padding:10px;">
            <strong>Vídeo Explicativo da Especificação</strong>
            <div style="width:100%; aspect-ratio:16/9; border-radius:8px; overflow:hidden; background:#0d0f10; margin-top:6px;">
              <video src="${escaparHTML(srcVideo)}" controls playsinline preload="metadata" style="width:100%; height:100%; object-fit:cover;"></video>
            </div>
          </div>
        `;
      } else {
        videoBoxEl.classList.add('hidden');
        videoBoxEl.innerHTML = '';
      }
    }

    if (especConteudoEl) {
      especConteudoEl.textContent = configAtualCache.especificacao
        ? configAtualCache.especificacao
        : 'Aguardando especificação detalhada do comando para este jogo.';
    }
  }

  db.collection('config_jogo').doc('atual').onSnapshot((doc) => {
    if (!doc.exists) return;
    const d = doc.data();
    configAtualCache = { ...configAtualCache, ...d };

    limiteInicialVagas = Math.max(1, Number(d.limiteVagas) || VAGAS_BASE_PADRAO);
    limiteMaximoTotalJogadores = d.limiteMaximoJogadores !== undefined
      ? Math.max(0, Number(d.limiteMaximoJogadores) || 0)
      : 70;

    const elTitulo = document.getElementById('jogoTitulo');
    const elPortao = document.getElementById('horaPortao');
    const elBriefing = document.getElementById('horaBriefing');
    const elGame = document.getElementById('horaGame');

    if (elTitulo && d.titulo) elTitulo.textContent = d.titulo;
    if (elPortao && d.horaPortao) elPortao.textContent = d.horaPortao;
    if (elBriefing && d.horaBriefing) elBriefing.textContent = d.horaBriefing;
    if (elGame && d.horaGame) elGame.textContent = d.horaGame;

    atualizarListasFaccoes();
    atualizarExibicaoBriefing();
    renderizarCardsApoiadoresELojistas();
  });

  db.collection('brandings_jogo').orderBy('criadoEm', 'desc').onSnapshot((snap) => {
    brandingsCache = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    atualizarExibicaoBriefing();
  });

  // 7. Apoiadores e Lojistas Confirmados na Vitrine (Sem duplicação e sem exibir registros excluídos)
  function timestampParaMs(val) {
    if (!val) return 0;
    if (typeof val.toMillis === 'function') return val.toMillis();
    if (typeof val.seconds === 'number') return val.seconds * 1000;
    return Number(val) || 0;
  }

  function pertenceAoJogoAtual(item) {
    const dataJogoAtual = formatarDataExibicao(configAtualCache.dataJogo || configAtualCache.listaAtivaData || '19/12/2026');
    if (!dataJogoAtual) return true;
    const dataItem = String(item.dataJogo || item.cicloData || '').trim();
    if (!dataItem) return true;
    return formatarDataExibicao(dataItem) === dataJogoAtual;
  }

  function chaveUnicaCard(d) {
    const nome = String(d.nomeLoja || d.nome || '').trim().toLowerCase();
    const desc = String(d.servico || d.descricao || '').trim().toLowerCase();
    const wpp = normalizarTelefoneWhatsapp(d.whatsapp);
    return `${nome}|${desc}|${wpp}`;
  }

  function renderizarCardsApoiadoresELojistas() {
    const grid = document.getElementById('gridApoiadores');
    if (!grid) return;

    const idsApoiadoresExistentes = new Set(apoiadoresCache.map((a) => a.id));

    const lojistasConfirmados = lojistasAutorizadosCache.filter((item) => {
      if (item.ativo !== true || item.exibirNaVitrine !== true || !pertenceAoJogoAtual(item)) {
        return false;
      }
      if (item.apoiadorId && !idsApoiadoresExistentes.has(item.apoiadorId)) {
        return false;
      }
      return Boolean(item.descricao || item.imagemBase64);
    });

    const apoiadorIdsJaRepresentadosPorLojista = new Set(
      lojistasConfirmados.map((l) => l.apoiadorId).filter(Boolean)
    );

    const aceitosConfirmados = apoiadoresCache.filter((item) => {
      if (item.aprovado !== true || item.exibirNaVitrine === false || !pertenceAoJogoAtual(item)) {
        return false;
      }
      if (apoiadorIdsJaRepresentadosPorLojista.has(item.id)) {
        return false;
      }
      return true;
    });

    const ordenados = [
      ...lojistasConfirmados,
      ...aceitosConfirmados
    ].sort((a, b) => timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm));

    const vistos = new Set();
    const unicos = ordenados.filter((item) => {
      const chave = chaveUnicaCard(item);
      if (vistos.has(chave)) return false;
      vistos.add(chave);
      return true;
    });

    if (!unicos.length) {
      grid.innerHTML = '<p style="color:#9ca3af">Nenhum apoiador ou lojista confirmado para este jogo ainda.</p>';
      return;
    }

    grid.innerHTML = unicos.map((d) => {
      const nome = d.nomeLoja || d.nome || 'Lojista Confirmado';
      const descricao = d.servico || d.descricao || 'Parceiro e lojista confirmado no campo.';
      const imagem = d.imagemBase64 || 'images/banner-share.jpg';
      const wppLimpo = normalizarTelefoneWhatsapp(d.whatsapp);

      const imgBloco = typeof renderizarImagemSegura === 'function'
        ? renderizarImagemSegura(imagem, nome, 'supporter-img')
        : `<div class="img-frame"><img src="${escaparHTML(imagem)}" alt="${escaparHTML(nome)}" class="img-fade is-loaded"></div>`;

      return `
        <article class="supporter-card">
          ${imgBloco}
          <div class="supporter-body">
            <h4>${escaparHTML(nome)}</h4>
            <p>${escaparHTML(descricao)}</p>
            ${
              wppLimpo
                ? `<a href="https://api.whatsapp.com/send?phone=${wppLimpo}" target="_blank" rel="noopener noreferrer" class="btn-wpp vitrine-wpp-btn">Chamar no WhatsApp</a>`
                : ''
            }
          </div>
        </article>
      `;
    }).join('');
  }

  db.collection('apoiadores')
    .where('aprovado', '==', true)
    .onSnapshot(
      (snap) => {
        apoiadoresCache = snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        }));
        renderizarCardsApoiadoresELojistas();
      },
      (err) => {
        console.error('Erro ao carregar apoiadores:', err);
      }
    );

  db.collection('lojistas_autorizados')
    .where('ativo', '==', true)
    .onSnapshot(
      (snap) => {
        lojistasAutorizadosCache = snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        }));
        renderizarCardsApoiadoresELojistas();
      },
      (err) => {
        console.error('Erro ao carregar lojistas autorizados:', err);
      }
    );

  // 8. Modais de Confirmar Presença (Apenas Código + WhatsApp) vs Solicitar Divulgação
  const modal = document.getElementById('modalApoiador');
  const campoCodigo = document.getElementById('campoCodigoLojista');
  const campoWhatsConfirmacao = document.getElementById('campoWhatsConfirmacao');
  const camposSolicitacaoCompleta = document.getElementById('camposSolicitacaoCompleta');
  const tipoInput = document.getElementById('tipoEnvioApoiador');
  const formApoiador = document.getElementById('formApoiador');

  const inputCodigoLojista = document.getElementById('codigoLojista');
  const inputWhatsConfirmacao = document.getElementById('whatsConfirmacaoLojista');
  const inputNomeLoja = document.getElementById('nomeLoja');
  const inputWhatsLoja = document.getElementById('whatsLoja');
  const inputTextoServico = document.getElementById('textoServico');
  const inputFotoServico = document.getElementById('fotoServico');

  function configurarModoModalApoiador(modo) {
    const isLojista = modo === 'lojista';
    if (tipoInput) tipoInput.value = modo;

    if (campoCodigo) campoCodigo.classList.toggle('hidden', !isLojista);
    if (campoWhatsConfirmacao) campoWhatsConfirmacao.classList.toggle('hidden', !isLojista);
    if (camposSolicitacaoCompleta) camposSolicitacaoCompleta.classList.toggle('hidden', isLojista);

    const titulo = document.getElementById('modalApoiadorTitulo');
    if (titulo) {
      titulo.textContent = isLojista
        ? 'Confirmar Presença — Área do Lojista'
        : 'Solicitar Divulgação no Campo';
    }

    const btnSubmit = document.getElementById('btnSubmitApoiador');
    if (btnSubmit) {
      btnSubmit.textContent = isLojista ? 'Confirmar Presença' : 'Enviar Publicação';
    }

    if (inputCodigoLojista) inputCodigoLojista.required = isLojista;
    if (inputWhatsConfirmacao) inputWhatsConfirmacao.required = isLojista;

    if (inputNomeLoja) inputNomeLoja.required = !isLojista;
    if (inputWhatsLoja) inputWhatsLoja.required = !isLojista;
    if (inputTextoServico) inputTextoServico.required = !isLojista;
    if (inputFotoServico) inputFotoServico.required = !isLojista;
  }

  const btnPostarLojista = document.getElementById('btnPostarLojista');
  if (btnPostarLojista && !btnPostarLojista.dataset.bound) {
    btnPostarLojista.dataset.bound = 'true';
    btnPostarLojista.addEventListener('click', () => {
      configurarModoModalApoiador('lojista');
      if (modal) modal.classList.remove('hidden');
    });
  }

  const btnSolicitarApoio = document.getElementById('btnSolicitarApoio');
  if (btnSolicitarApoio && !btnSolicitarApoio.dataset.bound) {
    btnSolicitarApoio.dataset.bound = 'true';
    btnSolicitarApoio.addEventListener('click', () => {
      configurarModoModalApoiador('solicitacao');
      if (modal) modal.classList.remove('hidden');
    });
  }

  const fecharModalApoiador = document.getElementById('fecharModalApoiador');
  if (fecharModalApoiador && !fecharModalApoiador.dataset.bound) {
    fecharModalApoiador.dataset.bound = 'true';
    fecharModalApoiador.addEventListener('click', () => {
      if (modal) modal.classList.add('hidden');
    });
  }

  if (modal && !modal.dataset.bound) {
    modal.dataset.bound = 'true';
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  }

  if (formApoiador && !formApoiador.dataset.bound) {
    formApoiador.dataset.bound = 'true';
    formApoiador.addEventListener('submit', async (e) => {
      e.preventDefault();

      const btnSubmit = document.getElementById('btnSubmitApoiador') || formApoiador.querySelector('button[type="submit"]');
      const tipo = tipoInput ? tipoInput.value : 'lojista';
      const codigo = (inputCodigoLojista?.value || '').trim();
      const whatsConfirmacao = (inputWhatsConfirmacao?.value || '').trim();

      const nomeDigitado = (inputNomeLoja?.value || '').trim();
      const whatsDigitado = (inputWhatsLoja?.value || '').trim();
      const servicoDigitado = (inputTextoServico?.value || '').trim();
      const arquivo = inputFotoServico?.files?.[0];

      if (btnSubmit) btnSubmit.disabled = true;

      try {
        const dataJogoAtual = formatarDataExibicao(configAtualCache.dataJogo || configAtualCache.listaAtivaData || '19/12/2026');

        if (tipo === 'lojista') {
          if (!codigo || !whatsConfirmacao) {
            alert('Informe o código de acesso e o WhatsApp para confirmar presença.');
            return;
          }

          const lojistaSnap = await db
            .collection('lojistas_autorizados')
            .where('codigo', '==', codigo)
            .where('ativo', '==', true)
            .get();

          if (lojistaSnap.empty) {
            alert('Código de lojista inválido. Use o botão "Solicitar Divulgação" para aprovação do ADM.');
            return;
          }

          const lojistaDoc = lojistaSnap.docs[0];
          const anterior = lojistaDoc.data() || {};

          let solicitacaoAnterior = null;
          if (anterior.apoiadorId) {
            const apoDoc = await db.collection('apoiadores').doc(anterior.apoiadorId).get();
            if (apoDoc.exists) solicitacaoAnterior = apoDoc.data();
          }

          const nomeFinal = anterior.nome || solicitacaoAnterior?.nomeLoja || 'Lojista Confirmado';
          const servicoFinal = anterior.descricao || solicitacaoAnterior?.servico || 'Parceiro e lojista confirmado no campo.';
          const imagemFinal = anterior.imagemBase64 || solicitacaoAnterior?.imagemBase64 || 'images/banner-share.jpg';

          await lojistaDoc.ref.set({
            nome: nomeFinal,
            whatsapp: whatsConfirmacao,
            descricao: servicoFinal,
            imagemBase64: imagemFinal,
            viaCodigo: true,
            exibirNaVitrine: true,
            ativo: true,
            dataJogo: dataJogoAtual,
            atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
          }, { merge: true });

          if (anterior.apoiadorId) {
            await db.collection('apoiadores').doc(anterior.apoiadorId).set({
              nomeLoja: nomeFinal,
              whatsapp: whatsConfirmacao,
              servico: servicoFinal,
              imagemBase64: imagemFinal,
              aprovado: true,
              exibirNaVitrine: true,
              dataJogo: dataJogoAtual
            }, { merge: true });
          }

          formApoiador.reset();
          if (modal) modal.classList.add('hidden');
          alert(`Presença confirmada para ${nomeFinal}! Dados carregados do cadastro anterior.`);
          return;
        }

        if (!nomeDigitado || !servicoDigitado || !arquivo) {
          alert('Preencha todos os campos e selecione uma imagem.');
          return;
        }

        const imagemBase64 = await compactarImagemBase64(arquivo, 720, 0.7);

        await db.collection('apoiadores').add({
          nomeLoja: nomeDigitado,
          whatsapp: whatsDigitado,
          servico: servicoDigitado,
          imagemBase64,
          aprovado: false,
          exibirNaVitrine: false,
          viaCodigo: false,
          dataJogo: dataJogoAtual,
          criadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        formApoiador.reset();
        if (modal) modal.classList.add('hidden');
        alert('Solicitação enviada! Ela aparecerá na vitrine após aceita pelo ADM para o jogo da semana.');
      } catch (err) {
        alert('Erro ao enviar publicação: ' + err.message);
      } finally {
        if (btnSubmit) btnSubmit.disabled = false;
      }
    });
  }
});
