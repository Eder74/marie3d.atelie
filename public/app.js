{
const { $, esc, rs, img, zap, pl, semAcento, descreve, linha, pagina, toast, cod } = U, R = REGRAS, L = LOJA;
const CLIENTE = { novo: "Recebido, estamos conferindo", producao: "Em produção", pronto: "Pronto", entregue: "Entregue", cancelado: "Cancelado" };
let est = {}, car = [], cat = "Todos", cur;
try { car = JSON.parse(localStorage.getItem("marie3d-carrinho")) || []; } catch {}

const minimo = p => p.ops ? Math.min(...p.ops.map(o => R.preco(est, p.id, o.id))) : R.preco(est, p.id);
const selo = p => { const s = R.situacao(est, p), m = minimo(p), pct = p.de && m && p.de > m ? Math.round((1 - m / p.de) * 100) : R.promoDe(p.id)?.min < 2 ? R.promoDe(p.id).pct : 0; return `<span class="tg">${pct ? `<span class="tag of">−${pct}%</span>` : ""}${s.tipo === "pronta" ? `<span class="tag ok">Pronta entrega</span>` : ""}</span>`; };
const promo = p => !!(R.promoDe(p.id) || p.de);
const card = p => { const abre = p.ops || p.campo || p.acab?.length > 1; return `<article class="cd"><button class="ft" data-a="abrir" data-id="${esc(p.id)}" aria-label="Ver ${esc(p.nome)}"><img src="${img(p)}" alt="" loading="lazy">${selo(p)}</button><h3>${esc(p.nome)}</h3><p class="de">${esc(p.desc)}</p>${R.situacao(est, p).tipo === "pronta" ? "" : `<p class="si">Por encomenda</p>`}${R.promoDe(p.id) ? `<p class="pm">${R.textoPromo(p.id)}</p>` : ""}<div class="pr"><div class="val">${preco(p)}</div><button class="b" data-a="${abre ? "abrir" : "por"}" data-id="${esc(p.id)}" ${abre ? 'aria-haspopup="dialog"' : ""} aria-label="Adicionar ${esc(p.nome)}">Adicionar</button></div></article>`; };
function preco(p) {
  const m = minimo(p); if (m == null) return "Sob consulta";
  const v = p.ops && new Set(p.ops.map(o => R.preco(est, p.id, o.id))).size > 1;
  return (v ? "<small>a partir de</small>" : "") + (p.de && p.de > m ? `<s>${rs(p.de)}</s> ` : "") + rs(m);
}
let pag = 1, colAtual = 0;
const colunas = () => { const c = getComputedStyle($("grade")).gridTemplateColumns; return /px/.test(c) ? c.split(" ").length : 4; };
function loja() {
  const at = R.LISTA.filter(p => R.ativo(est, p.id)), cs = ["Todos", ...(at.some(promo) ? ["Promoções"] : []), ...new Set(at.flatMap(p => p.cats))];
  if (!cs.includes(cat)) cat = "Todos";
  $("menu").innerHTML = cs.map(c => `<button data-a="cat" data-c="${esc(c)}" aria-pressed="${c === cat}">${c === "Todos" ? "Ver tudo" : esc(c)}</button>`).join("");
  const q = semAcento($("busca").value.trim()), o = $("ordem").value;
  let l = R.LISTA.filter(p => R.ativo(est, p.id) && (cat === "Todos" || (cat === "Promoções" ? promo(p) : p.cats.includes(cat))) && (!q || semAcento(p.nome + p.desc + p.cats).includes(q)) && (!$("pronta").checked || R.situacao(est, p).tipo === "pronta"));
  const pz = p => minimo(p) ?? Infinity;
  if (o === "menor") l.sort((a, b) => pz(a) - pz(b)); if (o === "maior") l.sort((a, b) => (minimo(b) ?? -1) - (minimo(a) ?? -1)); if (o === "nome") l.sort((a, b) => a.nome.localeCompare(b.nome, "pt"));
  // até 8 linhas por página, com quantas colunas couberem na tela
  const cols = colunas(), pg = pagina(l, 8 * cols, pag, "loja"); pag = pg.atual; colAtual = cols;
  $("pgLoja").innerHTML = pg.botoes;
  $("tCat").textContent = cat === "Todos" ? "Catálogo" : cat; $("nCat2").textContent = pl(l.length, "peça", "peças");
  $("grade").innerHTML = pg.itens.map(card).join("")
    || `<div class="vazio"><p>Nenhuma peça encontrada com esses filtros.</p><button class="b" data-a="limpar">Ver todas as peças</button></div>`;
  $("nCar").textContent = car.reduce((a, i) => a + i.qtd, 0);
}
// partes da página que dependem do cadastro: categorias, promoções e Instagram
function vitrine() {
  const at = R.LISTA.filter(p => R.ativo(est, p.id)), cs = [...new Set(at.flatMap(p => p.cats))], usados = new Set();
  $("crCat").innerHTML = cs.map(c => { const l = at.filter(p => p.cats.includes(c) && !p.semFoto), p = l.find(p => p.cats[0] === c && !usados.has(p.id)) || l.find(p => !usados.has(p.id)) || l[0]; if (p) usados.add(p.id); return `<button class="ca" data-a="cat" data-c="${esc(c)}"><i><img src="${img(p)}" alt=""></i>${esc(c)}</button>`; }).join("");
  const l = at.filter(promo).sort((a, b) => !!b.de - !!a.de).slice(0, 12); $("secPromo").hidden = l.length < 2; $("crPromo").innerHTML = l.map(card).join("");
  const v = Object.values(R.PROMOS).find(x => R.vigente(x) && x.itens?.some(id => R.ativo(est, id))); $("faixa").hidden = !v; if (v) $("faixa").textContent = `${v.nome}: ${R.regraTxt(v).replace(/^./, m => m.toLowerCase()).replace(/: /, ", ")}`;
  const ig = U.insta(est); $("instagram").hidden = !ig.length;
  if (ig.length) { // a faixa corre em laço: a lista aparece duas vezes, a segunda escondida dos leitores de tela
    const f = []; while (f.length < 6) f.push(...ig); const h = x => f.map(p => `<a href="${esc(p.link || "https://instagram.com/" + L.instagram)}" target="_blank" rel="noopener" ${x ? 'aria-hidden="true" tabindex="-1"' : ""}><img src="${p.img}" alt="${x ? "" : esc(p.alt)}" loading="lazy"></a>`).join("");
    $("mq").innerHTML = `<div class="fi" style="--t:${f.length * 7}s">${h(0)}${h(1)}</div>`;
  }
}
function produto(novo) {
  const p = R.CAT[cur.id]; if (!R.ativo(est, cur.id)) return $("dlProd").close(); const o = p.ops?.find(x => x.id === cur.op), u = R.unit(est, cur), q = R.disponivel(est, cur);
  const s = q >= cur.qtd ? `<span class="tag ok">Pronta entrega: ${pl(q, "unidade", "unidades")}</span>` : q ? `<span class="tag al">${pl(q, "pronta", "prontas")}, o restante por encomenda</span>` : `<span class="tag">Feito por encomenda, prazo a combinar</span>`;
  const txt = $("campo")?.value ?? "", foco = document.activeElement?.dataset?.f;
  $("dlProd").innerHTML = `<button class="fx" data-a="fechar" aria-label="Fechar">×</button><form class="pd" id="fProd"><img src="${img(p)}" alt="${esc(p.nome)}"><div class="c"><h2>${esc(p.nome)}</h2><p>${esc(p.desc)}</p><div class="val">${rs(u)}${p.de > u ? ` <s>${rs(p.de)}</s>` : ""}</div>${R.promoDe(p.id) ? `<p class="pm">${R.textoPromo(p.id)}, desconto aplicado no carrinho</p>` : ""}
  ${p.combo ? `<div><b>O combo vem com</b>${p.combo.map(c => `<p>${c.qtd}× ${esc(c.nome)}</p>`).join("")}</div>` : ""}
  ${p.ops ? `<fieldset><legend>${esc(p.rotuloOp || "Opção")}</legend>${p.ops.map(x => `<label class="o"><input type="radio" name="op" data-f="op${esc(x.id)}" value="${esc(x.id)}" ${x.id === cur.op ? "checked" : ""}><span>${esc(x.nome)}<b>${rs(R.preco(est, p.id, x.id))}</b></span></label>`).join("")}</fieldset>` : ""}
  ${o?.cores ? `<fieldset><legend>Cores</legend>${o.cores.map((c, i) => `<label class="o"><input type="radio" name="cor" data-f="cor${i}" value="${i}" ${i === cur.cor ? "checked" : ""}><span>${esc(c)}</span></label>`).join("")}</fieldset>` : ""}
  ${p.acab ? `<fieldset><legend>Acabamento</legend>${p.acab.map((x, i) => `<label class="o"><input type="radio" name="acab" data-f="ac${i}" value="${esc(x.nome)}" ${x.nome === cur.acab ? "checked" : ""}><span>${esc(x.nome)}${x.mais ? `<b>+ ${rs(x.mais)}</b>` : ""}</span></label>`).join("")}</fieldset>` : ""}
  ${p.campo ? `<label class="f">${esc(p.campo.rotulo)}${p.campo.obrig ? "" : " (opcional)"}<input id="campo" maxlength="80" ${p.campo.obrig ? "required" : ""}></label>` : ""}
  <div>${s}</div><div class="ac"><div class="qt"><button type="button" data-a="q-" data-f="q-" aria-label="Diminuir">−</button><b class="num">${cur.qtd}</b><button type="button" data-a="q+" data-f="q+" aria-label="Aumentar">+</button></div><button class="b p">Adicionar${u == null ? "" : " " + rs(u * cur.qtd)}</button></div></div></form>`;
  if (p.campo) $("campo").value = novo ? "" : txt;
  if (novo) $("dlProd").showModal(); else if (foco) $("dlProd").querySelector(`[data-f="${foco}"]`)?.focus();
}
function abrir(id) { const o = R.CAT[id].ops?.[0]; cur = { id, qtd: 1 }; if (o) cur.op = o.id; if (o?.cores) cur.cor = 0; if (R.CAT[id].acab) cur.acab = R.CAT[id].acab[0].nome; produto(true); }
function por(i) {
  if (!i.acab && R.CAT[i.id].acab) i.acab = R.CAT[i.id].acab[0].nome;
  const m = car.find(x => x.id === i.id && x.op === i.op && x.cor === i.cor && x.acab === i.acab && (x.texto || "") === (i.texto || ""));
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
  let novo = null;
  try {
    for (let k = 0; BD.modo === "carregando" && k < 40; k++) await new Promise(r => setTimeout(r, 200));
    novo = await BD.criar(ped);
  } catch (e) { console.error(e); er.textContent = "Não foi possível registrar o pedido agora. Confira a conexão e tente de novo, ou envie pelo WhatsApp " + L.whatsappTexto + "."; return; }
  finally { b.disabled = false; b.textContent = "Enviar pedido"; }
  const msg = `Olá, Mariê 3D Ateliê! ${novo ? `Fiz o pedido ${cod(novo)} na loja.` : "Quero fazer um pedido."}\n\n${ped.itens.map(linhaTxt).join("\n")}\n\nTotal: ${rs(c.total)}${c.consulta ? " + itens sob consulta" : ""}\nNome: ${ped.cliente.nome}\n${ped.entrega}${ped.cliente.endereco ? ": " + ped.cliente.endereco : ""}\nPagamento: ${ped.pagamento}${ped.obs ? "\nObs.: " + ped.obs : ""}`;
  $("dlConf").innerHTML = `<div style="display:grid;gap:14px"><button class="fx" data-a="fechar" aria-label="Fechar">×</button>${novo ? `<h2 style="font-size:26px;padding-right:44px">Pedido recebido</h2><p>Guarde o código para acompanhar:</p><p class="num" style="font-size:36px;font-weight:800;line-height:1.1">${esc(cod(novo))}</p><p>Vamos conferir o estoque de cada item e falar com você pelo WhatsApp.</p>` : `<h2 style="font-size:26px;padding-right:44px">Falta só enviar</h2><p>Toque no botão para mandar o pedido pronto pelo WhatsApp. Ele só chega até nós depois desse envio.</p>`}<a class="b p" target="_blank" rel="noopener" href="${esc(zap(L.whatsapp, msg))}">${novo ? "Avisar no WhatsApp" : "Enviar pelo WhatsApp"}</a></div>`;
  $("dlCar").close(); $("dlConf").showModal();
  if (novo) { car = []; salvaCar(); $("cObs").value = "";  }
}


/* ---------- eventos ---------- */
addEventListener("click", e => {
  if (e.target.tagName === "DIALOG") return e.target.close();
  const b = e.target.closest("[data-a]"); if (!b) return;
  const d = b.dataset;
  ({
    abrir: () => abrir(d.id), por: () => por({ id: d.id, qtd: 1 }), fechar: () => b.closest("dialog").close(),
    cat: () => { e.preventDefault(); cat = d.c; pag = 1; $("busca").value = ""; loja(); $("catalogo").scrollIntoView({ behavior: calmo.matches ? "auto" : "smooth" }); },
    sl: () => { para(); vai(slide + +d.n); }, ir: () => { para(); vai(+d.n); }, pausa: () => rodando ? para() : roda(), limpar: () => { cat = "Todos"; pag = 1; $("busca").value = ""; $("pronta").checked = false; loja(); },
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
  if (t.name === "acab") { cur.acab = t.value; produto(); }
  if (t.name === "cor") { cur.cor = +t.value; produto(); }
});
$("busca").addEventListener("input", () => { if ($("busca").value) cat = "Todos"; pag = 1; loja(); });
$("busca").addEventListener("keydown", e => { if (e.key === "Enter") { $("busca").blur(); $("catalogo").scrollIntoView(); } });
/* banner: troca sozinho até a pessoa mexer */
const calmo = matchMedia("(prefers-reduced-motion:reduce)"), tr = $("tr"), nSl = tr.children.length; let slide = 0, rodando = null;
const pontos = () => $("pt").innerHTML = Array.from({ length: nSl }, (_, i) => `<button data-a="ir" data-n="${i}" aria-label="Destaque ${i + 1}" ${i === slide ? 'aria-current="true"' : ""}></button>`).join("");
const vai = n => tr.scrollTo({ left: ((n + nSl) % nSl) * tr.clientWidth, behavior: calmo.matches ? "auto" : "smooth" });
const para = () => { clearInterval(rodando); rodando = null; $("pausa").textContent = "Continuar"; };
const roda = () => { rodando = setInterval(() => { if (!document.hidden && !tr.matches(":hover,:focus-within")) vai(slide + 1); }, 6000); $("pausa").textContent = "Pausar"; };
tr.addEventListener("scroll", () => { const n = Math.round(tr.scrollLeft / tr.clientWidth); if (n !== slide) { slide = n; pontos(); } });
tr.addEventListener("pointerdown", () => rodando && para());
pontos(); if (calmo.matches) $("pausa").hidden = true; else roda();
addEventListener("submit", async e => {
  e.preventDefault(); const id = e.target.id;
  if (id === "fProd") { const x = $("campo")?.value.trim(); if (x === "" && R.CAT[cur.id].campo.obrig) return $("campo").focus(); $("dlProd").close(); por({ ...cur, ...(x ? { texto: x } : {}) }); }
  if (id === "fPed") enviar();
  if (id === "fAc") {
    const r = $("rAc"); r.textContent = "Consultando";
    try {
      const p = await BD.acompanhar($("aCod").value.trim().replace(/^#?mari3d-?/i, ""), $("aFim").value);
      r.innerHTML = p ? `<p style="font-size:22px;font-weight:800">${CLIENTE[p.status]}</p><p class="mut">Pedido de ${new Date(p.criado).toLocaleDateString("pt-BR")}, ${p.pago ? "pagamento recebido" : p.recebido > 0 ? "pago em parte" : "pagamento pendente"}</p>${p.total == null ? "" : `<div class="fz num"><div><span>Total</span><b>${rs(p.total)}</b></div><div><span>Pago</span><b>${rs(p.recebido)}</b></div>${p.status === "cancelado" ? "" : `<div><span>Falta</span><b>${rs(Math.max(0, p.total - p.recebido))}</b></div>`}</div>`}<p>${p.itens.map(i => `${i.qtd}× ${esc(i.nome)}`).join("<br>")}</p>` : p === null ? "Não encontramos esse pedido. Confira o código e os números." : `Consulte seu pedido pelo WhatsApp ${L.whatsappTexto}.`;
    } catch { r.textContent = "Não foi possível consultar agora. Tente de novo em instantes."; }
  }
});
addEventListener("resize", () => { if (colunas() !== colAtual) loja(); });
$("zapOrc").href = zap(L.whatsapp, "Olá, Mariê 3D Ateliê! Vim pela loja e gostaria de um orçamento para uma peça personalizada.");
$("zap").href = zap(L.whatsapp, "Olá, Mariê 3D Ateliê! Vim pela loja."); $("zap").textContent = "WhatsApp " + L.whatsappTexto;
document.querySelectorAll(".insta").forEach(x => x.href = "https://instagram.com/" + L.instagram); document.querySelectorAll(".arr").forEach(x => x.textContent = "@" + L.instagram);
document.querySelector(".zapEmp").href = zap(L.whatsapp, "Olá, Mariê 3D Ateliê! Vim pela loja e quero um orçamento para a minha empresa.");


let ultimo, juntou;
function limpaCarrinho() { // tira do carrinho o que saiu da loja ou mudou de opção
  if (!BD.pronto) return;
  const serve = i => { const p = R.CAT[i.id], o = p?.ops?.find(x => x.id === i.op); return R.ativo(est, i.id) && (i.acab ? !!p.acab?.some(a => a.nome === i.acab) : !p.acab) && !!p.ops === !!i.op && (!p.ops || o) && (o?.cores ? o.cores[i.cor] != null : i.cor == null); };
  const n = car.filter(serve); if (n.length !== car.length) { car = n; salvaCar(); toast("Um item do carrinho não está mais disponível"); }
}
BD.ouvir(d => {
  if (d.estoque !== ultimo) {
    ultimo = est = d.estoque; R.montar(est);
    limpaCarrinho(); vitrine(); loja(); if ($("dlCar").open) carrinho();
  } else if (BD.pronto && !juntou) limpaCarrinho();
  juntou = BD.pronto;
  const a = $("aviso"); a.hidden = !(BD.modo === "local" || BD.erro);
  a.textContent = BD.erro || "Modo demonstração: os pedidos ficam só neste navegador. Preencha o arquivo firebase-config.js.";
});
const semDados = e => { console.error(e); if (BD.modo === "carregando") BD.modo = "vitrine"; BD.erro = "Sem conexão com os dados. Recarregue a página."; $("aviso").hidden = false; $("aviso").textContent = BD.erro; };
BD.ligar().catch(semDados);

}
