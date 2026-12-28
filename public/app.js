{
const { $, esc, rs, img, zap, pl, semAcento, descreve, linha, pagina, toast } = U, R = REGRAS, L = LOJA;
const CLIENTE = { novo: "Recebido, estamos conferindo", producao: "Em produção", pronto: "Pronto", entregue: "Entregue", cancelado: "Cancelado" };
let est = {}, car = [], cat = "Todos", cur;
try { car = JSON.parse(localStorage.getItem("marie3d-carrinho")) || []; } catch {}

const minimo = p => p.ops ? Math.min(...p.ops.map(o => R.preco(est, p.id, o.id))) : R.preco(est, p.id);
const selo = p => { const s = R.situacao(est, p); return s.tipo === "pronta" ? `<span class="tag ok">Pronta entrega</span>` : `<span class="tag">Por encomenda</span>`; };
function preco(p) {
  const m = minimo(p); if (m == null) return "Sob consulta";
  const v = p.ops && new Set(p.ops.map(o => R.preco(est, p.id, o.id))).size > 1;
  return (v ? "<small>a partir de</small>" : "") + (p.de && p.de > m ? `<s>${rs(p.de)}</s> ` : "") + rs(m);
}
let pag = 1, colAtual = 0;
const colunas = () => { const c = getComputedStyle($("grade")).gridTemplateColumns; return /px/.test(c) ? c.split(" ").length : 4; };
function loja() {
  const cs = ["Todos", "Promoções", ...new Set(R.LISTA.filter(p => R.ativo(est, p.id)).flatMap(p => p.cats))];
  $("cats").innerHTML = cs.map(c => `<button class="chip" data-a="cat" data-c="${esc(c)}" aria-pressed="${c === cat}">${esc(c)}</button>`).join("");
  const q = semAcento($("busca").value.trim()), o = $("ordem").value;
  let l = R.LISTA.filter(p => R.ativo(est, p.id) && (cat === "Todos" || (cat === "Promoções" ? p.grupo || p.de : p.cats.includes(cat))) && (!q || semAcento(p.nome + p.desc + p.cats).includes(q)) && (!$("pronta").checked || R.situacao(est, p).tipo === "pronta"));
  const pz = p => minimo(p) ?? Infinity;
  if (o === "menor") l.sort((a, b) => pz(a) - pz(b)); if (o === "maior") l.sort((a, b) => (minimo(b) ?? -1) - (minimo(a) ?? -1)); if (o === "nome") l.sort((a, b) => a.nome.localeCompare(b.nome, "pt"));
  // até 8 linhas por página, com quantas colunas couberem na tela
  const cols = colunas(), pg = pagina(l, 8 * cols, pag, "loja"); pag = pg.atual; colAtual = cols;
  $("pgLoja").innerHTML = pg.botoes;
  $("grade").innerHTML = pg.itens.map(p => `<article class="cd"><button class="ft" data-a="abrir" data-id="${esc(p.id)}" aria-label="Ver ${esc(p.nome)}"><img src="${img(p)}" alt="" loading="lazy">${selo(p)}</button><h3>${esc(p.nome)}</h3><p class="de">${esc(p.desc)}</p>${p.grupo ? `<p class="pm">${R.textoPromo(p)}</p>` : ""}<div class="pr"><div class="val">${preco(p)}</div><button class="b p" data-a="${p.ops || p.campo ? "abrir" : "por"}" data-id="${esc(p.id)}" ${p.ops || p.campo ? 'aria-haspopup="dialog"' : ""} aria-label="Adicionar ${esc(p.nome)}">Adicionar</button></div></article>`).join("")
    || `<div class="vazio"><p>Nenhuma peça encontrada com esses filtros.</p><button class="b" data-a="limpar">Ver todas as peças</button></div>`;
  $("nCar").textContent = car.reduce((a, i) => a + i.qtd, 0);
}
function produto(novo) {
  const p = R.CAT[cur.id]; if (!R.ativo(est, cur.id)) return $("dlProd").close(); const o = p.ops?.find(x => x.id === cur.op), u = R.preco(est, p.id, cur.op), q = p.sob ? 0 : R.livre(est, p.id, R.chave(cur)) || 0;
  const s = q >= cur.qtd ? `<span class="tag ok">Pronta entrega: ${pl(q, "unidade", "unidades")}</span>` : q ? `<span class="tag al">${pl(q, "pronta", "prontas")}, o restante por encomenda</span>` : `<span class="tag">Feito por encomenda, prazo a combinar</span>`;
  const txt = $("campo")?.value ?? "", foco = document.activeElement?.dataset?.f;
  $("dlProd").innerHTML = `<button class="fx" data-a="fechar" aria-label="Fechar">×</button><form class="pd" id="fProd"><img src="${img(p)}" alt="${esc(p.nome)}"><div class="c"><h2>${esc(p.nome)}</h2><p>${esc(p.desc)}</p><div class="val">${rs(u)}${p.de > u ? ` <s>${rs(p.de)}</s>` : ""}</div>${p.grupo ? `<p class="pm">${R.textoPromo(p)}, desconto aplicado no carrinho</p>` : ""}
  ${p.ops ? `<fieldset><legend>${esc(p.rotuloOp || "Opção")}</legend>${p.ops.map(x => `<label class="o"><input type="radio" name="op" data-f="op${esc(x.id)}" value="${esc(x.id)}" ${x.id === cur.op ? "checked" : ""}><span>${esc(x.nome)}<b>${rs(R.preco(est, p.id, x.id))}</b></span></label>`).join("")}</fieldset>` : ""}
  ${o?.cores ? `<fieldset><legend>Cores</legend>${o.cores.map((c, i) => `<label class="o"><input type="radio" name="cor" data-f="cor${i}" value="${i}" ${i === cur.cor ? "checked" : ""}><span>${esc(c)}</span></label>`).join("")}</fieldset>` : ""}
  ${p.campo ? `<label class="f">${esc(p.campo.rotulo)}${p.campo.obrig ? "" : " (opcional)"}<input id="campo" maxlength="80" ${p.campo.obrig ? "required" : ""}></label>` : ""}
  <div>${s}</div><div class="ac"><div class="qt"><button type="button" data-a="q-" data-f="q-" aria-label="Diminuir">−</button><b class="num">${cur.qtd}</b><button type="button" data-a="q+" data-f="q+" aria-label="Aumentar">+</button></div><button class="b p">Adicionar${u == null ? "" : " " + rs(u * cur.qtd)}</button></div></div></form>`;
  if (p.campo) $("campo").value = novo ? "" : txt;
  if (novo) $("dlProd").showModal(); else if (foco) $("dlProd").querySelector(`[data-f="${foco}"]`)?.focus();
}
function abrir(id) { const o = R.CAT[id].ops?.[0]; cur = { id, qtd: 1 }; if (o) cur.op = o.id; if (o?.cores) cur.cor = 0; produto(true); }
function por(i) {
  const m = car.find(x => x.id === i.id && x.op === i.op && x.cor === i.cor && (x.texto || "") === (i.texto || ""));
  if (m) m.qtd = Math.min(99, m.qtd + i.qtd); else car.push(i);
  salvaCar(); toast(`${R.CAT[i.id].nome} no carrinho`);
}
function salvaCar() { try { localStorage.setItem("marie3d-carrinho", JSON.stringify(car)); } catch {} $("nCar").textContent = car.reduce((a, i) => a + i.qtd, 0); carrinho(); }
const totais = c => c.descontos.map(d => `<div class="tot pm"><span>Promoção ${esc(d.nome)}</span><span>−${rs(d.valor)}</span></div>`).join("") + `<div class="tot g num"><span>Total</span><span>${rs(c.total)}</span></div>` + (c.consulta ? `<p class="mut">${pl(c.consulta, "item tem", "itens têm")} preço sob consulta. Confirmamos o valor antes de produzir.</p>` : "");
function carrinho() {
  $("fPed").hidden = !car.length;
  if (!car.length) { $("carItens").innerHTML = `<p>Seu carrinho está vazio.</p><button class="b" data-a="fechar">Escolher peças</button>`; return; }
  const c = R.conta(est, car), f = R.conferir(est, car);
  $("carItens").innerHTML = car.map((i, x) => `<div class="li"><img src="${img(R.CAT[i.id])}" alt=""><div><b>${esc(R.CAT[i.id].nome)}</b><p>${esc(descreve(i))}</p><p>${f[x].falta ? (f[x].res ? pl(f[x].res, "pronta", "prontas") + ", " + f[x].falta + " por encomenda" : "Por encomenda") : "Pronta entrega"}</p></div><b class="num">${c.linhas[x].total == null ? "A consultar" : rs(c.linhas[x].total)}</b><div class="ac" style="grid-column:2/-1"><div class="qt"><button data-a="c-" data-x="${x}" aria-label="Diminuir ${esc(R.CAT[i.id].nome)}">−</button><b class="num">${i.qtd}</b><button data-a="c+" data-x="${x}" aria-label="Aumentar ${esc(R.CAT[i.id].nome)}">+</button></div><button class="lk" data-a="tira" data-x="${x}">Remover</button></div></div>`).join("") + totais(c);
}
const linhaTxt = i => `${i.qtd}x ${i.nome}${i.detalhe ? " (" + i.detalhe + ")" : ""}`;
async function enviar() {
  const c = R.conta(est, car), v = i => $(i).value.trim(), er = $("erPed"); er.textContent = "";
  if (v("cFone").replace(/\D/g, "").length < 10) { er.textContent = "Informe o WhatsApp com DDD."; $("cFone").focus(); return; }
  if (v("cEntrega") === "Entrega" && !v("cEnd")) { er.textContent = "Informe o endereço de entrega."; $("cEnd").focus(); return; }
  const ped = { cliente: { nome: v("cNome"), fone: v("cFone"), endereco: v("cEntrega") === "Entrega" ? v("cEnd") : "" }, entrega: v("cEntrega"), pagamento: v("cPag"), obs: v("cObs"), canal: "Loja online", totalVisto: c.total,
    itens: car.map(linha) };
  const b = $("btPed"); b.disabled = true; b.textContent = "Enviando";
  let cod = null;
  try {
    for (let k = 0; BD.modo === "carregando" && k < 40; k++) await new Promise(r => setTimeout(r, 200));
    cod = await BD.criar(ped);
  } catch (e) { console.error(e); er.textContent = "Não foi possível registrar o pedido agora. Confira a conexão e tente de novo, ou envie pelo WhatsApp " + L.whatsappTexto + "."; return; }
  finally { b.disabled = false; b.textContent = "Enviar pedido"; }
  const msg = `Olá, Mariê 3D Ateliê! ${cod ? `Fiz o pedido ${cod} na loja.` : "Quero fazer um pedido."}\n\n${ped.itens.map(linhaTxt).join("\n")}\n\nTotal: ${rs(c.total)}${c.consulta ? " + itens sob consulta" : ""}\nNome: ${ped.cliente.nome}\n${ped.entrega}${ped.cliente.endereco ? ": " + ped.cliente.endereco : ""}\nPagamento: ${ped.pagamento}${ped.obs ? "\nObs.: " + ped.obs : ""}`;
  $("dlConf").innerHTML = `<div style="display:grid;gap:14px"><button class="fx" data-a="fechar" aria-label="Fechar">×</button>${cod ? `<h2 style="font-size:26px;padding-right:44px">Pedido recebido</h2><p>Guarde o código para acompanhar:</p><p class="num" style="font-size:44px;font-weight:800;line-height:1;letter-spacing:.06em">${esc(cod)}</p><p>Vamos conferir o estoque de cada item e falar com você pelo WhatsApp.</p>` : `<h2 style="font-size:26px;padding-right:44px">Falta só enviar</h2><p>Toque no botão para mandar o pedido pronto pelo WhatsApp. Ele só chega até nós depois desse envio.</p>`}<a class="b p" target="_blank" rel="noopener" href="${esc(zap(L.whatsapp, msg))}">${cod ? "Avisar no WhatsApp" : "Enviar pelo WhatsApp"}</a></div>`;
  $("dlCar").close(); $("dlConf").showModal();
  if (cod) { car = []; salvaCar(); $("cObs").value = "";  }
}


/* ---------- eventos ---------- */
addEventListener("click", e => {
  if (e.target.tagName === "DIALOG") return e.target.close();
  const b = e.target.closest("[data-a]"); if (!b) return;
  const d = b.dataset;
  ({
    abrir: () => abrir(d.id), por: () => por({ id: d.id, qtd: 1 }), fechar: () => b.closest("dialog").close(),
    cat: () => { cat = d.c; pag = 1; loja(); }, limpar: () => { cat = "Todos"; pag = 1; $("busca").value = ""; $("pronta").checked = false; loja(); },
    pg: () => { pag = +d.n; loja(); $("catalogo").scrollIntoView(); },
    carrinho: () => { carrinho(); $("dlCar").showModal(); }, acompanhar: () => { $("rAc").innerHTML = ""; $("dlAc").showModal(); },
    "q-": () => { cur.qtd = Math.max(1, cur.qtd - 1); produto(); }, "q+": () => { cur.qtd = Math.min(99, cur.qtd + 1); produto(); },
    "c-": () => { const i = car[d.x]; if (i.qtd > 1) i.qtd--; else car.splice(d.x, 1); salvaCar(); }, "c+": () => { car[d.x].qtd = Math.min(99, car[d.x].qtd + 1); salvaCar(); }, tira: () => { car.splice(d.x, 1); salvaCar(); }
  })[d.a]?.();
});
addEventListener("change", e => {
  const t = e.target;
  if (t.id === "cEntrega") $("boxEnd").hidden = t.value !== "Entrega";
  if (t.id === "ordem" || t.id === "pronta") { pag = 1; loja(); }
  if (t.name === "op") { cur.op = t.value; const o = R.CAT[cur.id].ops.find(x => x.id === cur.op); if (o.cores) cur.cor = Math.min(cur.cor || 0, o.cores.length - 1); else delete cur.cor; produto(); }
  if (t.name === "cor") { cur.cor = +t.value; produto(); }
});
$("busca").addEventListener("input", () => { pag = 1; loja(); });
addEventListener("submit", async e => {
  e.preventDefault(); const id = e.target.id;
  if (id === "fProd") { const x = $("campo")?.value.trim(); if (x === "" && R.CAT[cur.id].campo.obrig) return $("campo").focus(); $("dlProd").close(); por({ ...cur, ...(x ? { texto: x } : {}) }); }
  if (id === "fPed") enviar();
  if (id === "fAc") {
    const r = $("rAc"); r.textContent = "Consultando";
    try {
      const p = await BD.acompanhar($("aCod").value, $("aFim").value);
      r.innerHTML = p ? `<p style="font-size:22px;font-weight:800">${CLIENTE[p.status]}</p><p class="mut">Pedido de ${new Date(p.criado).toLocaleDateString("pt-BR")}, ${p.pago ? "pagamento recebido" : "pagamento pendente"}</p><p>${p.itens.map(i => `${i.qtd}× ${esc(i.nome)}`).join("<br>")}</p>` : p === null ? "Não encontramos esse pedido. Confira o código e os números." : `Consulte seu pedido pelo WhatsApp ${L.whatsappTexto}.`;
    } catch { r.textContent = "Não foi possível consultar agora. Tente de novo em instantes."; }
  }
});
addEventListener("resize", () => { if (colunas() !== colAtual) loja(); });
$("zapOrc").href = zap(L.whatsapp, "Olá, Mariê 3D Ateliê! Vim pela loja e gostaria de um orçamento para uma peça personalizada.");
$("zap").href = zap(L.whatsapp, "Olá, Mariê 3D Ateliê! Vim pela loja."); $("zap").textContent = "WhatsApp " + L.whatsappTexto;
$("insta").href = "https://instagram.com/" + L.instagram; $("insta").textContent = "@" + L.instagram;


let ultimo, juntou;
function limpaCarrinho() { // tira do carrinho o que saiu da loja ou mudou de opção
  if (!BD.pronto) return;
  const serve = i => { const p = R.CAT[i.id], o = p?.ops?.find(x => x.id === i.op); return R.ativo(est, i.id) && !!p.ops === !!i.op && (!p.ops || o) && (o?.cores ? o.cores[i.cor] != null : i.cor == null); };
  const n = car.filter(serve); if (n.length !== car.length) { car = n; salvaCar(); toast("Um item do carrinho não está mais disponível"); }
}
BD.ouvir(d => {
  if (d.estoque !== ultimo) {
    ultimo = est = d.estoque; R.montar(est);
    limpaCarrinho(); loja(); if ($("dlCar").open) carrinho();
  } else if (BD.pronto && !juntou) limpaCarrinho();
  juntou = BD.pronto;
  const a = $("aviso"); a.hidden = !(BD.modo === "local" || BD.erro);
  a.textContent = BD.erro || "Modo demonstração: os pedidos ficam só neste navegador. Preencha o arquivo firebase-config.js.";
});
const semDados = e => { console.error(e); if (BD.modo === "carregando") BD.modo = "vitrine"; BD.erro = "Sem conexão com os dados. Recarregue a página."; $("aviso").hidden = false; $("aviso").textContent = BD.erro; };
BD.ligar().catch(semDados);

}
