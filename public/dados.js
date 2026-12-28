// Camada de dados no Firebase (Firestore). Sem firebase-config.js preenchido, vira demonstração neste navegador.
{
const F = window.FIREBASE, V = "https://www.gstatic.com/firebasejs/10.14.1/", CHAVE = "marie3d-demo", ouvintes = [];
let dados = { estoque: {}, pedidos: [] }, fs, db;
const avisa = () => ouvintes.forEach(f => f(dados));
const ordena = l => l.sort((a, b) => b.criado.localeCompare(a.criado));
const codigo = () => { const a = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", r = crypto.getRandomValues(new Uint8Array(5)); return [...r].map(x => a[x % a.length]).join(""); };
const fim = s => String(s || "").replace(/\D/g, "").slice(-4);
const publico = p => ({ id: p.id, status: p.status, pago: !!p.pago, criado: p.criado, itens: p.itens.map(i => ({ nome: i.nome, qtd: i.qtd })),
  ...(p.valores ? { total: p.valores.total, recebido: p.pagamentos ? p.pagamentos.reduce((a, x) => a + x.valor, 0) : p.pago ? p.valores.total : 0 } : {}) });
const limpo = o => JSON.parse(JSON.stringify(o)); // o Firestore não aceita undefined
const falha = e => { console.error(e); BD.erro = "Sem conexão com os dados. Recarregue a página."; avisa(); };

const escuta = (col, quando) => fs.onSnapshot(col, s => { quando(s.docs); if (!s.metadata.fromCache) BD.pronto = true; avisa(); }, falha);
const poeEstoque = docs => dados = { ...dados, estoque: Object.fromEntries(docs.map(x => [x.id, x.data()])) };

const BD = window.BD = {
  ligar: () => BD._l ||= BD.iniciar(),
  modo: "carregando", equipe: false, erro: "", pronto: false,
  ouvir(f) { ouvintes.push(f); f(dados); },

  async iniciar() {
    if (F.projectId) {
      const [a, f] = await Promise.all([import(V + "firebase-app.js"), import(V + "firebase-firestore.js")]);
      const app = a.initializeApp(F); fs = f; db = f.getFirestore(app);
      BD.modo = "firebase"; escuta(fs.collection(db, "estoque"), poeEstoque);
    } else {
      BD.modo = "local"; BD.equipe = true; BD.pronto = true;
      const le = () => { try { dados = JSON.parse(localStorage.getItem(CHAVE)) || dados; } catch {} };
      le(); addEventListener("storage", e => { if (e.key === CHAVE) { le(); avisa(); } });
    }
    avisa();
  },

  async criar(ped) {
    if (BD.modo === "local") {
      const id = codigo();
      await BD.gravar([{ tipo: "pedido", id, doc: { ...ped, id, status: "novo", pago: false, criado: new Date().toISOString(), historico: [] } }]);
      return id;
    }
    if (BD.modo !== "firebase") throw new Error("sem banco");
    for (let k = 0; ; k++) {
      const id = codigo(), criado = new Date().toISOString(), d = limpo({ ...ped, id, status: "novo", pago: false, criado, historico: [], versao: 1 }), b = fs.writeBatch(db);
      b.set(fs.doc(db, "pedidos", id), { ...d, em: fs.serverTimestamp() });
      b.set(fs.doc(db, "acompanha", id + "-" + fim(ped.cliente.fone)), publico(d));
      try { await b.commit(); return id; } catch (e) { if (k || e.code !== "permission-denied") throw e; } // código repetido: tenta outro uma vez
    }
  },

  // só no modo demonstração
  async gravar(ops) {
    const n = structuredClone(dados);
    for (const o of ops) {
      if (o.tipo === "estoque") { if (o.doc) n.estoque[o.id] = o.doc; else delete n.estoque[o.id]; }
      else { n.pedidos = n.pedidos.filter(x => x.id !== o.id); if (o.doc) n.pedidos.push(o.doc); }
    }
    ordena(n.pedidos); dados = n;
    if (BD.modo === "local") try { localStorage.setItem(CHAVE, JSON.stringify(n)); } catch {}
    avisa();
  },

  async acompanhar(cod, final) {
    cod = cod.trim().toUpperCase().replace(/^#/, "");
    if (!/^[A-Z0-9]{5}$/.test(cod) || !/^\d{4}$/.test(final)) return null;
    if (BD.modo === "local") { const p = dados.pedidos.find(x => x.id === cod && fim(x.cliente.fone) === final); return p ? publico(p) : null; }
    if (BD.modo !== "firebase") throw new Error("sem banco");
    const s = await fs.getDoc(fs.doc(db, "acompanha", cod + "-" + final));
    return s.exists() ? s.data() : null;
  }
};
}
