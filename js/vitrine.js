document.addEventListener('DOMContentLoaded', () => {
  verificarConsentimentoLGPD();

  const VAGAS_PMC = 26;
  const VAGAS_EXERCITO = 25;
  const CHAVE_PIX = '67.244.853/0001-40';
  const WHATSAPP_ADM = '5551999999999'; // Substituir pelo número real do Leandro Fortuna

  // 1. Botão Copiar Pix
  document.getElementById('btnCopiarPix')?.addEventListener('click', async () => {
    await navigator.clipboard.writeText(CHAVE_PIX);
    const btn = document.getElementById('btnCopiarPix');
    btn.textContent = 'CNPJ Copiado!';
    setTimeout(() => (btn.textContent = 'Copiar CNPJ Pix'), 2500);
  });

  // 2. Link direto para enviar comprovante no PV
  const btnComprovante = document.getElementById('btnEnviarComprovante');
  if (btnComprovante) {
    const msg = encodeURIComponent('Fala Leandro! Segue meu comprovante do Pix para o jogo no Ruínas Bengasi.');
    btnComprovante.href = `https://wa.me/${WHATSAPP_ADM}?text=${msg}`;
  }

  // 3. Compartilhar no WhatsApp com preview da página
  document.getElementById('btnCompartilharWpp')?.addEventListener('click', () => {
    const urlSite = window.location.origin + window.location.pathname;
    const texto = encodeURIComponent(
      `*LISTA ABERTA — RUÍNAS BENGASI AIRSOFT*\n` +
      `PMC Mercenário x Exército Militar\n` +
      `Garanta sua vaga na lista em tempo real:\n${urlSite}`
    );
    window.open(`https://api.whatsapp.com/send?text=${texto}`, '_blank');
  });

  // 4. Escuta em Tempo Real da Lista de Inscritos (Firestore)
  db.collection('inscricoes_jogo')
    .orderBy('criadoEm', 'asc')
    .onSnapshot((snapshot) => {
      const pmc = [];
      const exercito = [];

      snapshot.forEach((doc) => {
        const item = { id: doc.id, ...doc.data() };
        if (item.faccao === 'PMC') pmc.push(item);
        else exercito.push(item);
      });

      renderizarSlots('listaPmc', pmc, VAGAS_PMC, 'countPmc');
      renderizarSlots('listaExercito', exercito, VAGAS_EXERCITO, 'countExercito');
    });

  function renderizarSlots(elementId, jogadores, totalVagas, counterId) {
    const ul = document.getElementById(elementId);
    const counter = document.getElementById(counterId);
    if (!ul) return;

    counter.textContent = `${jogadores.length}/${totalVagas}`;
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
  document.getElementById('formAlistamento')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nome = document.getElementById('nomeOperador').value.trim();
    const faccao = document.getElementById('faccaoOperador').value;
    if (!nome) return;

    await db.collection('inscricoes_jogo').add({
      nome,
      faccao,
      pago: false,
      criadoEm: firebase.firestore.FieldValue.serverTimestamp()
    });

    document.getElementById('nomeOperador').value = '';
  });

  // 6. Apoiadores e Lojistas (Aprovados em Tempo Real)
  db.collection('apoiadores')
    .where('aprovado', '==', true)
    .orderBy('criadoEm', 'desc')
    .onSnapshot((snap) => {
      const grid = document.getElementById('gridApoiadores');
      if (!grid) return;

      if (snap.empty) {
        grid.innerHTML = '<p style="color:#9ca3af">Nenhum apoiador confirmado para este jogo ainda.</p>';
        return;
      }

      grid.innerHTML = snap.docs.map((doc) => {
        const d = doc.data();
        const wppLimpo = String(d.whatsapp || '').replace(/\D/g, '');
        return `
          <article class="supporter-card">
            <img src="${d.imagemBase64}" alt="${escaparHTML(d.nomeLoja)}">
            <div class="supporter-body">
              <h4>${escaparHTML(d.nomeLoja)}</h4>
              <p>${escaparHTML(d.servico)}</p>
              <a href="https://wa.me/55${wppLimpo}" target="_blank" rel="noopener" class="btn-wpp" style="width:100%">Chamar no WhatsApp</a>
            </div>
          </article>`;
      }).join('');
    });

  // 7. Modais de Lojista Cadastrado vs Solicitação
  const modal = document.getElementById('modalApoiador');
  const campoCodigo = document.getElementById('campoCodigoLojista');
  const tipoInput = document.getElementById('tipoEnvioApoiador');

  document.getElementById('btnPostarLojista')?.addEventListener('click', () => {
    tipoInput.value = 'lojista';
    campoCodigo.classList.remove('hidden');
    document.getElementById('modalApoiadorTitulo').textContent = 'Postagem Rápida — Lojista Cadastrado';
    modal.classList.remove('hidden');
  });

  document.getElementById('btnSolicitarApoio')?.addEventListener('click', () => {
    tipoInput.value = 'solicitacao';
    campoCodigo.classList.add('hidden');
    document.getElementById('modalApoiadorTitulo').textContent = 'Solicitar Divulgação no Campo';
    modal.classList.remove('hidden');
  });

  document.getElementById('fecharModalApoiador')?.addEventListener('click', () => modal.classList.add('hidden'));

  document.getElementById('formApoiador')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const tipo = tipoInput.value;
    const codigo = document.getElementById('codigoLojista').value.trim();
    const nomeLoja = document.getElementById('nomeLoja').value.trim();
    const whatsapp = document.getElementById('whatsLoja').value.trim();
    const servico = document.getElementById('textoServico').value.trim();
    const arquivo = document.getElementById('fotoServico').files[0];

    let aprovadoAutomatico = false;

    if (tipo === 'lojista') {
      const lojistaSnap = await db.collection('lojistas_autorizados').where('codigo', '==', codigo).where('ativo', '==', true).get();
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

    e.target.reset();
    modal.classList.add('hidden');
    alert(aprovadoAutomatico ? 'Aviso publicado na vitrine!' : 'Solicitação enviada! Aguarde a liberação do ADM.');
  });
});
