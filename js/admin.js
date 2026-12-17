document.addEventListener('DOMContentLoaded', () => {
  if (typeof ativarProtecaoAntiCopia === 'function') {
    ativarProtecaoAntiCopia();
  }

  const topbarAdm = document.getElementById('topbarAdmAutenticado');
  const loginBox = document.getElementById('loginBox');
  const painelAdm = document.getElementById('painelAdm');
  const btnLogout = document.getElementById('btnLogoutAdm');
  const btnToggleMenu = document.getElementById('btnToggleMenuAdm');
  const menuHamburguer = document.getElementById('menuHamburguerAdm');
  const loginFeedback = document.getElementById('loginFeedbackErro');
  const btnEntrar = document.getElementById('btnEntrarAdm');

  // Flutuante padrão do site para avisos e confirmações do ADM
  const modalAvisoAdm = document.getElementById('modalAvisoAdm');
  const tituloAvisoAdm = document.getElementById('tituloAvisoAdm');
  const corpoAvisoAdm = document.getElementById('corpoAvisoAdm');
  const btnFecharAvisoAdm = document.getElementById('fecharModalAvisoAdm');
  const btnCancelarAvisoAdm = document.getElementById('btnCancelarAvisoAdm');
  const btnConfirmarAvisoAdm = document.getElementById('btnConfirmarAvisoAdm');

  let resolverConfirmacaoAdm = null;

  function fecharModalAvisoAdm(confirmado = false) {
    if (modalAvisoAdm) {
      modalAvisoAdm.classList.add('hidden');
      modalAvisoAdm.style.display = 'none';
    }
    if (resolverConfirmacaoAdm) {
      const resolve = resolverConfirmacaoAdm;
      resolverConfirmacaoAdm = null;
      resolve(confirmado);
    }
  }

  function abrirAvisoAdm(titulo, htmlMensagem) {
    if (!modalAvisoAdm) {
      alert(htmlMensagem.replace(/<[^>]+>/g, ''));
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      resolverConfirmacaoAdm = resolve;
      if (tituloAvisoAdm) tituloAvisoAdm.textContent = titulo || 'Comando ADM';
      if (corpoAvisoAdm) corpoAvisoAdm.innerHTML = htmlMensagem;
      if (btnCancelarAvisoAdm) btnCancelarAvisoAdm.classList.add('hidden');
      if (btnConfirmarAvisoAdm) btnConfirmarAvisoAdm.textContent = 'Entendido';

      modalAvisoAdm.classList.remove('hidden');
      modalAvisoAdm.style.display = 'flex';
    });
  }

  function abrirConfirmacaoAdm(titulo, htmlMensagem, textoConfirmar = 'Confirmar') {
    if (!modalAvisoAdm) {
      return Promise.resolve(confirm(htmlMensagem.replace(/<[^>]+>/g, '')));
    }
    return new Promise((resolve) => {
      resolverConfirmacaoAdm = resolve;
      if (tituloAvisoAdm) tituloAvisoAdm.textContent = titulo || 'Confirmar Ação';
      if (corpoAvisoAdm) corpoAvisoAdm.innerHTML = htmlMensagem;
      if (btnCancelarAvisoAdm) btnCancelarAvisoAdm.classList.remove('hidden');
      if (btnConfirmarAvisoAdm) btnConfirmarAvisoAdm.textContent = textoConfirmar;

      modalAvisoAdm.classList.remove('hidden');
      modalAvisoAdm.style.display = 'flex';
    });
  }

  btnFecharAvisoAdm?.addEventListener('click', () => fecharModalAvisoAdm(false));
  btnCancelarAvisoAdm?.addEventListener('click', () => fecharModalAvisoAdm(false));
  btnConfirmarAvisoAdm?.addEventListener('click', () => fecharModalAvisoAdm(true));
  modalAvisoAdm?.addEventListener('click', (e) => {
    if (e.target === modalAvisoAdm) fecharModalAvisoAdm(false);
  });

  let jogadoresCacheAtual = [];
  let apoiadoresCacheAtual = [];
  let albunsAdminCache = [];
  let fotosEdicaoTemporarias = [];
  let configJogoAtual = {
    dataJogo: '19/12/2026',
    titulo: 'Sábado 19/12/2026 (Manhã)',
    horaPortao: '07h30',
    horaBriefing: '08h15',
    horaGame: '08h30 às 12h00',
    limiteVagas: 25,
    limiteMaximoJogadores: 70,
    especificacao: '',
    especificacaoVideoTipo: 'NENHUM',
    especificacaoVideoUrl: '',
    especificacaoVideoBase64: '',
    brandingSelecionado: 'PMC Mercenário vs Exército Militar'
  };

  function normalizarDataParaInput(valorData) {
    const raw = String(valorData || '').trim();
    const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(raw);
    if (brMatch) {
      return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
    }
    if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
      return raw;
    }
    return '2026-12-19';
  }

  function formatarDataParaExibicao(valorData) {
    const raw = String(valorData || '').trim();
    if (!raw) return '19/12/2026';
    const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (isoMatch) {
      return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
    }
    return raw;
  }

  // Menu Hambúrguer do Comando ADM
  function fecharMenuHamburguer() {
    menuHamburguer?.classList.add('hidden');
    btnToggleMenu?.setAttribute('aria-expanded', 'false');
  }

  btnToggleMenu?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!menuHamburguer) return;
    const vaiAbrir = menuHamburguer.classList.contains('hidden');
    menuHamburguer.classList.toggle('hidden', !vaiAbrir);
    btnToggleMenu.setAttribute('aria-expanded', String(vaiAbrir));
  });

  document.addEventListener('click', (e) => {
    if (!menuHamburguer || menuHamburguer.classList.contains('hidden')) return;
    const alvo = e.target;
    if (menuHamburguer.contains(alvo) || btnToggleMenu?.contains(alvo)) return;
    fecharMenuHamburguer();
  });

  menuHamburguer?.querySelectorAll('a.adm-drawer-link').forEach((link) => {
    link.addEventListener('click', () => {
      fecharMenuHamburguer();
    });
  });

  document.querySelectorAll('button[data-adm-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const alvo = btn.dataset.admSec || 'all';
      const secoes = document.querySelectorAll('#painelAdm .adm-section');

      document.querySelectorAll('button[data-adm-sec]').forEach((b) => {
        b.classList.toggle('is-active', b === btn);
      });

      secoes.forEach((sec) => {
        const mostrar = alvo === 'all' || sec.id === alvo;
        sec.classList.toggle('hidden', !mostrar);
      });

      fecharMenuHamburguer();

      if (alvo !== 'all') {
        document.getElementById(alvo)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Alterna formulários de cadastro via botão
  document.querySelectorAll('button[data-target-form]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const formId = btn.dataset.targetForm;
      const formEl = formId ? document.getElementById(formId) : null;
      if (!formEl) return;

      const vaiAbrir = formEl.classList.contains('hidden');
      formEl.classList.toggle('hidden', !vaiAbrir);

      if (btn.id === 'btnToggleFormBriefing') {
        btn.textContent = vaiAbrir ? 'Fechar Cadastro de Briefing' : '+ Cadastrar Novo Briefing';
      } else if (btn.id === 'btnToggleFormAlbum') {
        btn.textContent = vaiAbrir ? 'Fechar Novo Álbum' : '+ Criar Novo Álbum';
      }
    });
  });

  function ocultarFormularioAposSalvar(formId, btnId, textoFechado) {
    const formEl = document.getElementById(formId);
    const btnEl = document.getElementById(btnId);
    if (formEl) formEl.classList.add('hidden');
    if (btnEl && textoFechado) btnEl.textContent = textoFechado;
  }

  function mostrarErroLogin(msg) {
    if (!loginFeedback) return;
    loginFeedback.textContent = msg;
    loginFeedback.classList.remove('hidden');
  }

  function limparErroLogin() {
    if (!loginFeedback) return;
    loginFeedback.textContent = '';
    loginFeedback.classList.add('hidden');
  }

  auth.onAuthStateChanged(async (user) => {
    if (!user) {
      localStorage.removeItem('bengasi_perfil_ui');
      window.AntiFlicker?.revelar({ ehAdmin: false });
      fecharMenuHamburguer();
      topbarAdm?.classList.add('hidden');
      loginBox?.classList.remove('hidden');
      painelAdm?.classList.add('hidden');
      return;
    }

    try {
      const byUidSnap = await db.collection('admins').doc(user.uid).get();
      let ehAdmin = byUidSnap.exists && byUidSnap.data()?.ativo === true;

      if (!ehAdmin && user.email) {
        const byEmailSnap = await db.collection('admins').doc(user.email.toLowerCase()).get();
        ehAdmin = byEmailSnap.exists && byEmailSnap.data()?.ativo === true;
      }

      localStorage.setItem('bengasi_perfil_ui', JSON.stringify({
        uid: user.uid,
        ehAdmin
      }));
      window.AntiFlicker?.revelar({ ehAdmin });

      if (!ehAdmin) {
        mostrarErroLogin(
          `Conta autenticada (${user.email}), mas sem permissão na coleção "admins" (UID: ${user.uid}).`
        );
        await auth.signOut();
        return;
      }

      limparErroLogin();
      fecharMenuHamburguer();
      topbarAdm?.classList.remove('hidden');
      loginBox?.classList.add('hidden');
      painelAdm?.classList.remove('hidden');

      carregarConfigJogoAtual();
      iniciarBrandings();
      iniciarGestaoJogadores();
      iniciarGestaoApoiadores();
      iniciarAlbunsAdmin();
      iniciarHistoricoJogos();
    } catch (err) {
      console.error('Erro ao verificar permissão de ADM:', err);
      mostrarErroLogin('Erro ao consultar permissão no Firestore: ' + err.message);
    }
  });

  const formLoginAdm = document.getElementById('formLoginAdm');
  if (formLoginAdm && !formLoginAdm.dataset.bound) {
    formLoginAdm.dataset.bound = 'true';
    formLoginAdm.addEventListener('submit', async (e) => {
      e.preventDefault();
      limparErroLogin();

      const email = (document.getElementById('emailAdm')?.value || '').trim();
      const senha = document.getElementById('senhaAdm')?.value || '';

      if (!email || !senha) return;
      if (btnEntrar) btnEntrar.disabled = true;

      try {
        await auth.signInWithEmailAndPassword(email, senha);
      } catch (err) {
        mostrarErroLogin('E-mail ou senha inválidos (' + (err.code || err.message) + ').');
      } finally {
        if (btnEntrar) btnEntrar.disabled = false;
      }
    });
  }

  if (btnLogout && !btnLogout.dataset.bound) {
    btnLogout.dataset.bound = 'true';
    btnLogout.addEventListener('click', async () => {
      fecharMenuHamburguer();
      localStorage.removeItem('bengasi_perfil_ui');
      await auth.signOut();
    });
  }

  // Controle dos campos de vídeo explicativo na Especificação do Jogo
  const tipoVideoEspecSelect = document.getElementById('tipoVideoEspecificacao');
  const blocoUrlVideoEspec = document.getElementById('blocoUrlVideoEspecificacao');
  const blocoArquivoVideoEspec = document.getElementById('blocoArquivoVideoEspecificacao');

  function atualizarCamposVideoEspecificacao() {
    const tipo = tipoVideoEspecSelect?.value || 'NENHUM';
    blocoUrlVideoEspec?.classList.toggle('hidden', tipo !== 'URL');
    blocoArquivoVideoEspec?.classList.toggle('hidden', tipo !== 'ARQUIVO');
  }

  tipoVideoEspecSelect?.addEventListener('change', atualizarCamposVideoEspecificacao);
  atualizarCamposVideoEspecificacao();

  function atualizarStatusVideoEspecificacao(dados) {
    const statusEl = document.getElementById('statusVideoEspecificacaoAtual');
    if (!statusEl) return;

    const tipo = dados?.especificacaoVideoTipo || 'NENHUM';
    if (tipo === 'URL' && dados?.especificacaoVideoUrl) {
      statusEl.textContent = `Vídeo explicativo ativo (Link/MP4): ${dados.especificacaoVideoUrl}`;
    } else if (tipo === 'ARQUIVO' && dados?.especificacaoVideoBase64) {
      statusEl.textContent = 'Vídeo explicativo ativo (Arquivo carregado).';
    } else {
      statusEl.textContent = '';
    }
  }

  // 1. Configuração do Jogo por Dia Específico, Limites de Jogadores, Especificação, Vídeo e Briefing/Branding
  function carregarConfigJogoAtual() {
    db.collection('config_jogo').doc('atual').onSnapshot((doc) => {
      if (!doc.exists) return;
      const d = doc.data();
      configJogoAtual = { ...configJogoAtual, ...d };

      const inputData = document.getElementById('dataEspecificaJogo');
      const inputTitulo = document.getElementById('tituloListaJogo');
      const inputPortao = document.getElementById('horaPortaoInput');
      const inputBriefing = document.getElementById('horaBriefingInput');
      const inputGame = document.getElementById('horaGameInput');
      const inputLimiteVagas = document.getElementById('limiteVagasInput');
      const inputLimiteMax = document.getElementById('limiteMaximoJogadoresInput');
      const inputEspec = document.getElementById('especificacaoJogoInput');
      const selectBrand = document.getElementById('selectBrandingJogo');
      const inputUrlVideo = document.getElementById('urlVideoEspecificacao');

      if (inputData) inputData.value = normalizarDataParaInput(d.dataJogo);
      if (inputTitulo && d.titulo) inputTitulo.value = d.titulo;
      if (inputPortao && d.horaPortao) inputPortao.value = d.horaPortao;
      if (inputBriefing && d.horaBriefing) inputBriefing.value = d.horaBriefing;
      if (inputGame && d.horaGame) inputGame.value = d.horaGame;
      if (inputLimiteVagas) inputLimiteVagas.value = String(Math.max(1, Number(d.limiteVagas) || 25));
      if (inputLimiteMax && d.limiteMaximoJogadores !== undefined) {
        inputLimiteMax.value = String(Math.max(0, Number(d.limiteMaximoJogadores) || 0));
      }
      if (inputEspec && typeof d.especificacao === 'string') inputEspec.value = d.especificacao;
      if (selectBrand && d.brandingSelecionado) {
        const existeOpcao = Array.from(selectBrand.options).some((opt) => opt.value === d.brandingSelecionado);
        if (!existeOpcao) {
          const opt = document.createElement('option');
          opt.value = d.brandingSelecionado;
          opt.textContent = d.brandingSelecionado;
          selectBrand.appendChild(opt);
        }
        selectBrand.value = d.brandingSelecionado;
      }

      if (tipoVideoEspecSelect) {
        tipoVideoEspecSelect.value = d.especificacaoVideoTipo || 'NENHUM';
        atualizarCamposVideoEspecificacao();
      }
      if (inputUrlVideo) {
        inputUrlVideo.value = d.especificacaoVideoUrl || '';
      }
      atualizarStatusVideoEspecificacao(d);
    });
  }

  async function obterDadosFormularioJogo() {
    const limiteVagas = Math.max(1, Number(document.getElementById('limiteVagasInput')?.value) || 25);
    const limiteMaximoJogadores = Math.max(0, Number(document.getElementById('limiteMaximoJogadoresInput')?.value) || 0);
    const tipoVideo = tipoVideoEspecSelect?.value || 'NENHUM';
    const dataRaw = (document.getElementById('dataEspecificaJogo')?.value || '').trim();
    const dataFormatada = formatarDataParaExibicao(dataRaw || '19/12/2026');

    let especificacaoVideoUrl = '';
    let especificacaoVideoBase64 = '';

    if (tipoVideo === 'URL') {
      especificacaoVideoUrl = (document.getElementById('urlVideoEspecificacao')?.value || '').trim();
      if (!especificacaoVideoUrl) {
        throw new Error('Informe o link ou caminho do vídeo explicativo.');
      }
    } else if (tipoVideo === 'ARQUIVO') {
      const vidFile = document.getElementById('arquivoVideoEspecificacao')?.files?.[0];
      if (vidFile) {
        if (vidFile.size > 700 * 1024) {
          throw new Error('Para salvar direto no Firestore sem estourar o limite de 1 MB, use um vídeo curto de até 700 KB ou escolha "Link / Caminho de Vídeo MP4".');
        }
        especificacaoVideoBase64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Falha ao ler o vídeo explicativo.'));
          reader.readAsDataURL(vidFile);
        });
      } else if (configJogoAtual.especificacaoVideoTipo === 'ARQUIVO' && configJogoAtual.especificacaoVideoBase64) {
        especificacaoVideoBase64 = configJogoAtual.especificacaoVideoBase64;
      } else {
        throw new Error('Selecione um arquivo de vídeo explicativo curto.');
      }
    }

    return {
      dataJogo: dataFormatada,
      titulo: (document.getElementById('tituloListaJogo')?.value || '').trim(),
      horaPortao: (document.getElementById('horaPortaoInput')?.value || '07h30').trim(),
      horaBriefing: (document.getElementById('horaBriefingInput')?.value || '08h15').trim(),
      horaGame: (document.getElementById('horaGameInput')?.value || '08h30 às 12h00').trim(),
      limiteVagas,
      limiteMaximoJogadores,
      especificacao: (document.getElementById('especificacaoJogoInput')?.value || '').trim(),
      especificacaoVideoTipo: tipoVideo,
      especificacaoVideoUrl,
      especificacaoVideoBase64,
      brandingSelecionado: document.getElementById('selectBrandingJogo')?.value || 'PMC Mercenário vs Exército Militar',
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    };
  }

  const formConfigJogoDia = document.getElementById('formConfigJogoDia');
  if (formConfigJogoDia && !formConfigJogoDia.dataset.bound) {
    formConfigJogoDia.dataset.bound = 'true';
    formConfigJogoDia.addEventListener('submit', async (e) => {
      e.preventDefault();
      try {
        const dados = await obterDadosFormularioJogo();
        if (!dados.titulo) return;

        await db.collection('config_jogo').doc('atual').set(dados, { merge: true });
        const inputArq = document.getElementById('arquivoVideoEspecificacao');
        if (inputArq) inputArq.value = '';
        atualizarStatusVideoEspecificacao(dados);

        const tetoPorLado = dados.limiteMaximoJogadores > 0
          ? `${Math.floor(dados.limiteMaximoJogadores / 2)} por facção (${dados.limiteMaximoJogadores} total)`
          : 'expansão contínua';
        await abrirAvisoAdm(
          'Configuração Salva',
          `Configuração salva (<strong>${escaparHTML(dados.dataJogo)}</strong>)!<br>Início: <strong>${dados.limiteVagas}</strong> por facção | Teto: <strong>${escaparHTML(tetoPorLado)}</strong>.`
        );
      } catch (err) {
        await abrirAvisoAdm('Atenção', escaparHTML(err.message));
      }
    });
  }

  async function limparColecaoCompleta(colecaoNome) {
    const snap = await db.collection(colecaoNome).get();
    if (snap.empty) return;
    const batch = db.batch();
    snap.docs.forEach((doc) => batch.delete(doc.ref));
    await batch.commit();
  }

  const btnArquivarENovaLista = document.getElementById('btnArquivarENovaLista');
  if (btnArquivarENovaLista && !btnArquivarENovaLista.dataset.bound) {
    btnArquivarENovaLista.dataset.bound = 'true';
    btnArquivarENovaLista.addEventListener('click', async () => {
      try {
        const novaConfig = await obterDadosFormularioJogo();
        if (!novaConfig.dataJogo || !novaConfig.titulo) {
          await abrirAvisoAdm('Campos Obrigatórios', 'Informe a <strong>Data do Jogo</strong> e o <strong>Título/Turno</strong> da nova lista.');
          return;
        }

        const ok = await abrirConfirmacaoAdm(
          'Arquivar e Abrir Nova Lista',
          `Arquivar a lista atual no histórico, ocultar parceiros da vitrine até confirmarem presença e iniciar a lista de <strong>${escaparHTML(novaConfig.titulo)}</strong> (${escaparHTML(novaConfig.dataJogo)})?`,
          'Arquivar e Abrir'
        );
        if (!ok) return;

        await db.collection('historico_jogos').add({
          dataJogo: formatarDataParaExibicao(configJogoAtual.dataJogo || '19/12/2026'),
          titulo: configJogoAtual.titulo || 'Jogo Anterior',
          horaPortao: configJogoAtual.horaPortao || '07h30',
          horaBriefing: configJogoAtual.horaBriefing || '08h15',
          horaGame: configJogoAtual.horaGame || '08h30 às 12h00',
          limiteVagas: Number(configJogoAtual.limiteVagas) || 25,
          limiteMaximoJogadores: Number(configJogoAtual.limiteMaximoJogadores) || 0,
          especificacao: configJogoAtual.especificacao || '',
          especificacaoVideoTipo: configJogoAtual.especificacaoVideoTipo || 'NENHUM',
          especificacaoVideoUrl: configJogoAtual.especificacaoVideoUrl || '',
          brandingSelecionado: configJogoAtual.brandingSelecionado || '',
          totalInscritos: jogadoresCacheAtual.length,
          jogadores: jogadoresCacheAtual.map((j) => ({
            nome: j.nome,
            faccao: j.faccao,
            pago: Boolean(j.pago)
          })),
          arquivadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        await limparColecaoCompleta('inscricoes_jogo');

        const apoiadoresSnap = await db.collection('apoiadores').get();
        if (!apoiadoresSnap.empty) {
          const batchApo = db.batch();
          apoiadoresSnap.docs.forEach((doc) => {
            batchApo.set(doc.ref, {
              exibirNaVitrine: false,
              dataJogo: novaConfig.dataJogo
            }, { merge: true });
          });
          await batchApo.commit();
        }

        const lojistasSnap = await db.collection('lojistas_autorizados').get();
        if (!lojistasSnap.empty) {
          const batchLojistas = db.batch();
          lojistasSnap.docs.forEach((doc) => {
            batchLojistas.set(doc.ref, {
              exibirNaVitrine: false,
              viaCodigo: false,
              dataJogo: novaConfig.dataJogo
            }, { merge: true });
          });
          await batchLojistas.commit();
        }

        await db.collection('config_jogo').doc('atual').set({
          ...novaConfig,
          listaAtivaData: novaConfig.dataJogo
        }, { merge: true });

        await abrirAvisoAdm(
          'Nova Lista Aberta',
          'Lista arquivada, parceiros mantidos no cadastro (fora da vitrine até confirmarem presença) e nova lista aberta!'
        );
      } catch (err) {
        await abrirAvisoAdm('Erro', `Erro ao arquivar/criar nova lista: ${escaparHTML(err.message)}`);
      }
    });
  }

  // Cadastro e Listagem de Briefings / Brandings
  const formNovoBranding = document.getElementById('formNovoBranding');
  if (formNovoBranding && !formNovoBranding.dataset.bound) {
    formNovoBranding.dataset.bound = 'true';
    formNovoBranding.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nome = (document.getElementById('nomeNovoBranding')?.value || '').trim();
      const descricao = (document.getElementById('descricaoNovoBranding')?.value || '').trim();
      const arquivo = document.getElementById('imagemNovoBranding')?.files?.[0];
      if (!nome || !arquivo) return;

      const imagemBase64 = await compactarImagemBase64(arquivo, 800, 0.72);
      await db.collection('brandings_jogo').add({
        nome,
        descricao,
        imagemBase64,
        criadoEm: firebase.firestore.FieldValue.serverTimestamp()
      });

      e.target.reset();
      ocultarFormularioAposSalvar('formNovoBranding', 'btnToggleFormBriefing', '+ Cadastrar Novo Briefing');
      await abrirAvisoAdm('Briefing Salvo', 'Briefing cadastrado com sucesso!');
    });
  }

  function iniciarBrandings() {
    db.collection('brandings_jogo').orderBy('criadoEm', 'desc').onSnapshot((snap) => {
      const selectBrand = document.getElementById('selectBrandingJogo');
      const grid = document.getElementById('listaBrandingsCadastrados');
      const valorAtualSelect = selectBrand?.value || configJogoAtual.brandingSelecionado;

      if (selectBrand) {
        const opcoesPadrao = ['PMC Mercenário vs Exército Militar'];
        const nomesCadastrados = snap.docs.map((d) => d.data().nome).filter(Boolean);
        const todasOpcoes = Array.from(new Set([...opcoesPadrao, ...nomesCadastrados]));

        selectBrand.innerHTML = todasOpcoes
          .map((nome) => `<option value="${escaparHTML(nome)}">${escaparHTML(nome)}</option>`)
          .join('');

        if (valorAtualSelect && todasOpcoes.includes(valorAtualSelect)) {
          selectBrand.value = valorAtualSelect;
        }
      }

      if (!grid) return;
      if (snap.empty) {
        grid.innerHTML = '<p style="color:#9ca3af;">Nenhum briefing extra cadastrado ainda.</p>';
        return;
      }

      grid.innerHTML = snap.docs.map((doc) => {
        const b = doc.data();
        return `
          <article class="supporter-card">
            ${renderizarImagemSegura(b.imagemBase64, b.nome)}
            <div class="supporter-body">
              <h4>${escaparHTML(b.nome)}</h4>
              <p>${escaparHTML(b.descricao || '')}</p>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn-primary" onclick="selecionarBrandingAtivo('${escaparHTML(b.nome)}')">Usar neste Jogo</button>
                <button type="button" class="btn-outline" style="border-color:#ef4444; color:#ef4444;" onclick="excluirBranding('${doc.id}')">Excluir</button>
              </div>
            </div>
          </article>
        `;
      }).join('');
    });
  }

  window.selecionarBrandingAtivo = async (nomeBranding) => {
    const selectBrand = document.getElementById('selectBrandingJogo');
    if (selectBrand) selectBrand.value = nomeBranding;
    await db.collection('config_jogo').doc('atual').set({
      brandingSelecionado: nomeBranding,
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true });
    await abrirAvisoAdm('Briefing Ativo', `Briefing <strong>${escaparHTML(nomeBranding)}</strong> selecionado para o jogo!`);
  };

  window.excluirBranding = async (id) => {
    const ok = await abrirConfirmacaoAdm('Excluir Briefing', 'Deseja realmente excluir este briefing?', 'Excluir');
    if (!ok) return;
    await db.collection('brandings_jogo').doc(id).delete();
  };

  // 2. Gestão de Pagamentos
  function iniciarGestaoJogadores() {
    db.collection('inscricoes_jogo').orderBy('criadoEm', 'asc').onSnapshot((snap) => {
      const div = document.getElementById('listaGestaoJogadores');
      jogadoresCacheAtual = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      if (!div) return;

      if (snap.empty) {
        div.innerHTML = '<p style="color:#9ca3af;">Nenhum jogador na lista no momento.</p>';
        return;
      }

      div.innerHTML = snap.docs.map((doc) => {
        const j = doc.data();
        return `
          <div style="display:flex; justify-content:space-between; align-items:center; padding:10px 0; border-bottom:1px solid #2a3238; gap:10px; flex-wrap:wrap;">
            <div>
              <strong>${escaparHTML(j.nome)}</strong>
              <span style="color:#9ca3af; font-size:0.82rem;">[${escaparHTML(j.faccao)}]</span>
              ${j.pago ? '<span class="badge-pago">💰 PAGO</span>' : '<span style="color:#9ca3af; font-size:0.8rem;">Pendente</span>'}
            </div>
            <div style="display:flex; gap:8px;">
              <button type="button" class="${j.pago ? 'btn-outline' : 'btn-primary'}" onclick="alternarPago('${doc.id}', ${!j.pago})">
                ${j.pago ? 'Desmarcar 💰' : 'Marcar 💰 Pago'}
              </button>
              <button type="button" class="btn-outline" style="border-color:#ef4444; color:#ef4444;" onclick="excluirJogador('${doc.id}')">
                Remover
              </button>
            </div>
          </div>
        `;
      }).join('');
    });
  }

  window.alternarPago = async (id, novoStatus) => {
    await db.collection('inscricoes_jogo').doc(id).update({ pago: novoStatus });
  };

  window.excluirJogador = async (id) => {
    const ok = await abrirConfirmacaoAdm('Remover Operador', 'Deseja remover este operador da lista?', 'Remover');
    if (!ok) return;
    await db.collection('inscricoes_jogo').doc(id).delete();
  };

  // 3. Gestão de Apoiadores e Lojistas (Nome e Código Automáticos + Envio WhatsApp)
  function gerarCodigoUnicoLojista() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `BENGASI-${num}`;
  }

  function gerarNomeAutomaticoLojista() {
    const num = Math.floor(100 + Math.random() * 900);
    return `Lojista Parceiro #${num}`;
  }

  function formatarLinkWhatsAppLojista(telefone, nomeLoja, codigo) {
    let limpo = String(telefone || '').replace(/\D/g, '');
    if (!limpo) return '';
    if (limpo.length === 11) {
      limpo = '55' + limpo;
    } else if (!limpo.startsWith('55')) {
      limpo = '55' + limpo;
    }

    const texto = encodeURIComponent(
      `Olá *${nomeLoja}*! Sua solicitação no *Ruínas Bengasi Airsoft* foi aprovada para o jogo da semana.\n` +
      `Seu código de acesso na Área do Lojista é: *${codigo}*`
    );
    return `https://api.whatsapp.com/send?phone=${limpo}&text=${texto}`;
  }

  const btnGerarNovoLojistaAuto = document.getElementById('btnGerarNovoLojistaAuto');
  if (btnGerarNovoLojistaAuto && !btnGerarNovoLojistaAuto.dataset.bound) {
    btnGerarNovoLojistaAuto.dataset.bound = 'true';
    btnGerarNovoLojistaAuto.addEventListener('click', async () => {
      const nomeAuto = gerarNomeAutomaticoLojista();
      const codigoAuto = gerarCodigoUnicoLojista();
      const dataJogoAtual = formatarDataParaExibicao(configJogoAtual.dataJogo || '19/12/2026');

      await db.collection('lojistas_autorizados').add({
        nome: nomeAuto,
        codigo: codigoAuto,
        ativo: true,
        viaCodigo: false,
        exibirNaVitrine: false,
        dataJogo: dataJogoAtual,
        criadoEm: firebase.firestore.FieldValue.serverTimestamp()
      });

      await abrirAvisoAdm(
        'Lojista Gerado',
        `Lojista gerado automaticamente!<br><strong>Nome:</strong> ${escaparHTML(nomeAuto)}<br><strong>Código:</strong> <code>${escaparHTML(codigoAuto)}</code>`
      );
    });
  }

  function iniciarGestaoApoiadores() {
    db.collection('apoiadores').orderBy('criadoEm', 'desc').onSnapshot((snap) => {
      const div = document.getElementById('listaGestaoApoiadores');
      apoiadoresCacheAtual = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      if (!div) return;

      if (!apoiadoresCacheAtual.length) {
        div.innerHTML = '<p style="color:#9ca3af;">Nenhuma solicitação ou lojista no momento.</p>';
        return;
      }

      div.innerHTML = apoiadoresCacheAtual.map((a) => {
        const imagem = a.imagemBase64 || 'images/banner-share.jpg';
        const nomeExibido = a.nomeLoja || gerarNomeAutomaticoLojista();
        const codigoExibido = a.codigoAcesso || '';
        const linkWpp = formatarLinkWhatsAppLojista(a.whatsapp, nomeExibido, codigoExibido || 'PENDENTE');
        const statusLabel = a.aprovado && a.exibirNaVitrine !== false
          ? 'ACEITO NA VITRINE'
          : (a.aprovado ? 'CADASTRADO (FORA DA VITRINE)' : 'AGUARDANDO APROVAÇÃO');

        return `
          <article class="supporter-card">
            ${renderizarImagemSegura(imagem, nomeExibido)}
            <div class="supporter-body">
              <span class="badge-live">${statusLabel}</span>
              <h4>${escaparHTML(nomeExibido)}</h4>
              <p>${escaparHTML(a.servico || '')}</p>
              ${a.whatsapp ? `<p style="font-size:0.8rem; color:#9ca3af;">WhatsApp: ${escaparHTML(a.whatsapp)}</p>` : ''}
              ${codigoExibido ? `<p style="font-size:0.82rem; color:#fbbf24;"><strong>Código:</strong> <code>${escaparHTML(codigoExibido)}</code></p>` : ''}
              <div class="adm-card-actions">
                <button type="button" class="btn-primary adm-card-btn" onclick="aceitarEGerarCodigoLojista('${a.id}')">
                  ${a.aprovado && codigoExibido ? 'Regerar Código' : 'Aceitar & Gerar Código'}
                </button>
                <div class="adm-card-row-split">
                  ${
                    linkWpp
                      ? `<a href="${linkWpp}" target="_blank" rel="noopener noreferrer" class="btn-wpp adm-wpp-btn">WhatsApp</a>`
                      : ''
                  }
                  <button type="button" class="btn-outline adm-delete-btn" onclick="excluirApoiador('${a.id}')">
                    Excluir
                  </button>
                </div>
              </div>
            </div>
          </article>
        `;
      }).join('');
    });
  }

  window.aceitarEGerarCodigoLojista = async (id) => {
    const item = apoiadoresCacheAtual.find((x) => x.id === id);
    if (!item) return;

    const nomeFinal = (item.nomeLoja || '').trim() || gerarNomeAutomaticoLojista();
    const codigoGerado = gerarCodigoUnicoLojista();
    const dataJogoAtual = formatarDataParaExibicao(item.dataJogo || configJogoAtual.dataJogo || '19/12/2026');

    await db.collection('apoiadores').doc(id).set({
      nomeLoja: nomeFinal,
      codigoAcesso: codigoGerado,
      aprovado: true,
      exibirNaVitrine: true,
      dataJogo: dataJogoAtual
    }, { merge: true });

    const vinculoSnap = await db.collection('lojistas_autorizados').where('apoiadorId', '==', id).get();
    const dadosLojista = {
      nome: nomeFinal,
      codigo: codigoGerado,
      whatsapp: item.whatsapp || '',
      descricao: item.servico || '',
      imagemBase64: item.imagemBase64 || '',
      apoiadorId: id,
      viaCodigo: false,
      exibirNaVitrine: true,
      dataJogo: dataJogoAtual,
      ativo: true,
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (!vinculoSnap.empty) {
      await vinculoSnap.docs[0].ref.set(dadosLojista, { merge: true });
    } else {
      await db.collection('lojistas_autorizados').add({
        ...dadosLojista,
        criadoEm: firebase.firestore.FieldValue.serverTimestamp()
      });
    }

    await abrirAvisoAdm(
      'Lojista Aceito',
      `Lojista aceito para o jogo da semana!<br><strong>Nome:</strong> ${escaparHTML(nomeFinal)}<br><strong>Código automático:</strong> <code>${escaparHTML(codigoGerado)}</code><br>Use <strong>WhatsApp</strong> no card para mandar direto ao número cadastrado.`
    );
  };

  window.excluirApoiador = async (id) => {
    const ok = await abrirConfirmacaoAdm('Excluir Postagem', 'Excluir esta postagem de apoiador/lojista?', 'Excluir');
    if (!ok) return;

    const item = apoiadoresCacheAtual.find((x) => x.id === id);
    await db.collection('apoiadores').doc(id).delete();

    const porIdSnap = await db.collection('lojistas_autorizados').where('apoiadorId', '==', id).get();
    const batch = db.batch();
    porIdSnap.docs.forEach((doc) => batch.delete(doc.ref));

    if (item?.codigoAcesso) {
      const porCodSnap = await db.collection('lojistas_autorizados').where('codigo', '==', item.codigoAcesso).get();
      porCodSnap.docs.forEach((doc) => batch.delete(doc.ref));
    }

    if (!porIdSnap.empty || item?.codigoAcesso) {
      await batch.commit();
    }
  };

  // 4. Criar, Editar e Excluir Álbuns com Compactação Base64
  const formCriarAlbum = document.getElementById('formCriarAlbum');
  if (formCriarAlbum && !formCriarAlbum.dataset.bound) {
    formCriarAlbum.dataset.bound = 'true';
    formCriarAlbum.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nome = (document.getElementById('nomeAlbum')?.value || '').trim();
      const categoria = document.getElementById('categoriaAlbum')?.value || 'JOGOS';
      const arquivos = Array.from(document.getElementById('fotosAlbumInput')?.files || []);
      const statusEl = document.getElementById('statusCompactacao');
      const btn = document.getElementById('btnSalvarAlbum');

      if (!nome || !arquivos.length) return;
      if (btn) btn.disabled = true;

      try {
        const fotosBase64 = [];
        for (let i = 0; i < arquivos.length; i++) {
          if (statusEl) statusEl.textContent = `Compactando foto ${i + 1} de ${arquivos.length}...`;
          const b64 = await compactarImagemBase64(arquivos[i], 960, 0.7);
          fotosBase64.push(b64);
        }

        if (statusEl) statusEl.textContent = 'Salvando álbum no banco...';
        await db.collection('albuns').add({
          nome,
          categoria,
          fotosBase64,
          criadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        e.target.reset();
        if (statusEl) statusEl.textContent = 'Álbum publicado com sucesso!';
        ocultarFormularioAposSalvar('formCriarAlbum', 'btnToggleFormAlbum', '+ Criar Novo Álbum');
        await abrirAvisoAdm('Álbum Publicado', 'Álbum publicado com sucesso na galeria!');
      } catch (err) {
        await abrirAvisoAdm('Erro', `Erro ao publicar álbum: ${escaparHTML(err.message)}`);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function iniciarAlbunsAdmin() {
    db.collection('albuns').orderBy('criadoEm', 'desc').onSnapshot((snap) => {
      const grid = document.getElementById('listaAlbunsAdmin');
      albunsAdminCache = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      if (!grid) return;

      if (!albunsAdminCache.length) {
        grid.innerHTML = '<p style="color:#9ca3af;">Nenhum álbum cadastrado no momento.</p>';
        return;
      }

      grid.innerHTML = albunsAdminCache.map((a) => {
        const fotos = Array.isArray(a.fotosBase64) ? a.fotosBase64 : [];
        const capa = fotos[0] || 'images/banner-share.jpg';
        const imgHtml = typeof renderizarImagemSegura === 'function'
          ? renderizarImagemSegura(capa, a.nome || 'Álbum')
          : `<div class="img-frame"><img src="${escaparHTML(capa)}" alt="${escaparHTML(a.nome)}" class="img-fade is-loaded"></div>`;

        return `
          <article class="supporter-card">
            ${imgHtml}
            <div class="supporter-body">
              <span class="badge-live">${escaparHTML(a.categoria || 'JOGOS')}</span>
              <h4>${escaparHTML(a.nome)}</h4>
              <p>${fotos.length} foto(s) no álbum</p>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                <button type="button" class="btn-secondary" onclick="abrirModalEditarAlbum('${escaparHTML(a.id)}')">
                  Editar Álbum
                </button>
                <button type="button" class="btn-outline" style="border-color:#ef4444; color:#ef4444;" onclick="excluirAlbum('${escaparHTML(a.id)}')">
                  Excluir
                </button>
              </div>
            </div>
          </article>
        `;
      }).join('');
    });
  }

  function renderizarFotosEdicaoAlbum() {
    const grid = document.getElementById('gridFotosEdicaoAlbum');
    const qtdEl = document.getElementById('qtdFotosEdicao');
    if (qtdEl) qtdEl.textContent = String(fotosEdicaoTemporarias.length);
    if (!grid) return;

    if (!fotosEdicaoTemporarias.length) {
      grid.innerHTML = '<p style="color:#9ca3af;">Nenhuma foto neste álbum no momento.</p>';
      return;
    }

    grid.innerHTML = fotosEdicaoTemporarias.map((foto, idx) => `
      <article class="supporter-card">
        ${typeof renderizarImagemSegura === 'function'
          ? renderizarImagemSegura(foto, `Foto ${idx + 1}`)
          : `<div class="img-frame"><img src="${escaparHTML(foto)}" alt="Foto ${idx + 1}" class="img-fade is-loaded"></div>`}
        <div class="supporter-body" style="padding:10px;">
          <button type="button" class="btn-outline w-full" style="border-color:#ef4444; color:#ef4444; min-height:36px;" onclick="removerFotoEdicaoAlbum(${idx})">
            Remover Foto ${idx + 1}
          </button>
        </div>
      </article>
    `).join('');
  }

  window.removerFotoEdicaoAlbum = (index) => {
    fotosEdicaoTemporarias.splice(index, 1);
    renderizarFotosEdicaoAlbum();
  };

  window.abrirModalEditarAlbum = (albumId) => {
    const album = albunsAdminCache.find((a) => a.id === albumId);
    const modal = document.getElementById('modalEditarAlbum');
    if (!album || !modal) return;

    document.getElementById('editAlbumId').value = album.id;
    document.getElementById('editNomeAlbum').value = album.nome || '';
    document.getElementById('editCategoriaAlbum').value = album.categoria || 'JOGOS';
    document.getElementById('editNovasFotosInput').value = '';
    const statusEl = document.getElementById('statusEdicaoAlbum');
    if (statusEl) statusEl.textContent = '';

    fotosEdicaoTemporarias = Array.isArray(album.fotosBase64) ? [...album.fotosBase64] : [];
    renderizarFotosEdicaoAlbum();
    modal.classList.remove('hidden');
    modal.style.display = 'flex';
  };

  function fecharModalEdicaoAlbum() {
    const modal = document.getElementById('modalEditarAlbum');
    if (modal) {
      modal.classList.add('hidden');
      modal.style.display = 'none';
    }
    fotosEdicaoTemporarias = [];
  }

  document.getElementById('fecharModalEditarAlbum')?.addEventListener('click', fecharModalEdicaoAlbum);
  document.getElementById('btnCancelarEdicaoAlbum')?.addEventListener('click', fecharModalEdicaoAlbum);
  document.getElementById('modalEditarAlbum')?.addEventListener('click', (e) => {
    if (e.target.id === 'modalEditarAlbum') fecharModalEdicaoAlbum();
  });

  const formEditarAlbum = document.getElementById('formEditarAlbum');
  if (formEditarAlbum && !formEditarAlbum.dataset.bound) {
    formEditarAlbum.dataset.bound = 'true';
    formEditarAlbum.addEventListener('submit', async (e) => {
      e.preventDefault();
      const albumId = document.getElementById('editAlbumId')?.value;
      const nome = (document.getElementById('editNomeAlbum')?.value || '').trim();
      const categoria = document.getElementById('editCategoriaAlbum')?.value || 'JOGOS';
      const novasFotosFiles = Array.from(document.getElementById('editNovasFotosInput')?.files || []);
      const statusEl = document.getElementById('statusEdicaoAlbum');
      const btn = document.getElementById('btnSalvarEdicaoAlbum');

      if (!albumId || !nome) return;
      if (btn) btn.disabled = true;

      try {
        const fotosAtualizadas = [...fotosEdicaoTemporarias];

        for (let i = 0; i < novasFotosFiles.length; i++) {
          if (statusEl) {
            statusEl.textContent = `Compactando nova foto ${i + 1} de ${novasFotosFiles.length}...`;
          }
          const b64 = await compactarImagemBase64(novasFotosFiles[i], 960, 0.7);
          fotosAtualizadas.push(b64);
        }

        if (fotosAtualizadas.length > 30) {
          await abrirAvisoAdm('Limite Excedido', 'Limite máximo de 30 fotos por álbum. Remova algumas fotos antes de salvar.');
          return;
        }

        if (statusEl) statusEl.textContent = 'Salvando alterações do álbum...';
        await db.collection('albuns').doc(albumId).update({
          nome,
          categoria,
          fotosBase64: fotosAtualizadas,
          atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        fecharModalEdicaoAlbum();
        await abrirAvisoAdm('Álbum Atualizado', 'Álbum atualizado com sucesso!');
      } catch (err) {
        await abrirAvisoAdm('Erro', `Erro ao atualizar álbum: ${escaparHTML(err.message)}`);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  window.excluirAlbum = async (id) => {
    const ok = await abrirConfirmacaoAdm('Excluir Álbum', 'Tem certeza que deseja excluir este álbum permanentemente?', 'Excluir');
    if (!ok) return;
    await db.collection('albuns').doc(id).delete();
  };

  // 5. Histórico de Jogos / Listas Antigas
  function iniciarHistoricoJogos() {
    db.collection('historico_jogos').orderBy('arquivadoEm', 'desc').onSnapshot((snap) => {
      const container = document.getElementById('listaHistoricoJogos');
      if (!container) return;

      if (snap.empty) {
        container.innerHTML = '<p style="color:#9ca3af;">Nenhuma lista antiga arquivada ainda.</p>';
        return;
      }

      container.innerHTML = snap.docs.map((doc) => {
        const h = doc.data();
        const jogadores = Array.isArray(h.jogadores) ? h.jogadores : [];
        const nomesResumo = jogadores.length
          ? jogadores.map((j) => `${escaparHTML(j.nome)} (${escaparHTML(j.faccao)}${j.pago ? ' 💰' : ''})`).join(' • ')
          : 'Sem jogadores registrados';

        return `
          <div style="padding:14px; margin-bottom:12px; background:#0b0d0e; border:1px solid var(--border-color); border-radius:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <div>
                <span class="badge-live">${escaparHTML(formatarDataParaExibicao(h.dataJogo || '19/12/2026'))}</span>
                <h4 style="margin-top:2px;">${escaparHTML(h.titulo || 'Jogo')}</h4>
              </div>
              <span class="counter">${jogadores.length} inscritos</span>
            </div>
            <p style="font-size:0.84rem; color:#d1d5db; margin-top:6px;">
              <strong>Briefing:</strong> ${escaparHTML(h.brandingSelecionado || 'Padrão')} |
              <strong>Horários:</strong> ${escaparHTML(h.horaPortao || '')} / ${escaparHTML(h.horaGame || '')}
            </p>
            ${h.especificacao ? `<p style="font-size:0.82rem; color:#9ca3af; margin-top:4px;"><strong>Especificação:</strong> ${escaparHTML(h.especificacao)}</p>` : ''}
            <p style="font-size:0.8rem; color:#9ca3af; margin-top:8px;"><strong>Lista salva:</strong> ${nomesResumo}</p>
          </div>
        `;
      }).join('');
    });
  }
});
