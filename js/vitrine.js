document.addEventListener('DOMContentLoaded', () => {
  verificarConsentimentoLGPD();
  if (typeof ativarProtecaoAntiCopia === 'function') {
    ativarProtecaoAntiCopia();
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
  let apoiadoresAprovadosCache = [];
  let lojistasCardsCache = [];

  let configAtualCache = {
    titulo: 'Sábado 12/12/26 (Manhã)',
    dataJogo: '',
    horaPortao: '07h30',
    horaBriefing: '08h15',
    horaGame: '08h30 às 12h00',
    especificacao: '',
    brandingSelecionado: 'PMC Mercenário vs Exército Militar',
    limiteVagas: VAGAS_BASE_PADRAO,
    limiteMaximoJogadores: 70
  };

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

  // 2. Link direto para enviar comprovante no PV
  const btnComprovante = document.getElementById('btnEnviarComprovante');
  if (btnComprovante) {
    const msg = encodeURIComponent('Fala Leandro! Segue meu comprovante do Pix para o jogo no Ruínas Bengasi.');
    btnComprovante.href = `https://wa.me/${WHATSAPP_ADM}?text=${msg}`;
  }

  // 3. Compartilhar no WhatsApp com preview da página
  const btnCompartilharWpp = document.getElementById('btnCompartilharWpp');
  if (btnCompartilharWpp && !btnCompartilharWpp.dataset.bound) {
    btnCompartilharWpp.dataset.bound = 'true';
    btnCompartilharWpp.addEventListener('click', () => {
      const urlBase = window.location.href.split('#')[0].split('?')[0];
      const tituloAtual = document.getElementById('jogoTitulo')?.textContent || 'Lista Aberta';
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

  // 6. Briefing Selecionado e Especificação do Jogo em Tempo Real
  function atualizarExibicaoBriefing() {
    const tituloBriefingEl = document.getElementById('briefingSelecionadoTitulo');
    const badgeDataEl = document.getElementById('briefingDataBadge');
    const descExtraEl = document.getElementById('briefingDescricaoExtra');
    const midiaBoxEl = document.getElementById('briefingMidiaBox');
    const especConteudoEl = document.getElementById('especificacaoJogoConteudo');

    const nomeBriefing = configAtualCache.brandingSelecionado || 'PMC Mercenário vs Exército Militar';
    const briefingObj = brandingsCache.find((b) => b.nome === nomeBriefing);

    if (tituloBriefingEl) {
      tituloBriefingEl.textContent = nomeBriefing;
    }

    if (badgeDataEl) {
      badgeDataEl.textContent = configAtualCache.dataJogo || 'ATIVA';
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
  });

  db.collection('brandings_jogo').orderBy('criadoEm', 'desc').onSnapshot((snap) => {
    brandingsCache = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    atualizarExibicaoBriefing();
  });

  // 7. Benefícios do Jogo em Tempo Real (Imagem ou Vídeo)
  db.collection('beneficios_jogo')
    .orderBy('criadoEm', 'desc')
    .onSnapshot(
      (snap) => {
        const grid = document.getElementById('gridBeneficios');
        if (!grid) return;

        if (snap.empty) {
          grid.innerHTML = '<p style="color:#9ca3af">Nenhum benefício cadastrado para este jogo ainda.</p>';
          return;
        }

        grid.innerHTML = snap.docs.map((doc) => {
          const b = doc.data();
          const srcVideo = b.tipoMidia === 'VIDEO_URL' ? b.midiaUrl : b.midiaBase64;
          const midiaHtml = (b.tipoMidia === 'VIDEO_URL' || b.tipoMidia === 'VIDEO_ARQUIVO') && srcVideo
            ? `<div class="img-frame"><video src="${escaparHTML(srcVideo)}" controls muted playsinline preload="metadata" style="width:100%; height:100%; object-fit:cover;"></video></div>`
            : (typeof renderizarImagemSegura === 'function'
              ? renderizarImagemSegura(b.midiaBase64, b.titulo || 'Benefício', 'beneficio-img')
              : `<div class="img-frame"><img src="${escaparHTML(b.midiaBase64)}" alt="${escaparHTML(b.titulo)}" class="img-fade is-loaded"></div>`);

          return `
            <article class="supporter-card">
              ${midiaHtml}
              <div class="supporter-body">
                <h4>${escaparHTML(b.titulo)}</h4>
                <p>${escaparHTML(b.descricao)}</p>
              </div>
            </article>
          `;
        }).join('');
      },
      (err) => {
        console.error('Erro ao carregar benefícios:', err);
      }
    );

  // 8. Apoiadores e Lojistas Aceitos pelo ADM na Página Inicial (Card: Imagem, Nome e Descrição)
  function timestampParaMs(val) {
    if (!val) return 0;
    if (typeof val.toMillis === 'function') return val.toMillis();
    if (typeof val.seconds === 'number') return val.seconds * 1000;
    return Number(val) || 0;
  }

  function renderizarCardsApoiadoresELojistas() {
    const grid = document.getElementById('gridApoiadores');
    if (!grid) return;

    const combinados = [
      ...apoiadoresAprovadosCache,
      ...lojistasCardsCache
    ].sort((a, b) => timestampParaMs(b.criadoEm) - timestampParaMs(a.criadoEm));

    if (!combinados.length) {
      grid.innerHTML = '<p style="color:#9ca3af">Nenhum apoiador ou lojista confirmado para este jogo ainda.</p>';
      return;
    }

    grid.innerHTML = combinados.map((d) => {
      const nome = d.nomeLoja || d.nome || 'Lojista Confirmado';
      const descricao = d.servico || d.descricao || 'Parceiro e lojista confirmado no campo.';
      const imagem = d.imagemBase64 || 'images/banner-share.jpg';

      let wppLimpo = String(d.whatsapp || '').replace(/\D/g, '');
      if (wppLimpo && !wppLimpo.startsWith('55')) {
        wppLimpo = '55' + wppLimpo;
      }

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
                ? `<a href="https://wa.me/${wppLimpo}" target="_blank" rel="noopener noreferrer" class="btn-wpp" style="width:100%">Chamar no WhatsApp</a>`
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
        apoiadoresAprovadosCache = snap.docs.map((doc) => ({
          id: doc.id,
          ...doc.data()
        }));
        renderizarCardsApoiadoresELojistas();
      },
      (err) => {
        console.error('Erro ao carregar apoiadores aprovados:', err);
      }
    );

  db.collection('lojistas_autorizados')
    .where('ativo', '==', true)
    .onSnapshot(
      (snap) => {
        lojistasCardsCache = snap.docs
          .map((doc) => ({ id: doc.id, ...doc.data() }))
          .filter((item) => item.exibirNaVitrine !== false && (item.descricao || item.imagemBase64));
        renderizarCardsApoiadoresELojistas();
      },
      (err) => {
        console.error('Erro ao carregar lojistas autorizados:', err);
      }
    );

  // 9. Modais de Lojista Cadastrado vs Solicitação
  const modal = document.getElementById('modalApoiador');
  const campoCodigo = document.getElementById('campoCodigoLojista');
  const tipoInput = document.getElementById('tipoEnvioApoiador');
  const formApoiador = document.getElementById('formApoiador');

  const btnPostarLojista = document.getElementById('btnPostarLojista');
  if (btnPostarLojista && !btnPostarLojista.dataset.bound) {
    btnPostarLojista.dataset.bound = 'true';
    btnPostarLojista.addEventListener('click', () => {
      if (tipoInput) tipoInput.value = 'lojista';
      if (campoCodigo) campoCodigo.classList.remove('hidden');
      const titulo = document.getElementById('modalApoiadorTitulo');
      if (titulo) titulo.textContent = 'Postagem Rápida — Lojista Cadastrado';
      if (modal) modal.classList.remove('hidden');
    });
  }

  const btnSolicitarApoio = document.getElementById('btnSolicitarApoio');
  if (btnSolicitarApoio && !btnSolicitarApoio.dataset.bound) {
    btnSolicitarApoio.dataset.bound = 'true';
    btnSolicitarApoio.addEventListener('click', () => {
      if (tipoInput) tipoInput.value = 'solicitacao';
      if (campoCodigo) campoCodigo.classList.add('hidden');
      const titulo = document.getElementById('modalApoiadorTitulo');
      if (titulo) titulo.textContent = 'Solicitar Divulgação no Campo';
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

      const btnSubmit = formApoiador.querySelector('button[type="submit"]');
      const tipo = tipoInput ? tipoInput.value : 'solicitacao';
      const codigo = (document.getElementById('codigoLojista')?.value || '').trim();
      const nomeLoja = (document.getElementById('nomeLoja')?.value || '').trim();
      const whatsapp = (document.getElementById('whatsLoja')?.value || '').trim();
      const servico = (document.getElementById('textoServico')?.value || '').trim();
      const arquivo = document.getElementById('fotoServico')?.files?.[0];

      if (!nomeLoja || !servico || !arquivo) {
        alert('Preencha todos os campos e selecione uma imagem.');
        return;
      }

      if (btnSubmit) btnSubmit.disabled = true;

      try {
        let aprovadoAutomatico = false;

        if (tipo === 'lojista') {
          if (!codigo) {
            alert('Informe o código de acesso do lojista.');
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
          aprovadoAutomatico = true;
        }

        const imagemBase64 = await compactarImagemBase64(arquivo, 720, 0.7);

        await db.collection('apoiadores').add({
          nomeLoja,
          whatsapp,
          servico,
          imagemBase64,
          aprovado: aprovadoAutomatico,
          criadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        formApoiador.reset();
        if (modal) modal.classList.add('hidden');
        alert(
          aprovadoAutomatico
            ? 'Aviso publicado na vitrine com sucesso!'
            : 'Solicitação enviada! Aguarde a liberação do ADM.'
        );
      } catch (err) {
        alert('Erro ao enviar publicação: ' + err.message);
      } finally {
        if (btnSubmit) btnSubmit.disabled = false;
      }
    });
  }
});
