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

  let jogadoresCacheAtual = [];
  let apoiadoresCacheAtual = [];
  let albunsAdminCache = [];
  let fotosEdicaoTemporarias = [];
  let configJogoAtual = {
    dataJogo: '2026-12-12',
    titulo: 'Sábado 12/12/26 (Manhã)',
    horaPortao: '07h30',
    horaBriefing: '08h15',
    horaGame: '08h30 às 12h00',
    limiteVagas: 25,
    limiteMaximoJogadores: 70,
    especificacao: '',
    brandingSelecionado: 'PMC Mercenário vs Exército Militar'
  };

  // Menu Hambúrguer do Comando ADM
  function fecharMenuHamburguer() {
    menuHamburguer?.classList.add('hidden');
    btnToggleMenu?.setAttribute('aria-expanded', 'false');
  }

  btnToggleMenu?.addEventListener('click', () => {
    if (!menuHamburguer) return;
    const vaiAbrir = menuHamburguer.classList.contains('hidden');
    menuHamburguer.classList.toggle('hidden', !vaiAbrir);
    btnToggleMenu.setAttribute('aria-expanded', String(vaiAbrir));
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
      } else if (btn.id === 'btnToggleFormBeneficio') {
        btn.textContent = vaiAbrir ? 'Fechar Cadastro de Benefício' : '+ Cadastrar Benefício';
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
      iniciarBeneficiosAdmin();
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

  // 1. Configuração do Jogo por Dia Específico, Limites de Jogadores, Especificação e Briefing/Branding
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

      if (inputData && d.dataJogo) inputData.value = d.dataJogo;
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
    });
  }

  function obterDadosFormularioJogo() {
    const limiteVagas = Math.max(1, Number(document.getElementById('limiteVagasInput')?.value) || 25);
    const limiteMaximoJogadores = Math.max(0, Number(document.getElementById('limiteMaximoJogadoresInput')?.value) || 0);

    return {
      dataJogo: (document.getElementById('dataEspecificaJogo')?.value || '').trim(),
      titulo: (document.getElementById('tituloListaJogo')?.value || '').trim(),
      horaPortao: (document.getElementById('horaPortaoInput')?.value || '07h30').trim(),
      horaBriefing: (document.getElementById('horaBriefingInput')?.value || '08h15').trim(),
      horaGame: (document.getElementById('horaGameInput')?.value || '08h30 às 12h00').trim(),
      limiteVagas,
      limiteMaximoJogadores,
      especificacao: (document.getElementById('especificacaoJogoInput')?.value || '').trim(),
      brandingSelecionado: document.getElementById('selectBrandingJogo')?.value || 'PMC Mercenário vs Exército Militar',
      atualizadoEm: firebase.firestore.FieldValue.serverTimestamp()
    };
  }

  const formConfigJogoDia = document.getElementById('formConfigJogoDia');
  if (formConfigJogoDia && !formConfigJogoDia.dataset.bound) {
    formConfigJogoDia.dataset.bound = 'true';
    formConfigJogoDia.addEventListener('submit', async (e) => {
      e.preventDefault();
      const dados = obterDadosFormularioJogo();
      if (!dados.titulo) return;

      await db.collection('config_jogo').doc('atual').set(dados, { merge: true });
      const tetoPorLado = dados.limiteMaximoJogadores > 0
        ? `${Math.floor(dados.limiteMaximoJogadores / 2)} por facção (${dados.limiteMaximoJogadores} total)`
        : 'expansão contínua';
      alert(`Configuração salva! Início: ${dados.limiteVagas} por facção | Teto: ${tetoPorLado}.`);
    });
  }

  const btnArquivarENovaLista = document.getElementById('btnArquivarENovaLista');
  if (btnArquivarENovaLista && !btnArquivarENovaLista.dataset.bound) {
    btnArquivarENovaLista.dataset.bound = 'true';
    btnArquivarENovaLista.addEventListener('click', async () => {
      const novaConfig = obterDadosFormularioJogo();
      if (!novaConfig.dataJogo || !novaConfig.titulo) {
        alert('Informe a Data do Jogo e o Título/Turno da nova lista.');
        return;
      }

      if (!confirm(`Arquivar a lista atual no histórico e iniciar a lista de "${novaConfig.titulo}" (${novaConfig.dataJogo})?`)) {
        return;
      }

      try {
        await db.collection('historico_jogos').add({
          dataJogo: configJogoAtual.dataJogo || '',
          titulo: configJogoAtual.titulo || 'Jogo Anterior',
          horaPortao: configJogoAtual.horaPortao || '07h30',
          horaBriefing: configJogoAtual.horaBriefing || '08h15',
          horaGame: configJogoAtual.horaGame || '08h30 às 12h00',
          limiteVagas: Number(configJogoAtual.limiteVagas) || 25,
          limiteMaximoJogadores: Number(configJogoAtual.limiteMaximoJogadores) || 0,
          especificacao: configJogoAtual.especificacao || '',
          brandingSelecionado: configJogoAtual.brandingSelecionado || '',
          totalInscritos: jogadoresCacheAtual.length,
          jogadores: jogadoresCacheAtual.map((j) => ({
            nome: j.nome,
            faccao: j.faccao,
            pago: Boolean(j.pago)
          })),
          arquivadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        const snap = await db.collection('inscricoes_jogo').get();
        const batch = db.batch();
        snap.docs.forEach((doc) => batch.delete(doc.ref));
        await batch.commit();

        await db.collection('config_jogo').doc('atual').set({
          ...novaConfig,
          listaAtivaData: novaConfig.dataJogo
        }, { merge: true });

        alert('Lista anterior salva no Histórico de Jogos e nova lista aberta!');
      } catch (err) {
        alert('Erro ao arquivar/criar nova lista: ' + err.message);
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
      alert('Briefing cadastrado!');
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
    alert(`Briefing "${nomeBranding}" selecionado para o jogo!`);
  };

  window.excluirBranding = async (id) => {
    if (!confirm('Excluir este briefing?')) return;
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
    if (!confirm('Remover este operador da lista?')) return;
    await db.collection('inscricoes_jogo').doc(id).delete();
  };

  // 3. Cadastro de Benefícios com Imagem ou Vídeo
  const tipoMidiaSelect = document.getElementById('tipoMidiaBeneficio');
  const blocoImgBen = document.getElementById('blocoUploadImagemBeneficio');
  const blocoUrlVidBen = document.getElementById('blocoUrlVideoBeneficio');
  const blocoArqVidBen = document.getElementById('blocoArquivoVideoBeneficio');

  function atualizarCamposMidiaBeneficio() {
    const tipo = tipoMidiaSelect?.value || 'IMAGEM';
    blocoImgBen?.classList.toggle('hidden', tipo !== 'IMAGEM');
    blocoUrlVidBen?.classList.toggle('hidden', tipo !== 'VIDEO_URL');
    blocoArqVidBen?.classList.toggle('hidden', tipo !== 'VIDEO_ARQUIVO');
  }

  tipoMidiaSelect?.addEventListener('change', atualizarCamposMidiaBeneficio);
  atualizarCamposMidiaBeneficio();

  const formBeneficio = document.getElementById('formBeneficio');
  if (formBeneficio && !formBeneficio.dataset.bound) {
    formBeneficio.dataset.bound = 'true';
    formBeneficio.addEventListener('submit', async (e) => {
      e.preventDefault();
      const titulo = (document.getElementById('tituloBeneficio')?.value || '').trim();
      const tipoMidia = tipoMidiaSelect?.value || 'IMAGEM';
      const descricao = (document.getElementById('descricaoBeneficio')?.value || '').trim();
      const btn = document.getElementById('btnSalvarBeneficio');
      if (!titulo || !descricao) return;

      if (btn) btn.disabled = true;
      try {
        let midiaUrl = '';
        let midiaBase64 = '';

        if (tipoMidia === 'IMAGEM') {
          const imgFile = document.getElementById('arquivoImagemBeneficio')?.files?.[0];
          if (!imgFile) {
            alert('Selecione uma imagem para o benefício.');
            return;
          }
          midiaBase64 = await compactarImagemBase64(imgFile, 800, 0.72);
        } else if (tipoMidia === 'VIDEO_URL') {
          midiaUrl = (document.getElementById('urlVideoBeneficio')?.value || '').trim();
          if (!midiaUrl) {
            alert('Informe o link ou caminho do vídeo.');
            return;
          }
        } else if (tipoMidia === 'VIDEO_ARQUIVO') {
          const vidFile = document.getElementById('arquivoVideoBeneficio')?.files?.[0];
          if (!vidFile) {
            alert('Selecione um arquivo de vídeo.');
            return;
          }
          if (vidFile.size > 700 * 1024) {
            alert('Para salvar direto no Firestore sem estourar o limite de 1 MB, use um vídeo curto de até 700 KB ou escolha "Link / Caminho de Vídeo MP4" (ex: videos/beneficio.mp4).');
            return;
          }
          midiaBase64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = () => reject(new Error('Falha ao ler o vídeo.'));
            reader.readAsDataURL(vidFile);
          });
        }

        await db.collection('beneficios_jogo').add({
          titulo,
          descricao,
          tipoMidia,
          midiaUrl,
          midiaBase64,
          criadoEm: firebase.firestore.FieldValue.serverTimestamp()
        });

        formBeneficio.reset();
        atualizarCamposMidiaBeneficio();
        ocultarFormularioAposSalvar('formBeneficio', 'btnToggleFormBeneficio', '+ Cadastrar Benefício');
        alert('Benefício publicado!');
      } catch (err) {
        alert('Erro ao salvar benefício: ' + err.message);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  function iniciarBeneficiosAdmin() {
    db.collection('beneficios_jogo').orderBy('criadoEm', 'desc').onSnapshot((snap) => {
      const grid = document.getElementById('listaBeneficiosAdmin');
      if (!grid) return;

      if (snap.empty) {
        grid.innerHTML = '<p style="color:#9ca3af;">Nenhum benefício cadastrado ainda.</p>';
        return;
      }

      grid.innerHTML = snap.docs.map((doc) => {
        const b = doc.data();
        const srcVideo = b.tipoMidia === 'VIDEO_URL' ? b.midiaUrl : b.midiaBase64;
        const midiaHtml = (b.tipoMidia === 'VIDEO_URL' || b.tipoMidia === 'VIDEO_ARQUIVO') && srcVideo
          ? `<div class="img-frame"><video src="${escaparHTML(srcVideo)}" controls muted playsinline style="width:100%; height:100%; object-fit:cover;"></video></div>`
          : renderizarImagemSegura(b.midiaBase64, b.titulo);

        return `
          <article class="supporter-card">
            ${midiaHtml}
            <div class="supporter-body">
              <span class="badge-live">${escaparHTML(b.tipoMidia || 'IMAGEM')}</span>
              <h4>${escaparHTML(b.titulo)}</h4>
              <p>${escaparHTML(b.descricao)}</p>
              <button type="button" class="btn-outline" style="border-color:#ef4444; color:#ef4444;" onclick="excluirBeneficio('${doc.id}')">Excluir</button>
            </div>
          </article>
        `;
      }).join('');
    });
  }

  window.excluirBeneficio = async (id) => {
    if (!confirm('Excluir este benefício?')) return;
    await db.collection('beneficios_jogo').doc(id).delete();
  };

  // 4. Gestão de Apoiadores e Lojistas (Nome e Código Automáticos + Envio WhatsApp)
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
    if (!limpo.startsWith('55')) limpo = '55' + limpo;

    const texto = encodeURIComponent(
      `Olá *${nomeLoja}*! Sua solicitação no *Ruínas Bengasi Airsoft* foi aprovada.\n` +
      `Seu código de acesso na Área do Lojista é: *${codigo}*`
    );
    return `https://wa.me/${limpo}?text=${texto}`;
  }

  const btnGerarNovoLojistaAuto = document.getElementById('btnGerarNovoLojistaAuto');
  if (btnGerarNovoLojistaAuto && !btnGerarNovoLojistaAuto.dataset.bound) {
    btnGerarNovoLojistaAuto.dataset.bound = 'true';
    btnGerarNovoLojistaAuto.addEventListener('click', async () => {
      const nomeAuto = gerarNomeAutomaticoLojista();
      const codigoAuto = gerarCodigoUnicoLojista();

      await db.collection('lojistas_autorizados').add({
        nome: nomeAuto,
        codigo: codigoAuto,
        ativo: true,
        exibirNaVitrine: false,
        criadoEm: firebase.firestore.FieldValue.serverTimestamp()
      });

      alert(`Lojista gerado automaticamente!\nNome: ${nomeAuto}\nCódigo: ${codigoAuto}`);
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

        return `
          <article class="supporter-card">
            ${renderizarImagemSegura(imagem, nomeExibido)}
            <div class="supporter-body">
              <span class="badge-live">${a.aprovado ? 'ACEITO NA VITRINE' : 'AGUARDANDO APROVAÇÃO'}</span>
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

    await db.collection('apoiadores').doc(id).set({
      nomeLoja: nomeFinal,
      codigoAcesso: codigoGerado,
      aprovado: true
    }, { merge: true });

    await db.collection('lojistas_autorizados').add({
      nome: nomeFinal,
      codigo: codigoGerado,
      whatsapp: item.whatsapp || '',
      descricao: item.servico || '',
      imagemBase64: item.imagemBase64 || '',
      apoiadorId: id,
      exibirNaVitrine: false,
      ativo: true,
      criadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });

    alert(`Lojista aceito!\nNome: ${nomeFinal}\nCódigo automático: ${codigoGerado}\nUse "WhatsApp" no card para mandar direto ao número cadastrado.`);
  };

  window.excluirApoiador = async (id) => {
    if (!confirm('Excluir esta postagem de apoiador/lojista?')) return;
    await db.collection('apoiadores').doc(id).delete();
  };

  // 5. Criar, Editar e Excluir Álbuns com Compactação Base64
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
      } catch (err) {
        alert('Erro ao publicar álbum: ' + err.message);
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
  };

  function fecharModalEdicaoAlbum() {
    document.getElementById('modalEditarAlbum')?.classList.add('hidden');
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
          alert('Limite máximo de 30 fotos por álbum. Remova algumas fotos antes de salvar.');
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
        alert('Álbum atualizado com sucesso!');
      } catch (err) {
        alert('Erro ao atualizar álbum: ' + err.message);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }

  window.excluirAlbum = async (id) => {
    if (!confirm('Tem certeza que deseja excluir este álbum permanentemente?')) return;
    await db.collection('albuns').doc(id).delete();
  };

  // 6. Histórico de Jogos / Listas Antigas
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
                <span class="badge-live">${escaparHTML(h.dataJogo || 'DATA N/I')}</span>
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
