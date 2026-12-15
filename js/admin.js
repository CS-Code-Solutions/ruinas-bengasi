document.addEventListener('DOMContentLoaded', () => {
  const topbarAdm = document.getElementById('topbarAdmAutenticado');
  const loginBox = document.getElementById('loginBox');
  const painelAdm = document.getElementById('painelAdm');
  const btnLogout = document.getElementById('btnLogoutAdm');
  const loginFeedback = document.getElementById('loginFeedbackErro');
  const btnEntrar = document.getElementById('btnEntrarAdm');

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
      topbarAdm?.classList.add('hidden');
      loginBox?.classList.remove('hidden');
      painelAdm?.classList.add('hidden');
      return;
    }

    try {
      const adminDoc = await db.collection('admins').doc(user.uid).get();
      const ehAdmin = adminDoc.exists && adminDoc.data()?.ativo === true;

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
      topbarAdm?.classList.remove('hidden');
      loginBox?.classList.add('hidden');
      painelAdm?.classList.remove('hidden');

      iniciarGestaoJogadores();
      iniciarGestaoApoiadores();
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
        console.error('Falha no login Firebase Auth:', err);
        mostrarErroLogin('E-mail ou senha inválidos (' + (err.code || err.message) + ').');
      } finally {
        if (btnEntrar) btnEntrar.disabled = false;
      }
    });
  }

  if (btnLogout && !btnLogout.dataset.bound) {
    btnLogout.dataset.bound = 'true';
    btnLogout.addEventListener('click', async () => {
      localStorage.removeItem('bengasi_perfil_ui');
      await auth.signOut();
    });
  }

  // 1. Gestão de Pagamentos
  function iniciarGestaoJogadores() {
    db.collection('inscricoes_jogo').orderBy('criadoEm', 'asc').onSnapshot((snap) => {
      const div = document.getElementById('listaGestaoJogadores');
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

  const btnLimparLista = document.getElementById('btnLimparLista');
  if (btnLimparLista && !btnLimparLista.dataset.bound) {
    btnLimparLista.dataset.bound = 'true';
    btnLimparLista.addEventListener('click', async () => {
      if (!confirm('Tem certeza que deseja zerar toda a lista para um novo jogo?')) return;
      const snap = await db.collection('inscricoes_jogo').get();
      const batch = db.batch();
      snap.docs.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();
    });
  }

  // 2. Gestão de Apoiadores e Códigos de Lojistas
  const formNovoCodigo = document.getElementById('formNovoCodigoLojista');
  if (formNovoCodigo && !formNovoCodigo.dataset.bound) {
    formNovoCodigo.dataset.bound = 'true';
    formNovoCodigo.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nome = (document.getElementById('nomeNovoLojista')?.value || '').trim();
      const codigo = (document.getElementById('codigoNovoLojista')?.value || '').trim();
      await db.collection('lojistas_autorizados').add({ nome, codigo, ativo: true });
      e.target.reset();
      alert('Código de lojista salvo!');
    });
  }

  function iniciarGestaoApoiadores() {
    db.collection('apoiadores').orderBy('criadoEm', 'desc').onSnapshot((snap) => {
      const div = document.getElementById('listaGestaoApoiadores');
      if (!div) return;

      div.innerHTML = snap.docs.map((doc) => {
        const a = doc.data();
        return `
          <article class="supporter-card">
            ${renderizarImagemSegura(a.imagemBase64, a.nomeLoja)}
            <div class="supporter-body">
              <span class="badge-live">${a.aprovado ? 'APROVADO' : 'AGUARDANDO APROVAÇÃO'}</span>
              <h4>${escaparHTML(a.nomeLoja)}</h4>
              <p>${escaparHTML(a.servico)}</p>
              <div style="display:flex; gap:8px; flex-wrap:wrap;">
                ${!a.aprovado ? `<button type="button" class="btn-primary" onclick="aprovarApoiador('${doc.id}')">Liberar</button>` : ''}
                <button type="button" class="btn-outline" style="border-color:#ef4444; color:#ef4444;" onclick="excluirApoiador('${doc.id}')">Excluir</button>
              </div>
            </div>
          </article>
        `;
      }).join('');
    });
  }

  window.aprovarApoiador = async (id) => {
    await db.collection('apoiadores').doc(id).update({ aprovado: true });
  };

  window.excluirApoiador = async (id) => {
    if (!confirm('Excluir esta postagem de apoiador?')) return;
    await db.collection('apoiadores').doc(id).delete();
  };

  // 3. Criar Álbum com Compactação Base64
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

      if (!arquivos.length) return;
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
      } catch (err) {
        alert('Erro ao publicar álbum: ' + err.message);
      } finally {
        if (btn) btn.disabled = false;
      }
    });
  }
});
