'use strict';
{
const $ = (s, r = document) => r.querySelector(s), main = $('#main'), dlg = $('#dlg');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const nf = n => n.toLocaleString('pt-BR');
const IC = {
  casa: 'M3 11 12 4l9 7M6 10v10h12V10', guia: 'M6 4v6a4 4 0 0 0 4 4h8M14 10l4 4-4 4M6 20v-6', hist: 'M12 7v5l3 2M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4', painel: 'M5 20V11M12 20V4M19 20v-6', manual: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11',
  admin: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', busca: 'M11 4a7 7 0 1 1 0 14 7 7 0 0 1 0-14M16 16l5 5', alerta: 'M12 4 2.5 20h19zM12 10v5M12 17.6v.2', raio: 'M13 3 5 14h6l-1 7 8-11h-6z', seta: 'M5 12h14M13 6l6 6-6 6', volta: 'M19 12H5M11 6l-6 6 6 6',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', ok: 'M4 12.5 9.5 18 20 6', x: 'M6 6l12 12M18 6 6 18', peca: 'M14 4a5 5 0 0 0-5 7L3 17l4 4 6-6a5 5 0 0 0 7-6l-3 3-3-1-1-3 3-3a5 5 0 0 0-2-1', mais: 'M12 5v14M5 12h14', baixar: 'M12 4v11M7 11l5 5 5-5M5 20h14', duvida: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 17.6v.2', motor: 'M4 10h3l2-3h7v3h3v7h-3l-2 2H9l-2-2H4zM10 4h5', trem: 'M6 4h12v11H6zM6 10h12M9 19l-2 2M15 19l2 2M8 15l-1 3h10l-1-3', pressao: 'M12 14l4-4M4 16a8 8 0 1 1 16 0M4 16h2M18 16h2', escudo: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z'
};
const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const RISCO = {
  eletrico: ['raio', 'Risco elétrico'], altatensao: ['raio', 'Circuito de alta tensão'], partida: ['motor', 'Envolve partida ou carga do motor'],
  movimento: ['trem', 'Locomotiva em carga ou em consistência'], pressao: ['pressao', 'Pressão ou fluido quente']
};
const FIM = {
  c: ['Causa indicada pela base', 'peca'], v: ['Mais de uma causa possível', 'duvida'], r: ['Falha eliminada na última ação', 'ok'],
  e: ['A investigação continua em outro documento', 'doc'], x: ['A carta termina aqui sem indicar uma causa', 'alerta'], i: ['Não foi possível determinar a causa', 'alerta']
};
const RES = { c: 'Causa indicada', v: 'Várias causas possíveis', r: 'Falha eliminada', e: 'Outro documento', x: 'Sem causa indicada', i: 'Não determinada' };
const ZONA = [
  ['cabine', 'Cabine e computador EM2000', ['Realimentações'], 230, 98], ['tcc', 'Inversores de tração (TCC)', ['TCC - Classe A', 'TCC - Classe B', 'TCC - Classe C', 'TCC - Classe D', 'TCC - Classe E'], 344, 112],
  ['gabinete', 'Gabinete elétrico, contatores e relé de terra', ['Contator', 'Relé de terra - Freio', 'Relé de terra - Potência'], 429, 112], ['db', 'Freio dinâmico', ['Freio dinâmico'], 480, 86],
  ['alternador', 'Alternador e carregamento', ['Falha ao carregar', 'Carregamento inadequado'], 519, 112], ['motor', 'Motor diesel', ['Motor'], 696, 90],
  ['auxiliar', 'Sistema auxiliar', ['Sistema auxiliar'], 872, 112], ['hep', 'HEP, energia para o trem', ['HEP'], 1035, 188], ['truque', 'Truques e motores de tração', ['Tração'], 960, 322]
];
let INDICE = {}; // índice do guia EMD de 2003: código -> [mensagem, cartas, 1 se a lista de 2009 usa o código para outra falha]
const conflito = m => !m.arq && INDICE[m.c]?.[2] ? `No guia da EMD de 2003, o código ${m.c} é “${INDICE[m.c][0]}”. Na lista de mensagens de 2009 ele é outra falha. Por isso o app não liga esta mensagem à carta daquele código.` : '';
const NAV = [['inicio', 'Início', 'casa'], ['guia', 'Guia', 'guia'], ['historico', 'Histórico', 'hist'], ['painel', 'Painel', 'painel'], ['manual', 'Manual', 'manual'], ['admin', 'Admin', 'admin']];

let BASE = [], MSGS = [], MANUAL = [], FL = {}, HIST = [], IMPS = [], db = null, dbState = 'esperando', downloads = null;
const vazio = () => ({ q: '', cls: '', tipo: '', arv: false, lim: 40, zona: '' });
let S = { view: 'inicio', f: vazio(), run: null, per: 0, man: 4, mq: '', hq: '', tab: 'fluxos', ed: null, imp: null, tec: '', aut: false };
const LS = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
const local = { historico: LS.get('dl-historico', {}), fluxos: LS.get('dl-fluxos', {}), importacoes: LS.get('dl-importacoes', {}) };
const remoto = { historico: {}, fluxos: {}, importacoes: {} };

/* ---------- armazenamento: banco compartilhado, com reserva neste aparelho ---------- */
let dbPronto = null; const WEB = !window.claude;
async function gravar(col, id, dado) {
  await Promise.race([dbPronto, new Promise(r => setTimeout(r, 8000))]);
  const doc = { json: JSON.stringify(dado), em: dado.em || new Date().toISOString() };
  if (db) try { await db.doc(col + '/' + id).set(doc); remoto[col][id] = dado; delete local[col][id]; LS.set('dl-' + col, local[col]); juntar(); return 'nuvem'; } catch (e) { console.warn('gravar', e); }
  local[col][id] = dado; const ok = LS.set('dl-' + col, local[col]); juntar(); return ok ? 'local' : 'erro';
}
async function apagar(col, id) {
  if (remoto[col][id]) { try { await db.doc(col + '/' + id).delete(); delete remoto[col][id]; } catch { return false; } }
  delete local[col][id]; LS.set('dl-' + col, local[col]); juntar(); return true;
}
const avisoGravado = r => toast(r === 'nuvem' ? 'Salvo.' : r === 'local' ? WEB ? 'Salvo neste aparelho.' : 'Salvo só neste aparelho. O banco compartilhado não aceitou a gravação.' : 'Não foi possível salvar. Copie suas anotações antes de sair.');
let IDX = [], PORCOD = {}, FCOD = {}, CLASSES = [];
function juntar() {
  const tudo = c => ({ ...remoto[c], ...local[c] });
  HIST = Object.values(tudo('historico')).sort((a, b) => b.em < a.em ? -1 : 1);
  FL = {}; BASE.forEach(f => FL[f.id] = f);
  Object.values(tudo('fluxos')).forEach(f => FL[f.id] = f);
  IMPS = Object.values(tudo('importacoes')).sort((a, b) => b.em < a.em ? -1 : 1);
  const extra = IMPS.flatMap(b => (b.linhas || []).map(l => ({ c: l[0], pt: l[1], en: l[2], hw: l[3], tp: l[4], sk: l[5], cl: l[6], pr: l[7], rf: l[8], es: l[9], ln: l[10], arq: b.arquivo })));
  IDX = MSGS.concat(extra); PORCOD = {}; FCOD = {};
  IDX.forEach((m, k) => { m.k = k; m.s ??= norm([m.c, m.pt, m.en, m.cl].join(' ')); (PORCOD[m.c] ??= []).push(m); });
  Object.values(FL).filter(f => f.st !== 'rascunho').forEach(f => f.codes.forEach(c => (FCOD[c] ??= []).push(f.id)));
  CLASSES = [...new Set(IDX.map(m => m.cl))].sort((a, b) => a.localeCompare(b));
}
const ativos = () => Object.values(FL).filter(f => f.st !== 'rascunho');
const fluxosDe = m => conflito(m) ? [] : (FCOD[m.c] || []);
let GEMEA = null;
const gemeas = m => { // mesmo texto em inglês, outro código, com carta própria
  GEMEA ??= IDX.filter(x => fluxosDe(x).length); const t = m.en.replace(/\W+/g, ' ').trim(); if (!t || fluxosDe(m).length) return [];
  return [...new Set(GEMEA.filter(x => x.c !== m.c && x.en.replace(/\W+/g, ' ').trim() === t).flatMap(fluxosDe))];
};

/* ---------- árvore ---------- */
const filhos = n => n.k === 'q' ? n.o.map(o => o.to) : n.k === 'a' ? [n.to] : [];
function finais(f, de, tipos = 'cvr') {
  const v = new Set(), p = [de], r = new Map();
  while (p.length) { const i = p.pop(), n = f.nodes[i]; if (!n || v.has(i)) continue; v.add(i); if (n.k === 'f' && n.c && tipos.includes(n.t)) r.set(n.c, i); if (n.k === 'a' && n.c && tipos.includes('v')) r.set(n.c, i); p.push(...filhos(n)); }
  return r;
}
const noh = () => { const r = S.run; return r && FL[r.fid]?.nodes[r.cur]; };
const fonte = (f, n) => n.src || (f.nova ? `${f.ref.split(',')[0]}, página ${n.pg}, do guia EMD N00015EP. Arquivo ${f.file}.` : f.file ? `${f.ref.split(',')[0]}, página ${n.pg} da carta. Tradução dos manuais EMD, página ${n.pdf} do PDF.` : f.fonte || 'Fonte não informada');
const original = n => n.en?.length && n.en[0] !== 'End' ? `<details class="orig"><summary>${ic('doc')}Ver o texto original em inglês</summary><div lang="en">${n.en.map(t => `<p>${esc(t)}</p>`).join('')}</div></details>` : '';
const pre = L => L.map(t => t.startsWith('• ') ? `<p class="b">${esc(t.slice(2))}</p>` : `<p>${esc(t)}</p>`).join('');

/* ---------- telas ---------- */
function nav() {
  $('#nav').innerHTML = `<div class="mark"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#fff"/><path d="M14 38V24a10 10 0 0 1 10-10h4M34 38V10" stroke="#2447e6" stroke-width="5" fill="none"/><circle cx="34" cy="13" r="6.5" fill="#ff6a45"/></svg></div>` +
    NAV.map(([v, t, i]) => `<button data-a="ir" data-v="${v}" ${S.view === v ? 'aria-current="page"' : ''}>${ic(i)}${t}</button>`).join('');
}
const linhaMsg = m => { const n = fluxosDe(m).length; return `<button class="msg" data-a="msg" data-k="${m.k}"><span class="c">${esc(m.c)}</span><span><span class="t">${esc(m.pt)}</span><br><span class="e">${esc(m.en)}</span></span>${n ? `<span class="chip o">${ic('guia')}Com árvore</span>` : `<span class="chip n">${esc(m.cl)}</span>`}</button>`; };
const cods = (f, n = 6) => f.codes.length > n + 1 ? f.codes.slice(0, n).join(', ') + ` e mais ${f.codes.length - n}` : f.codes.join(', ');
const cartao = f => `<button class="tree" data-a="abrir" data-id="${f.id}"><span><span class="cod">${f.codes.length ? 'Código ' + (f.codes.includes(S.f.q.trim()) ? esc(S.f.q.trim()) + (f.codes.length > 1 ? ` e mais ${f.codes.length - 1}` : '') : esc(cods(f))) : 'Sem código'}</span><h3>${esc(f.t)}</h3>${f.codes.includes(S.f.q.trim()) && INDICE[S.f.q.trim()] ? `<span class="e">${esc(INDICE[S.f.q.trim()][0])}</span>` : ''}</span><span class="row"><span class="chip">${esc(f.g)}</span><span class="mut sm">${Object.values(f.nodes).filter(n => n.k === 'q').length || 'Sem'} ${Object.values(f.nodes).filter(n => n.k === 'q').length === 1 ? 'pergunta' : 'perguntas'}</span></span></button>`;
function buscar() {
  const { q, cls, tipo, arv, zona } = S.f, ts = norm(q).split(/[\s,;]+/).filter(Boolean), z = ZONA.find(x => x[0] === zona);
  const fl = q ? ativos().map(f => { const s = norm([f.codes.join(' '), f.t, f.orig, f.g, f.sy, f.models.join(' '), f.models.join(' ').replace(/ /g, '')].join(' ')); const k = q.trim(); return [f, /^\d+$/.test(k) ? f.codes.includes(k) : ts.every(t => s.includes(t)), f.codes.includes(k)]; }).filter(x => x[1]).sort((a, b) => b[2] - a[2]).map(x => x[0]) : [];
  const ms = IDX.filter(m => ts.every(t => m.s.includes(t)) && (!cls || m.cl === cls) && (!tipo || m.tp === tipo) && (!z || z[2].includes(m.cl)) && (!arv || fluxosDe(m).length));
  const c = q.trim(); if (/^\d+$/.test(c)) ms.sort((a, b) => (b.c === c) - (a.c === c) || b.c.startsWith(c) - a.c.startsWith(c));
  return { fl, ms };
}
const filtrando = () => S.f.q || S.f.cls || S.f.tipo || S.f.arv || S.f.zona;
const caixa = (cls = '') => `<form class="find ${cls}" data-s="busca" role="search">${ic('busca')}<input id="q" type="search" autocomplete="off" aria-label="Pesquisar código, mensagem, equipamento ou sintoma" placeholder="Código, mensagem ou sintoma" value="${esc(S.f.q)}"><button class="btn p" type="submit"><span>Pesquisar</span>${ic('seta')}</button></form>`;
const porSistema = todas => {
  const G = {}; ativos().filter(f => todas || Object.keys(f.nodes).length > 1).forEach(f => (G[f.g || 'Outros'] ??= []).push(f));
  return Object.keys(G).sort((a, b) => a.localeCompare(b)).map(g => `<section class="grupo"><h3>${esc(g)} <span class="mut">${G[g].length}</span></h3><div class="trees">${G[g].map(cartao).join('')}</div></section>`).join('');
};
function inicio() {
  if (filtrando()) return resultados();
  const r = S.run, cont = r && r.path && !r.fim && FL[r.fid];
  main.innerHTML = `<section class="hero"><div class="in"><h1>O que a locomotiva está mostrando?</h1><p>Digite o código da tela da EM2000 ou descreva o sintoma. O app pergunta, você verifica e responde.</p>${caixa()}
  <div class="ex">${['997', 'não dá partida', 'sem carga', 'óleo', 'disjuntor'].map(t => `<button data-a="ex" data-q="${t}">${t}</button>`).join('')}</div></div><div class="scene" id="scene"></div></section>
  <section class="sys"><div class="in"><ul>${ZONA.map(z => `<li><button data-a="zona" data-z="${z[0]}"><b>${nf(contaZona(z))}</b>${z[1]}</button></li>`).join('')}</ul><small>Mensagens da EM2000 por sistema. O app agrupou as classes de falha da planilha; o desenho é ilustrativo e sem escala.</small></div></section>
  <div class="wrap">${cont ? `<div class="note"><span>${ic('guia')}</span><div class="row sp"><p><b>Diagnóstico em andamento:</b> ${esc(cont.t)}</p><button class="btn p" data-a="ir" data-v="guia">Continuar</button></div></div>` : ''}
  <div class="row sp"><h2>Diagnósticos guiados</h2><span class="mut">${ativos().length} árvores, com a fonte em cada passo</span></div>${porSistema()}</div>`;
  $('#scene').append($('#loco').content.cloneNode(true)); trem();
}
const contaZona = z => IDX.filter(m => z[2].includes(m.cl)).length;
function trem() {
  const roda = x => `<circle cx="${x}" cy="318" r="29" fill="#1b1f42"/><circle cx="${x}" cy="318" r="22" fill="#8f9ad6"/><circle cx="${x}" cy="318" r="8" fill="#1b1f42"/>`;
  $('#z-truque').innerHTML = [118, 806].map(x => [52, 158, 264].map(d => roda(x + d)).join('') + `<path d="M${x + 6} 292h304l-10 18h-46l-10 14h-28l-10-14h-88l-10 14h-28l-10-14h-46z" fill="url(#gD)"/><path d="M${x + 22} 297h272" stroke="#5a64a8" stroke-width="3"/>`).join('');
  $('#cyl').innerHTML = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `<rect x="${590 + i * 27.5}" y="182" width="21" height="22" rx="3" fill="#a6b0de"/><rect x="${590 + i * 27.5}" y="182" width="21" height="7" rx="3" fill="#ff6a45"/>`).join('');
  $('#tags').innerHTML = [['cabine', 'Cabine', 200, 98, 62], ['tcc', 'Inversores', 330, 116, 38], ['db', 'Freio dinâmico', 468, 90, 62], ['alternador', 'Alternador', 560, 114, 38], ['motor', 'Motor diesel', 696, 90, 62], ['auxiliar', 'Auxiliar', 872, 114, 62], ['hep', 'HEP', 1130, 196, 62]].map(([z, t, x, y, h]) => `<g class="tag"><path d="M${x} ${y}V${h}"/><text x="${x}" y="${h - 8}" text-anchor="middle">${t}</text></g>`).join('');
  document.querySelectorAll('.z').forEach(g => { const z = ZONA.find(a => a[0] === g.dataset.z); g.setAttribute('role', 'button'); g.setAttribute('tabindex', 0); g.setAttribute('aria-label', `${z[1]}, ${contaZona(z)} mensagens`); g.dataset.a = 'zona'; });
  const liga = (e, on) => { const z = e.target.closest?.('[data-z]')?.dataset.z; if (z) document.querySelectorAll(`[data-z="${z}"]`).forEach(x => x.classList.toggle('on', on)); };
  for (const p of [$('.hero'), $('.sys')]) { p.onpointerover = e => liga(e, true); p.onpointerout = e => liga(e, false); }
}
function resultados() {
  main.innerHTML = `<div class="wrap"><div class="row sp"><h1>Pesquisa</h1><button class="btn" data-a="limpar">${ic('x')}Limpar pesquisa</button></div>${caixa('in')}
  <div class="filters"><select id="f-zona" aria-label="Sistema"><option value="">Todos os sistemas</option>${ZONA.map(z => `<option value="${z[0]}" ${S.f.zona === z[0] ? 'selected' : ''}>${z[1]}</option>`).join('')}</select>
  <select id="f-cls" aria-label="Classe de falha"><option value="">Todas as classes de falha</option>${CLASSES.map(c => `<option ${S.f.cls === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
  <select id="f-tipo" aria-label="Quem vê a mensagem"><option value="">Tripulação e arquivo</option>${[...new Set(IDX.map(m => m.tp))].map(c => `<option value="${esc(c)}" ${S.f.tipo === c ? 'selected' : ''}>Tipo: ${esc(c)}</option>`).join('')}</select>
  <label class="row"><input type="checkbox" id="f-arv" ${S.f.arv ? 'checked' : ''}>Só com árvore de diagnóstico</label></div><div id="res" style="display:grid;gap:26px"></div></div>`; lista();
}
function lista() {
  const { fl, ms } = buscar(), el = $('#res'); if (!el) return;
  el.innerHTML = (fl.length ? `<section style="display:grid;gap:12px"><h2>Diagnóstico guiado</h2><div class="trees">${fl.map(cartao).join('')}</div></section>` : '') +
    (ms.length ? `<section style="display:grid;gap:12px"><div class="row sp"><h2>Mensagens da EM2000</h2><span class="mut">${nf(ms.length)} ${ms.length === 1 ? 'encontrada' : 'encontradas'}</span></div><div class="list">${ms.slice(0, S.f.lim).map(linhaMsg).join('')}</div>${ms.length > S.f.lim ? `<button class="btn" data-a="mais">Mostrar mais ${Math.min(40, ms.length - S.f.lim)}</button>` : ''}</section>` : '') +
    (!fl.length && !ms.length ? `<div class="empty"><h2>Nada na base com “${esc(S.f.q)}”</h2><p>Tente só o número do código ou uma palavra da mensagem, em português ou inglês. Se a falha não está na base, registre a ocorrência para que alguém possa documentá-la.</p><button class="btn p" data-a="semarvore" data-t="${esc(S.f.q)}">Registrar ocorrência</button></div>` : '');
}
function abrirMsg(k) {
  const m = IDX[k], fs = fluxosDe(m), g = gemeas(m), para = /STOP (THE )?TRAIN|WHEEL - STOP$/.test(m.en), terra = /^Relé de terra/.test(m.cl), outras = PORCOD[m.c].filter(x => x !== m);
  dlg.innerHTML = `<div class="dl"><div class="row sp"><span class="code">${esc(m.c)}</span><button class="btn" data-a="fechar" aria-label="Fechar">${ic('x')}</button></div>
  <div><h2>${esc(m.pt)}</h2><p class="mut" style="margin-top:8px" lang="en">${esc(m.en)}</p></div>
  ${para ? `<div class="note h">${ic('alerta')}<p><b>A própria mensagem manda parar o trem.</b> Siga o procedimento operacional da sua ferrovia antes de investigar.</p></div>` : ''}
  ${conflito(m) ? `<div class="note h">${ic('alerta')}<p>${esc(conflito(m))}</p></div>` : ''}
  ${fs.map(i => `<button class="btn p" data-a="abrir" data-id="${i}" data-c="${esc(m.c)}">${ic('guia')}Iniciar diagnóstico guiado</button>`).join('')}
  ${g.length ? `<div class="note">${ic('guia')}<div><p>Outro código com exatamente a mesma mensagem tem árvore. Confirme se ela vale para a sua locomotiva.</p>${g.map(i => `<p><button class="btn" data-a="abrir" data-id="${i}">${esc(FL[i].t)}</button></p>`).join('')}</div></div>` : ''}
  ${!fs.length ? `<div class="note h">${ic('duvida')}<div><p><b>Não é possível determinar a causa com a base atual.</b></p><p>A base traz só o texto desta mensagem, sem causas nem procedimento. Acione o responsável técnico e registre o que for encontrado.</p></div></div><button class="btn" data-a="semarvore" data-k="${k}">${ic('mais')}Registrar ocorrência</button>` : ''}
  ${terra ? `<button class="btn" data-a="secao" data-n="4">${ic('manual')}Ler a seção 15 do manual, circuito do relé de terra</button>` : ''}
  <dl>${[['Classe de falha', m.cl], ['Hardware', m.hw], ['Quem recebe', m.tp], ['Softkey', m.sk], ['Prioridade na fonte', m.pr], ['Especificação', m.es || 'Não informada'], ['Página na fonte', m.rf]].map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
  ${outras.length ? `<p class="sm">O código ${esc(m.c)} aparece ${outras.length + 1} vezes na planilha. Também como: ${outras.map(o => esc(o.pt)).join('; ')}.</p>` : ''}
  <p class="src">${ic('doc')}<span>${m.arq ? esc(m.arq) : 'Lista de Mensagens de Tripulação EM2000 (planilha)'}, linha ${esc(m.ln)}</span></p></div>`;
  dlg.showModal(); dlg.scrollTop = 0;
}

/* ---------- guia ---------- */
function guia() {
  const r = S.run;
  if (!r) return main.innerHTML = `<div class="wrap"><h1>Escolha um diagnóstico</h1><p>Cada árvore segue uma carta de fluxo da base. Se você tem um código, <button data-a="ir" data-v="inicio" style="color:var(--blue);text-decoration:underline;padding:0">pesquise por ele</button>.</p>${porSistema(1)}</div>`;
  const f = FL[r.fid];
  if (r.semarv) return registro(null, r);
  if (!r.path) return preparo(f, r);
  if (r.fim) return conclusao(f, r);
  passo(f, r);
}
const topo = (f, r, extra = '') => `<header class="gbar"><div class="in"><div class="row sp"><div class="row" style="flex:1">${f.codes.length ? `<span class="chip">Código ${esc(cods(f, 4))}</span>` : ''}<span class="chip">${esc(f.g)}</span>${f.rev ? '<span class="chip">Editada no app</span>' : ''}</div><button class="btn" data-a="sair">${ic('x')}Sair</button></div><h1>${esc(f.t)}</h1>${extra || '<div style="height:14px"></div>'}</div></header>`;
function trilha(f, r) {
  return `<div class="track"><ol>${r.path.map((p, i) => `<li><button data-a="voltarpara" data-i="${i}" title="Voltar a esta pergunta"><i>${i + 1}</i>${esc(p.a.length > 26 ? p.a.slice(0, 25) + '…' : p.a)}</button></li>`).join('')}<li class="now" id="agora"><span class="st" aria-current="step"><i>${r.path.length + 1}</i>${r.fim ? 'Conclusão' : 'Agora'}</span></li>${r.fim ? '' : '<li class="fut"><span class="st"><i></i></span></li>'}</ol></div>`;
}
function preparo(f, r) {
  main.innerHTML = topo(f, r) + `<div class="wrap"><div class="guide"><div class="step">
  ${cuidado(f)}${f.warn ? `<div class="note h">${ic('alerta')}<p>${esc(f.warn)}</p></div>` : ''}
  <h2 class="q">Você está autorizado a fazer estas verificações?</h2>
  <div class="note h">${ic('escudo')}<div><p><b>Este app orienta a investigação. Ele não substitui o procedimento da sua empresa.</b></p><p>Bloqueio de energia, imobilização da locomotiva, EPI e autorização de trabalho seguem as regras da sua ferrovia. Se alguma verificação não puder ser feita com segurança, pare.</p></div></div>
  <div class="form"><label class="f">Número da locomotiva<input id="r-loco" value="${esc(r.loco)}" autocomplete="off"></label><label class="f">Seu nome<input id="r-tec" value="${esc(S.tec)}" autocomplete="name"></label></div>
  <div class="ans"><button data-a="autorizado">Sim, com procedimento${ic('seta')}</button><button data-a="naoaut">Não${ic('x')}</button></div></div>
  <aside class="side">${f.models.length ? `<section><h3>Modelos citados nesta carta</h3><div class="row">${f.models.map(m => `<span class="chip">${esc(m)}</span>`).join('')}</div></section>` : ''}${causas(f, r)}${f.codes.length > 5 ? `<details class="orig"><summary>${ic('doc')}Ver os ${f.codes.length} códigos desta carta</summary><div><p>${esc(f.codes.join(', '))}</p></div></details>` : ''}<p class="src">${ic('doc')}<span>${f.file ? `${esc(f.ref)}. Original: ${esc(f.orig)}` : esc(f.fonte || '')}</span></p></aside></div></div>`;
}
function causas(f, r) {
  const t = finais(f, f.root), v = r.path && !r.fim ? finais(f, r.cur) : t;
  const e = [...finais(f, r.path && !r.fim ? r.cur : f.root, 'ei').keys()], fora = e.length ? `<section><h3>${t.size ? 'Ou o caso segue para' : 'Esta carta encaminha para'}</h3><ul>${e.map(c => `<li>${ic('doc')}<span>${esc(c)}</span></li>`).join('')}</ul></section>` : '';
  if (!t.size) return fora || '<section><h3>Causas</h3><p class="mut">Esta carta só informa. Ela não lista causas.</p></section>';
  return `<section><h3>${r.path ? 'Causas ainda possíveis' : 'Causas que esta carta considera'}</h3><div class="row sp"><b style="font:700 34px/1 var(--h)">${v.size}</b><span class="mut">de ${t.size}</span></div><div class="prog" aria-hidden="true">${[...t.keys()].map(c => `<i class="${v.has(c) ? 'a' : ''}"></i>`).join('')}</div><ul>${[...t.keys()].sort((a, b) => v.has(b) - v.has(a)).slice(0, r.path ? 40 : 40).map(c => `<li class="${v.has(c) ? '' : 'off'}">${ic(v.has(c) ? 'peca' : 'x')}<span>${esc(c)}</span></li>`).join('')}</ul></section>${fora}`;
}
const cuidado = f => f.cui ? `<div class="note h">${ic('alerta')}<p><b>Cuidado, segundo a base:</b> ${esc(f.cui)}</p></div>` : '';
const riscos = n => n.rk?.length ? `<div class="row">${n.rk.map(k => `<span class="chip h">${ic(RISCO[k][0])}${RISCO[k][1]}</span>`).join('')}</div>` : '';
function passo(f, r) {
  const n = f.nodes[r.cur];
  main.innerHTML = topo(f, r, trilha(f, r)) + `<div class="wrap"><div class="guide"><div class="step">
  ${cuidado(f)}${n.w ? `<div class="note h">${ic('alerta')}<p><b>Atenção ao original.</b> ${esc(n.w)}</p></div>` : ''}
  <h2 class="q">${n.k === 'q' ? esc(n.q) : 'Faça esta verificação'}</h2>${riscos(n)}${n.pre.length ? `<div class="pre">${n.k === 'q' ? '<h4>Antes de responder</h4>' : ''}${pre(n.pre)}</div>` : ''}
  <div class="ans fixo">${n.k === 'q' ? n.o.map((o, i) => `<button data-a="resp" data-i="${i}">${esc(o.l)}${ic('seta')}</button>`).join('') : `<button data-a="feito">Feito, continuar${ic('seta')}</button>`}</div>
  <div class="row sp">${r.path.length ? `<button class="btn" data-a="voltar">${ic('volta')}Pergunta anterior</button>` : `<button class="btn" data-a="preparo">${ic('volta')}Voltar ao início</button>`}<button class="btn" data-a="naosei">${ic('duvida')}Não consigo verificar</button></div>
  ${original(n)}<p class="src">${ic('doc')}<span>${esc(fonte(f, n))}</span></p></div><aside class="side">${causas(f, r)}</aside></div></div>`;
  $('#agora')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function conclusao(f, r) {
  const n = f.nodes[r.cur], t = r.fim, k = FIM[t], semDet = t === 'i' && n.k !== 'f', resta = semDet ? [...finais(f, r.cur).keys()] : [], ant = r.path.at(-1), nant = ant && f.nodes[ant.n];
  main.innerHTML = topo(f, r, trilha(f, r)) + `<div class="wrap"><div class="guide"><div class="step">
  <div class="end ${t}"><div class="row">${ic(k[1])}<b>${k[0]}</b></div>${!semDet && n.c ? `<div class="big">${esc(n.c)}</div>` : semDet ? `<div class="big">${r.naoaut ? 'Pare e acione quem pode fazer' : 'A verificação ficou em aberto'}</div>` : ''}
  <p>${t === 'c' ? 'Confirme antes de trocar qualquer peça. A base aponta este item para as respostas que você deu.' : t === 'v' ? 'A base não aponta uma só. Verifique cada item listado.' : t === 'r' ? 'Este é o item verificado ou trocado logo antes de a falha sumir.' : t === 'e' ? (n.lk ? 'A continuação está neste app.' : 'Este documento não está na base fornecida. Consulte o manual da sua oficina.') : semDet ? (r.naoaut ? 'Sem autorização e procedimento, o app não segue adiante. Passe o caso ao responsável técnico.' : 'Sem esta resposta, a base não permite escolher um caminho.') : t === 'x' ? 'A base não oferece outra verificação a partir daqui. Se a falha voltar, refaça o diagnóstico.' : 'A base manda relatar o caso à EMD.'}</p>
  <div class="row">${(n.lk || []).filter(i => t === 'e' && FL[i]).map(i => `<button class="btn" data-a="abrir" data-id="${i}">${esc(FL[i].t)}</button>`).join('')}${n.rs ? '<button class="btn" data-a="recomecar">Recomeçar a carta</button>' : ''}${f.id === 'fc3' && t === 'e' ? '<button class="btn" data-a="ir" data-v="inicio">Pesquisar o outro código</button>' : ''}</div></div>
  ${cuidado(f)}${n.w && !semDet ? `<div class="note h">${ic('alerta')}<p><b>Atenção ao original.</b> ${esc(n.w)}</p></div>` : ''}
  ${t === 'r' && nant?.pre.length ? `<div class="pre"><h4>Última ação feita</h4>${pre(nant.pre)}</div>` : ''}
  ${!semDet ? `${riscos(n)}<div class="pre"><h4>O que a base diz</h4>${pre(n.pre)}</div>` : ''}
  ${semDet ? `<div class="pre"><h4>Pergunta sem resposta</h4><p>${esc(n.q || n.pre[0])}</p>${resta.length ? `<h4>Causas ainda possíveis</h4>${resta.map(c => `<p class="b">${esc(c)}</p>`).join('')}` : ''}</div>` : ''}
  ${original(n)}<p class="src">${ic('doc')}<span>${esc(fonte(f, n))}</span></p>
  ${formReg(r, t)}
  <div class="row"><button class="btn" data-a="voltar">${ic('volta')}Voltar à pergunta anterior</button></div></div>
  <aside class="side"><section><h3>Caminho percorrido</h3><ul>${r.path.map(p => `<li>${ic('ok')}<span>${esc(p.q)} <b>${esc(p.a)}</b></span></li>`).join('') || '<li>Nenhuma pergunta respondida</li>'}</ul></section></aside></div></div>`;
  $('#agora')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
const CONF = [['sim', 'Sim, confirmada'], ['nao', 'Não resolveu'], ['aberto', 'Ainda não sei']];
function formReg(r, t) {
  if (r.salvo) return `<div class="note o">${ic('ok')}<div class="row sp"><p><b>Diagnóstico registrado no histórico.</b></p><div class="row"><button class="btn" data-a="ir" data-v="historico">Ver histórico</button><button class="btn p" data-a="novo">Novo diagnóstico</button></div></div></div>`;
  return `<form data-s="registrar" class="step"><h2>Registrar no histórico</h2>${'cvre'.includes(t) || r.semarv ? `<div><p style="font-weight:600;margin-bottom:6px">${r.semarv ? 'A falha foi resolvida?' : 'A falha foi eliminada?'}</p><div class="seg">${CONF.map(([k, l]) => `<button type="button" data-a="conf" data-c="${k}" aria-pressed="${r.conf === k}">${r.semarv && k === 'sim' ? 'Sim, resolvida' : l}</button>`).join('')}</div></div>` : ''}
  <div class="form"><label class="f">Número da locomotiva<input id="r-loco" value="${esc(r.loco)}" autocomplete="off"></label><label class="f">Responsável<input id="r-tec" value="${esc(S.tec)}" autocomplete="name"></label>
  <label class="f w">Causa encontrada em campo<input id="r-causa" value="${esc(r.causa)}" placeholder="Deixe em branco se não foi confirmada"></label><label class="f w">Observações<textarea id="r-nota">${esc(r.nota)}</textarea></label></div><div class="row"><button class="btn p" id="b-reg">${ic('ok')}Salvar registro</button></div></form>`;
}
function registro(_, r) {
  main.innerHTML = `<div class="wrap" style="max-width:860px"><div class="row sp"><h1>Registrar ocorrência</h1><button class="btn" data-a="sair">${ic('x')}Sair</button></div><div class="note h">${ic('duvida')}<div><p><b>${r.code ? 'Código ' + esc(r.code) + ': ' : ''}${esc(r.titulo)}</b></p><p>A base não tem causa nem procedimento para esta falha. O que você registrar aqui aparece no painel como prioridade para criar uma nova árvore.</p></div></div>${formReg(r, 'i')}</div>`;
}
function iniciar(id, c = S.f.q.trim()) { dlg.close(); const f = FL[id]; S.run = { fid: id, code: f.codes.includes(c) ? c : '', loco: S.run?.loco || '', nota: '', causa: '', conf: 'aberto', ini: Date.now() }; ir('guia'); if (Object.keys(f.nodes).length === 1) { S.run.path = []; S.run.cur = f.root; S.run.fim = f.nodes[f.root].t; pintar(); } }
function chegar(id) { const r = S.run, n = FL[r.fid].nodes[id]; r.cur = id; r.fim = n.k === 'f' ? n.t : null; r.salvo = false; r.dur ??= 0; if (r.fim) r.dur = Math.round((Date.now() - r.ini) / 1000); pintar(true); }
async function registrar() {
  const r = S.run, f = FL[r.fid], n = r.semarv ? null : f.nodes[r.cur], b = $('#b-reg'); lerCampos(); b.disabled = true; b.textContent = 'Salvando…';
  const reg = { id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), em: new Date().toISOString(), fid: r.fid || '', cod: r.semarv ? r.code : r.code || cods(f), titulo: r.semarv ? r.titulo : f.t, sis: r.semarv ? r.sis : f.g, loco: r.loco.trim(), tec: S.tec.trim(), res: r.fim || 'i', causa: r.semarv || (r.fim === 'i' && n.k !== 'f') ? '' : n.c || '', campo: r.causa.trim(), nota: r.nota.trim(), conf: 'cvre'.includes(r.fim || 'i') || r.semarv ? r.conf : 'aberto', dur: r.semarv ? 0 : r.dur, aut: !r.naoaut, fonte: r.semarv ? r.fonte : fonte(f, n), rev: f?.rev || 0, path: (r.path || []).map(p => ({ q: p.q, a: p.a, f: p.f })) };
  const s = await gravar('historico', reg.id, reg); avisoGravado(s); if (s === 'erro') return pintar(); r.salvo = true; LS.set('dl-run', null); if (r.semarv) { S.run = null; ir('historico'); } else pintar();
}

/* ---------- histórico ---------- */
const data = s => new Date(s).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const CF = { sim: ['o', 'Confirmado'], nao: ['h', 'Não resolveu'], aberto: ['n', 'Em aberto'] };
function historico() {
  const q = norm(S.hq), L = HIST.filter(h => !q || norm([h.cod, h.titulo, h.loco, h.tec, h.causa, h.campo, h.nota].join(' ')).includes(q));
  main.innerHTML = `<div class="wrap"><div class="row sp"><h1>Histórico de diagnósticos</h1>${HIST.length ? `<button class="btn" data-a="csvhist">${ic('baixar')}Exportar CSV</button>` : ''}</div>${avisoBanco()}
  ${HIST.length ? `<label class="f">Filtrar por locomotiva, código, causa ou responsável<input id="hq" type="search" value="${esc(S.hq)}"></label><table class="stack"><thead><tr><th>Data</th><th>Locomotiva</th><th>Falha</th><th>Resultado</th><th>Situação</th></tr></thead><tbody>${L.map(h => `<tr class="k" tabindex="0" data-a="reg" data-id="${esc(h.id)}"><td>${data(h.em)}</td><td><b>${esc(h.loco || 'Não informada')}</b></td><td>${h.cod ? `<b style="color:var(--blue)">${esc(h.cod)}</b> ` : ''}${esc(h.titulo)}</td><td>${esc(RES[h.res])}${h.causa ? `<br><span class="mut">${esc(h.causa)}</span>` : ''}</td><td><span class="chip ${CF[h.conf]?.[0]}">${CF[h.conf]?.[1] || ''}</span></td></tr>`).join('')}</tbody></table>${L.length ? '' : '<p class="mut">Nenhum registro com esse filtro.</p>'}` :
    `<div class="empty"><h2>Nenhum diagnóstico registrado ainda</h2><p>Ao terminar um diagnóstico guiado, salve o registro. Ele guarda cada pergunta, a resposta dada e a fonte.</p><button class="btn p" data-a="ir" data-v="inicio">Começar um diagnóstico</button></div>`}</div>`;
}
const avisoBanco = () => dbState === 'sem' || Object.keys(local.historico).length ? `<div class="note">${ic('alerta')}<p>${WEB ? 'Os registros ficam só neste navegador e somem se os dados dele forem apagados. Exporte o CSV para guardar uma cópia.' : dbState === 'sem' ? 'O banco compartilhado não está disponível nesta visualização. Os registros ficam só neste aparelho.' : 'Alguns registros estão só neste aparelho.'}</p></div>` : '';
function abrirReg(id) {
  const h = HIST.find(x => x.id === id); if (!h) return;
  dlg.innerHTML = `<div class="dl"><div class="row sp"><span class="chip">${esc(RES[h.res])}</span><button class="btn" data-a="fechar" aria-label="Fechar">${ic('x')}</button></div><h2>${esc(h.titulo)}</h2>
  <dl>${[['Data', data(h.em)], ['Locomotiva', h.loco || 'Não informada'], ['Responsável', h.tec || 'Não informado'], ['Código', h.cod || 'Sem código'], h.res === 'e' ? ['Encaminhado para', h.causa] : ['Causa pela base', h.causa || 'Não determinada'], ['Causa em campo', h.campo || 'Não registrada'], ['Observações', h.nota || 'Nenhuma'], ['Duração', h.dur ? Math.max(1, Math.round(h.dur / 60)) + ' min' : 'Não medida'], ['Autorização', h.aut ? 'Declarada no início' : 'Não declarada']].map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
  <div><p style="font-weight:600;margin-bottom:6px">A falha foi eliminada?</p><div class="seg">${CONF.map(([k, l]) => `<button data-a="confreg" data-id="${esc(id)}" data-c="${k}" aria-pressed="${h.conf === k}">${l}</button>`).join('')}</div></div>
  ${h.path.length ? `<h3>Caminho percorrido</h3><div class="side" style="position:static"><ul>${h.path.map(p => `<li>${ic('ok')}<span>${esc(p.q)} <b>${esc(p.a)}</b><br><span class="mut sm">${esc(p.f)}</span></span></li>`).join('')}</ul></div>` : ''}
  <p class="src">${ic('doc')}<span>${esc(h.fonte)}</span></p><button class="btn d" data-a="apagareg" data-id="${esc(id)}">Excluir registro</button></div>`;
  if (!dlg.open) dlg.showModal();
}

/* ---------- painel ---------- */
const barras = (L, a, max) => `<div class="bars">${L.map(([t, n, v]) => `<${a ? 'button' : 'div'} class="bar" ${a ? `data-a="${a}" data-v="${esc(v ?? t)}"` : ''} title="${esc(t)}: ${nf(n)}"><span>${esc(corta(t, 52))}</span><span class="g"><i style="width:${n / (max || Math.max(...L.map(x => x[1]), 1)) * 78}%"></i><b>${nf(n)}</b></span></${a ? 'button' : 'div'}>`).join('')}</div>`;
const contar = (L, f) => Object.entries(L.reduce((a, x) => { const k = f(x); if (k) a[k] = (a[k] || 0) + 1; return a; }, {})).sort((a, b) => b[1] - a[1]);
function painel() {
  const H = HIST.filter(h => !S.per || Date.now() - new Date(h.em) < S.per * 864e5), n = H.length, id = H.filter(h => h.causa && 'cvr'.includes(h.res)).length, cf = H.filter(h => h.conf === 'sim').length, du = H.filter(h => h.dur).map(h => h.dur).sort((a, b) => a - b);
  const cods = new Set(IDX.map(m => m.c)), com = new Set(IDX.filter(m => fluxosDe(m).length).map(m => m.c)), pct = x => n ? Math.round(x / n * 100) + '%' : '0%';
  const dias = S.per && S.per < 60 ? S.per : 30, D = Array.from({ length: dias }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - dias + 1 + i); return [d, HIST.filter(h => new Date(h.em).toDateString() === d.toDateString()).length]; }), mx = Math.max(...D.map(d => d[1]), 1);
  const semarv = contar(H.filter(h => !h.fid), h => (h.cod ? h.cod + ' ' : '') + h.titulo).slice(0, 8);
  main.innerHTML = `<div class="wrap"><div class="row sp"><h1>Painel</h1><div class="seg" style="grid-template-columns:repeat(4,auto)">${[[7, '7 dias'], [30, '30 dias'], [90, '90 dias'], [0, 'Tudo']].map(([v, t]) => `<button data-a="per" data-v="${v}" aria-pressed="${S.per === v}">${t}</button>`).join('')}</div></div>${avisoBanco()}
  ${n ? `<div class="kpi"><div><b>${nf(n)}</b><span>diagnósticos registrados</span></div><div><b>${pct(id)}</b><span>com causa indicada pela base</span></div><div><b>${pct(cf)}</b><span>com falha eliminada e confirmada</span></div><div><b>${du.length ? Math.max(1, Math.round(du[du.length >> 1] / 60)) + ' min' : 'Sem dado'}</b><span>duração mediana do guia</span></div></div>
  <div class="two"><section style="display:grid;gap:14px"><h2>Resultado dos diagnósticos</h2>${barras(contar(H, h => RES[h.res]))}</section><section style="display:grid;gap:14px"><h2>Registros por dia, últimos ${dias} dias</h2><div><div class="days" role="img" aria-label="Registros por dia">${D.map(([d, v]) => `<i style="height:${v / mx * 100}%" title="${d.toLocaleDateString('pt-BR')}: ${v}"></i>`).join('')}</div><div class="row sp mut sm"><span>${D[0][0].toLocaleDateString('pt-BR')}</span><span>pico de ${mx} por dia</span><span>hoje</span></div></div></section>
  <section style="display:grid;gap:14px"><h2>Falhas mais registradas</h2>${barras(contar(H, h => (h.cod ? h.cod + ' ' : '') + h.titulo).slice(0, 8))}</section><section style="display:grid;gap:14px"><h2>Falhas sem árvore, para documentar primeiro</h2>${semarv.length ? barras(semarv) : '<p class="mut">Nenhuma ocorrência sem árvore neste período.</p>'}</section></div>` :
    `<div class="empty"><h2>${HIST.length ? 'Nenhum registro neste período' : 'Os indicadores de uso aparecem com o primeiro registro'}</h2><p>Quantidade, taxa de causa identificada, duração e falhas mais frequentes são calculadas do histórico real.</p><button class="btn p" data-a="ir" data-v="inicio">Começar um diagnóstico</button></div>`}
  <section class="cover"><div style="display:grid;gap:12px"><h2>${nf(com.size)} de ${nf(cods.size)} códigos têm árvore de diagnóstico</h2><p>Os outros têm só o texto da mensagem. Para eles o app diz que não pode determinar a causa e guarda a ocorrência.</p></div><div class="dots" role="img" aria-label="Cada ponto vale 4 códigos">${Array.from({ length: Math.ceil(cods.size / 4) }, (_, i) => `<i class="${i < Math.round(com.size / 4) ? 'a' : ''}"></i>`).join('')}</div></section>
  <section style="display:grid;gap:14px"><div><h2>Mensagens por classe de falha</h2><p class="mut">${nf(IDX.length)} mensagens na base. Toque para listar.</p></div><div class="two">${(c => [c.slice(0, 9), c.slice(9)].map(p => barras(p, 'cls', c[0][1])).join(''))(contar(IDX, m => m.cl))}</div></section></div>`;
}

/* ---------- manual ---------- */
function manual() {
  const ts = norm(S.mq).trim(), hit = t => !ts || norm(t).includes(ts), s = MANUAL[S.man];
  main.innerHTML = `<div class="wrap"><h1>Manual do motor de tração</h1><p>Seções 8, 12, 14 e 15 da tradução. Texto integral, para consulta. Ensaios de alta tensão só com pessoal autorizado e procedimento da empresa.</p>
  <label class="f" style="max-width:520px">Procurar no manual<input id="mq" type="search" value="${esc(S.mq)}"></label><div id="mres"></div></div>`; manres();
}
function manres() {
  const ts = norm(S.mq).trim(), el = $('#mres'), s = MANUAL[S.man];
  const bl = b => { const t = esc(b[1]); return b[0] === 'h' ? `<h3>${t}</h3>` : b[0] === 'n' ? `<div class="note">${ic('alerta')}<p>${t}</p></div>` : `<p class="${b[0] === 'l' ? 'l' : ''}" style="margin-left:${b[3] * 18}px">${t}</p>`; };
  if (ts.length > 2) { const r = MANUAL.flatMap((x, i) => x.b.filter(b => norm(b[1]).includes(ts)).map(b => [x, i, b])); el.innerHTML = `<p class="mut">${r.length} trechos</p><div class="man">${r.slice(0, 60).map(([x, i, b]) => `<div style="border-bottom:1px solid var(--line);padding-bottom:12px"><button data-a="secao" data-n="${i}" style="color:var(--blue);padding:6px 0;font-weight:600">${esc(x.t)}, página ${b[2]}</button><p>${esc(b[1])}</p></div>`).join('')}</div>`; return; }
  el.innerHTML = `<div class="tabs" role="tablist">${MANUAL.map((x, i) => `<button role="tab" data-a="secao" data-n="${i}" aria-selected="${i === S.man}">${['8. Limpeza', '12. Inspeção', '14. Alta tensão', '14. Ensaios de motores', '15. Relé de terra'][i]}</button>`).join('')}</div><div class="man" style="margin-top:20px"><h2>${esc(s.t)}</h2>${S.man > 1 ? `<div class="note h">${ic('raio')}<p><b>Alta tensão.</b> Leitura de consulta. O app não oferece um guia passo a passo para estes ensaios.</p></div>` : ''}${S.man >= 3 ? `<div class="note h">${ic('alerta')}<p><b>Atenção ao original.</b> A seção 14 pede leitura mínima de 2 megaohms. A seção 15 diz que a leitura mínima “não deve exceder” 2 megaohms. Confira no documento original.</p></div>` : ''}${s.b.map(bl).join('')}<p class="src">${ic('doc')}<span>Tradução dos manuais EMD, a partir da página ${s.pdf} do PDF. O original tem trechos ilegíveis.</span></p></div>`;
}

/* ---------- administração ---------- */
function admin() {
  if (S.ed) return editor();
  main.innerHTML = `<div class="wrap"><h1>Administração</h1><div class="tabs" role="tablist">${[['fluxos', 'Árvores'], ['importar', 'Importar Excel ou CSV']].map(([k, t]) => `<button role="tab" data-a="tab" data-t="${k}" aria-selected="${S.tab === k}">${t}</button>`).join('')}</div>${S.tab === 'fluxos' ? admFluxos() : admImportar()}</div>`;
}
function admFluxos() {
  return `<div class="row"><button class="btn p" data-a="nova">${ic('mais')}Nova árvore</button><button class="btn" data-a="csvfl">${ic('baixar')}Exportar todas em CSV</button></div>
  <table class="stack"><thead><tr><th>Código</th><th>Árvore</th><th>Sistema</th><th>Passos</th><th>Situação</th></tr></thead><tbody>${Object.values(FL).map(f => { const e = validar(f); return `<tr class="k" tabindex="0" data-a="editar" data-id="${esc(f.id)}"><td><b style="color:var(--blue)">${esc(f.codes.join(', ') || 'Sem código')}</b></td><td>${esc(f.t)}</td><td>${esc(f.g)}</td><td>${Object.keys(f.nodes).length} ${Object.keys(f.nodes).length === 1 ? 'passo' : 'passos'}</td><td>${f.st === 'rascunho' ? '<span class="chip h">Rascunho</span>' : f.rev ? '<span class="chip o">Editada, versão ' + f.rev + '</span>' : '<span class="chip n">Original da base</span>'}${e.length ? ` <span class="chip h">${e.length} pendências</span>` : ''}</td></tr>`; }).join('')}</tbody></table>`;
}
function validar(f) {
  const e = [], N = f.nodes, v = new Set(), p = [f.root];
  while (p.length) { const i = p.pop(); if (!N[i] || v.has(i)) continue; v.add(i); p.push(...filhos(N[i])); }
  if (!f.t) e.push('Falta o título da árvore.');
  for (const [i, n] of Object.entries(N)) {
    const r = `Passo ${i}: `;
    if (n.k === 'q' && !n.q) e.push(r + 'falta a pergunta.'); if (n.k === 'q' && n.o.length < 2) e.push(r + 'precisa de pelo menos duas respostas.');
    if (n.k === 'q' && n.o.some(o => !o.l)) e.push(r + 'há resposta sem texto.'); if (filhos(n).some(t => !N[t])) e.push(r + 'há resposta sem destino.');
    if (n.k !== 'q' && !n.pre.join('').trim()) e.push(r + 'falta o texto.'); if (n.k === 'f' && 'cvr'.includes(n.t) && !n.c) e.push(r + 'falta o nome da causa.');
    if (!n.src && !f.file) e.push(r + 'falta a fonte.'); if (!v.has(i)) e.push(r + 'nenhuma resposta leva até ele.');
  }
  return e;
}
const corta = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t;
const duas = t => { const a = t.split(' '); let l = ''; while (a.length && (l + ' ' + a[0]).length <= 27) l += (l ? ' ' : '') + a.shift(); return l ? [l, corta(a.join(' '), 27)] : [corta(t, 27)]; };
function mapa(f, sel) { // árvore horizontal; ligações repetidas ficam tracejadas
  const P = {}, E = []; let y = 0, mxx = 0;
  const v = (i, d) => { P[i] = { x: d, y: 0 }; mxx = Math.max(mxx, d); const n = f.nodes[i], ys = []; (n.k === 'q' ? n.o : n.k === 'a' ? [{ l: '', to: n.to }] : []).forEach(o => { if (!f.nodes[o.to]) return; if (P[o.to]) E.push([i, o.to, o.l, 1]); else { E.push([i, o.to, o.l, 0]); v(o.to, d + 1); ys.push(P[o.to].y); } }); P[i].y = ys.length ? (ys[0] + ys.at(-1)) / 2 : y++; };
  if (f.nodes[f.root]) v(f.root, 0); Object.keys(f.nodes).forEach(i => P[i] || v(i, 0));
  const X = d => 16 + d * 262, Y = k => 16 + k * 66, W = 196;
  return `<svg width="${X(mxx) + W + 20}" height="${Y(y) + 10}" role="img" aria-label="Mapa da árvore">${E.map(([a, b, l, x]) => { const x1 = X(P[a].x) + W, y1 = Y(P[a].y) + 25, x2 = X(P[b].x), y2 = Y(P[b].y) + 25; return `<path class="${x ? 'x' : ''}" d="M${x1} ${y1}C${x1 + 34} ${y1} ${x2 - 34} ${y2} ${x2} ${y2}"/>${x ? '' : `<text class="lb" x="${x2 - 8}" y="${y2 - 6}" text-anchor="end">${esc(corta(l, 9))}</text>`}`; }).join('')}${Object.entries(P).map(([i, p]) => { const n = f.nodes[i], t = n.k === 'q' ? n.q : n.c || n.pre[0] || ''; return `<g class="n ${n.k} ${n.k === 'f' ? 't' + n.t : ''} ${i === sel ? 's' : ''}" data-a="no" data-id="${esc(i)}" tabindex="0" role="button" aria-label="${esc(t)}" transform="translate(${X(p.x)} ${Y(p.y)})"><title>${esc(t)}</title><rect width="${W}" height="50" rx="11"/>${duas(t).map((l, k) => `<text x="12" y="${21 + k * 18}">${esc(l)}</text>`).join('')}</g>`; }).join('')}</svg>`;
}
function editor() {
  const f = S.ed.f, i = S.ed.no, n = f.nodes[i], e = validar(f), ops = s => Object.entries(f.nodes).map(([k, m]) => `<option value="${esc(k)}" ${k === s ? 'selected' : ''}>${esc(k + ' · ' + corta(m.q || m.c || m.pre[0] || 'vazio', 34))}</option>`).join('') + `<option value="+q">Criar nova pergunta</option><option value="+f">Criar nova conclusão</option>`;
  main.innerHTML = `<div class="wrap" style="max-width:1500px"><div class="row sp"><h1>${esc(f.t || 'Nova árvore')}</h1><div class="row"><button class="btn" data-a="fechared">${ic('volta')}Voltar</button><button class="btn" data-a="salvared" data-st="rascunho">Salvar rascunho</button><button class="btn p" data-a="salvared" data-st="publicado">Publicar</button></div></div>
  ${BASE.some(b => b.id === f.id) ? `<div class="note">${ic('doc')}<div class="row sp"><p>Árvore da base original. Ao publicar, o app guarda sua versão e mantém a original para restaurar.</p>${f.rev ? `<button class="btn" data-a="restaurar">Restaurar original</button>` : ''}</div></div>` : f.rev ? `<div class="row"><button class="btn d" data-a="excluirfl">Excluir árvore</button></div>` : ''}
  <div class="form"><label class="f">Título<input id="e-t" data-e="t" value="${esc(f.t)}"></label><label class="f">Códigos, separados por vírgula<input id="e-codes" data-e="codes" value="${esc(f.codes.join(', '))}"></label><label class="f">Sistema<input id="e-g" data-e="g" value="${esc(f.g)}"></label><label class="f">Sintomas para a pesquisa<input id="e-sy" data-e="sy" value="${esc(f.sy)}"></label></div>
  ${e.length ? `<div class="note h">${ic('alerta')}<div><p><b>Corrija antes de publicar</b></p>${e.slice(0, 6).map(x => `<p>${esc(x)}</p>`).join('')}${e.length > 6 ? `<p>E mais ${e.length - 6}.</p>` : ''}</div></div>` : ''}
  <div class="ed"><div class="map" id="map">${mapa(f, i)}</div><div class="panel"><div class="row sp"><h3>Passo ${esc(i)}</h3>${i !== f.root ? `<button class="btn d" data-a="remno">Remover</button>` : '<span class="chip">Início</span>'}</div>
  <label class="f">Tipo<select id="n-k" data-n="k">${[['q', 'Pergunta'], ['a', 'Ação a executar'], ['f', 'Conclusão']].map(([k, t]) => `<option value="${k}" ${n.k === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
  <label class="f">${n.k === 'q' ? 'Instrução antes da pergunta (opcional)' : 'Texto da base'}<textarea id="n-pre" data-n="pre">${esc(n.pre.join('\n'))}</textarea></label>
  ${n.k === 'q' ? `<label class="f">Pergunta<textarea id="n-q" data-n="q" style="min-height:70px">${esc(n.q)}</textarea></label><b>Respostas e próximo passo</b>${n.o.map((o, j) => `<div class="opt"><input id="o-l${j}" data-ol="${j}" aria-label="Resposta ${j + 1}" value="${esc(o.l)}"><select id="o-t${j}" data-ot="${j}" aria-label="Destino da resposta ${j + 1}"><option value="">Escolha o destino</option>${ops(o.to)}</select><button class="btn" data-a="remop" data-j="${j}" aria-label="Remover resposta" style="padding:0">${ic('x')}</button></div>`).join('')}<button class="btn" data-a="addop">${ic('mais')}Adicionar resposta</button>` : ''}
  ${n.k === 'a' ? `<label class="f">Próximo passo<select id="n-to" data-n="to"><option value="">Escolha o destino</option>${ops(n.to)}</select></label>` : ''}
  ${n.k === 'f' ? `<label class="f">Resultado<select id="n-t" data-n="t">${Object.entries(RES).map(([k, t]) => `<option value="${k}" ${n.t === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label class="f">Nome curto da causa ou do documento<input id="n-c" data-n="c" value="${esc(n.c)}"></label>` : ''}
  <label class="f">Fonte: documento e página<input id="n-src" data-n="src" value="${esc(n.src || '')}" placeholder="${esc(f.file ? fonte(f, n) : 'Obrigatória para publicar')}"></label></div></div></div>`;
}
const novoNo = k => { const f = S.ed.f; let i = 1; while (f.nodes['n' + i]) i++; f.nodes['n' + i] = k === 'q' ? { k, pre: [], q: '', o: [{ l: 'Sim', to: '' }, { l: 'Não', to: '' }] } : { k, pre: [], t: 'c', c: '' }; return 'n' + i; };

const COLM = [['Código', /^(codigo|code|cod)/], ['Mensagem (português)', /pt|traduz|^mensagem$|descri/], ['Mensagem original', /\ben\b|original|ingl|english/], ['Hardware', /hardware|equip/], ['Tipo de mensagem', /tipo/], ['Softkey', /softkey/], ['Classe de falha', /classe|sistema/], ['Prioridade', /prior/], ['Ref. página', /pagina/], ['Ref. especificação', /espec/]];
const COLF = [['fluxo', /^fluxo/], ['titulo', /^titulo/], ['codigos', /^codigo/], ['sistema', /^sistema/], ['passo', /^passo$/], ['tipo', /^tipo/], ['texto', /^texto/], ['pergunta', /^pergunta/], ['resposta', /^resposta/], ['destino', /^destino/], ['resultado', /^resultado/], ['causa', /^causa/], ['fonte', /^fonte/]];
function admImportar() {
  const I = S.imp;
  if (!I) return `<label class="drop" id="drop"><input type="file" id="arq" accept=".xlsx,.csv,.tsv,.txt">${ic('baixar')}<h2>Solte o arquivo aqui ou toque para escolher</h2><p>Lista de mensagens de falha ou árvore de diagnóstico, em .xlsx ou .csv</p></label>
  <div class="two"><section style="display:grid;gap:10px;align-content:start"><h2>Dois tipos de arquivo</h2><p><b>Mensagens:</b> uma linha por código, como a sua planilha da EM2000. O app reconhece as colunas e você confirma.</p><p><b>Árvores:</b> uma linha por resposta, com passo, pergunta, resposta, destino e fonte. Linhas sem fonte são recusadas.</p><div class="row"><button class="btn" data-a="modelo">${ic('baixar')}Baixar modelo de árvore</button></div></section>
  <section style="display:grid;gap:10px;align-content:start"><h2>Importações feitas</h2>${IMPS.length ? IMPS.map(b => `<div class="row sp" style="border-bottom:1px solid var(--line);padding-bottom:8px"><span><b>${esc(b.arquivo)}</b><br><span class="mut sm">${b.linhas.length} mensagens, ${data(b.em)}</span></span><button class="btn d" data-a="remimp" data-id="${esc(b.id)}">Remover</button></div>`).join('') : '<p class="mut">Nenhuma até agora. A base original já está carregada.</p>'}</section></div>`;
  const C = I.modo === 'm' ? COLM : COLF, H = I.linhas[0], v = prepararImp();
  return `<div class="row sp"><h2>${esc(I.arquivo)}</h2><button class="btn" data-a="cancimp">${ic('x')}Cancelar</button></div>
  <div class="seg" style="max-width:560px"><button data-a="modoimp" data-m="m" aria-pressed="${I.modo === 'm'}">Lista de mensagens</button><button data-a="modoimp" data-m="f" aria-pressed="${I.modo === 'f'}">Árvore de diagnóstico</button></div>
  <h3>Confirme as colunas</h3><div class="filters">${C.map(([t], j) => `<label class="f">${t}<select id="m-${I.modo}${j}" data-map="${j}"><option value="-1">Não usar</option>${H.map((h, k) => `<option value="${k}" ${I.map[j] === k ? 'selected' : ''}>${esc(h || 'Coluna ' + (k + 1))}</option>`).join('')}</select></label>`).join('')}</div>
  <div class="note ${v.ok ? 'o' : 'h'}">${ic(v.ok ? 'ok' : 'alerta')}<div>${v.msg.map(m => `<p>${esc(m)}</p>`).join('')}</div></div>
  <div class="scroll"><table><thead><tr>${H.slice(0, 13).map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${I.linhas.slice(1, 6).map(l => `<tr>${H.slice(0, 13).map((_, k) => `<td>${esc(corta(String(l[k] ?? ''), 80))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <div class="row"><button class="btn p" id="b-imp" data-a="confimp" ${v.ok ? '' : 'disabled'}>${ic('ok')}${I.modo === 'm' ? `Importar ${nf(v.n)} mensagens` : `Importar ${v.n} ${v.n === 1 ? 'árvore' : 'árvores'} como rascunho`}</button></div>`;
}
function prepararImp() {
  const I = S.imp, g = (l, j) => String(I.map[j] >= 0 ? l[I.map[j]] ?? '' : '').trim(), L = I.linhas.slice(1).map((l, k) => [l, k + 2]).filter(([l]) => l.some(x => String(x ?? '').trim()));
  if (I.modo === 'm') {
    if (I.map[0] < 0 || (I.map[1] < 0 && I.map[2] < 0)) return { ok: false, n: 0, msg: ['Escolha a coluna do código e pelo menos uma coluna de mensagem.'] };
    const tem = new Set(IDX.map(m => m.c + '|' + m.en)); let dup = 0, inv = 0; const R = [];
    for (const [l, k] of L) { const x = COLM.map((_, j) => g(l, j)); if (!x[0] || !(x[1] || x[2])) { inv++; continue; } x[1] ||= x[2]; x[6] ||= 'Sem classe de falha'; if (tem.has(x[0] + '|' + x[2])) { dup++; continue; } R.push([...x, k]); }
    return { ok: R.length > 0, n: R.length, R, msg: [`${nf(R.length)} novas de ${nf(L.length)} linhas.`, ...(dup ? [`${nf(dup)} já estão na base e não serão repetidas.`] : []), ...(inv ? [`${nf(inv)} sem código ou sem mensagem foram ignoradas.`] : [])] };
  }
  const falta = [0, 1, 4, 5, 12].filter(j => I.map[j] < 0).map(j => COLF[j][0]); if (falta.length) return { ok: false, n: 0, msg: ['Faltam as colunas: ' + falta.join(', ') + '.'] };
  const F = {}; let sf = 0;
  for (const [l] of L) {
    const [fl, ti, co, si, pa, tp, tx, pg, re, de, rs, ca, fo] = COLF.map((_, j) => g(l, j)); if (!fl || !pa) continue; if (!fo) { sf++; continue; }
    const id = 'imp-' + norm(fl).replace(/[^a-z0-9]+/g, '-'), f = F[id] ??= { id, t: ti, codes: [], g: '', sy: '', models: [], root: pa, nodes: {}, fonte: I.arquivo };
    f.t ||= ti; if (co) f.codes = co.split(',').map(x => x.trim()).filter(Boolean); f.g ||= si;
    const k = /^p/i.test(tp) ? 'q' : /^a/i.test(tp) ? 'a' : 'f', n = f.nodes[pa] ??= k === 'q' ? { k, pre: [], q: '', o: [] } : k === 'a' ? { k, pre: [], to: '' } : { k, pre: [], t: (Object.entries(RES).find(([, t]) => norm(t) === norm(rs)) || ['i'])[0], c: ca };
    if (tx && !n.pre.length) n.pre = tx.split('\n'); if (pg && k === 'q') n.q = pg; n.src = fo; if (k === 'q' && re) n.o.push({ l: re, to: de }); if (k === 'a' && de) n.to = de;
  }
  const A = Object.values(F), pend = A.reduce((s, f) => s + validar(f).length, 0);
  return { ok: A.length > 0, n: A.length, R: A, msg: [`${A.length} árvores e ${A.reduce((s, f) => s + Object.keys(f.nodes).length, 0)} passos lidos.`, ...(sf ? [`${sf} linhas sem fonte foram recusadas.`] : []), pend ? `${pend} pendências para corrigir no editor antes de publicar.` : 'Nenhuma pendência. Revise no editor e publique.'] };
}
const mapear = () => { const I = S.imp, H = I.linhas[0].map(norm); const us = new Set(); I.map = (I.modo === 'm' ? COLM : COLF).map(([, rx]) => { const k = H.findIndex((h, i) => !us.has(i) && rx.test(h)); if (k >= 0) us.add(k); return k; }); };
async function receber(file) {
  if (!file) return; if (file.size > 25e6) return toast('Arquivo maior que 25 MB. Divida em partes.');
  try {
    const p = (await Planilha.ler(file)).map(s => ({ ...s, linhas: s.linhas.filter(l => l.some(x => String(x ?? '').trim())) })).filter(s => s.linhas.length > 1).sort((a, b) => b.linhas.length - a.linhas.length)[0];
    if (!p) return toast('O arquivo não tem linhas de dados.');
    const H = p.linhas[0].map(norm); S.imp = { arquivo: file.name, linhas: p.linhas, modo: H.includes('passo') && H.includes('destino') ? 'f' : 'm', map: [] }; mapear(); pintar();
  } catch (e) { toast(e.message || 'Não foi possível ler o arquivo.'); }
}
async function importar() {
  const I = S.imp, v = prepararImp(), b = $('#b-imp'); if (!v.ok) return; b.disabled = true; let r = 'nuvem';
  if (I.modo === 'm') { const T = 250, id = 'i' + Date.now().toString(36); for (let k = 0; k * T < v.R.length; k++) { b.textContent = `Salvando ${nf(Math.min((k + 1) * T, v.R.length))} de ${nf(v.R.length)}…`; const x = await gravar('importacoes', id + '-' + k, { id: id + '-' + k, em: new Date().toISOString(), arquivo: I.arquivo + (v.R.length > T ? ` (parte ${k + 1})` : ''), linhas: v.R.slice(k * T, (k + 1) * T) }); if (x !== 'nuvem') r = x; if (x === 'erro') break; } }
  else { for (const f of v.R) { const x = await gravar('fluxos', f.id, { ...f, st: 'rascunho', rev: 1, em: new Date().toISOString() }); if (x !== 'nuvem') r = x; } S.tab = 'fluxos'; }
  GEMEA = null; S.imp = null; avisoGravado(r); pintar();
}
function linhasFluxo(L) { const R = [COLF.map(c => c[0])]; for (const f of L) for (const [i, n] of [[f.root, f.nodes[f.root]], ...Object.entries(f.nodes).filter(([k]) => k !== f.root)]) { const b = (re = '', de = '') => R.push([f.id, f.t, f.codes.join(', '), f.g, i, { q: 'pergunta', a: 'acao', f: 'conclusao' }[n.k], n.pre.join('\n'), n.q || '', re, de, n.k === 'f' ? RES[n.t] : '', n.c || '', fonte(f, n)]); n.k === 'q' ? n.o.forEach(o => b(o.l, o.to)) : b('', n.to || ''); } return R; }
async function baixar(nome, linhas) {
  const t = Planilha.gerar(linhas); downloads ??= await window.claude?.use?.('downloads').catch(() => null);
  if (downloads) try { await downloads.save({ filename: nome, data: new Blob([t], { type: 'text/csv;charset=utf-8' }) }); return; } catch (e) { if (/declin|cancel|denied/i.test((e?.code || '') + e?.message)) return; }
  if (WEB) { const u = URL.createObjectURL(new Blob([t], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); return; }
  try { await navigator.clipboard.writeText(t); toast('O download não está disponível aqui. O CSV foi copiado: cole em um arquivo .csv.'); } catch { toast('Não foi possível baixar nem copiar o arquivo.'); }
}

/* ---------- controle ---------- */
const TELAS = { inicio, guia, historico, painel, manual, admin };
let tt; function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 2800); }
function pintar(topo) { nav(); TELAS[S.view](); if (topo) { scrollTo(0, 0); main.focus({ preventScroll: true }); } guardar(); }
function guardar() { const r = S.run; LS.set('dl-run', r && !r.salvo ? { run: r, tec: S.tec } : { tec: S.tec }); try { window.claude?.hot?.snapshot(() => ({ S: S.imp && JSON.stringify(S.imp).length > 4e5 ? { ...S, imp: null } : S })); } catch { } }
function ir(v) { S.view = v; if (location.hash.slice(1) !== v) try { history.replaceState(null, '', '#' + v); } catch { } pintar(true); }
function lerCampos() { const r = S.run; if (!r) return; const v = i => $('#' + i)?.value; r.loco = v('r-loco') ?? r.loco; S.tec = v('r-tec') ?? S.tec; r.causa = v('r-causa') ?? r.causa; r.nota = v('r-nota') ?? r.nota; }
let certeza = null;
const confirma = (b, t) => { if (certeza === b) { certeza = null; return true; } certeza = b; b.textContent = t; setTimeout(() => certeza === b && (certeza = null), 5000); return false; };
const A = {
  ir: d => { dlg.close(); if (d.v === 'inicio') S.f = vazio(); if (d.v === 'admin' && S.view === 'admin') S.ed = null; ir(d.v); },
  ex: d => { S.f = { ...vazio(), q: d.q }; pintar(true); }, zona: d => { S.f = { ...vazio(), zona: d.z }; pintar(true); }, cls: d => { S.f = { ...vazio(), cls: d.v }; ir('inicio'); },
  limpar: () => { S.f = vazio(); pintar(true); }, mais: () => { S.f.lim += 40; lista(); }, msg: d => abrirMsg(+d.k), fechar: () => dlg.close(), abrir: d => iniciar(d.id, d.c),
  semarvore: d => { const m = d.k != null ? IDX[d.k] : null; dlg.close(); S.run = { semarv: true, fid: '', code: m?.c || '', titulo: m?.pt || d.t, sis: m?.cl || '', fonte: m ? `${m.arq || 'Lista de Mensagens de Tripulação EM2000 (planilha)'}, linha ${m.ln}` : 'Ocorrência fora da base', loco: '', causa: '', nota: '', conf: 'aberto', fim: 'i' }; ir('guia'); },
  autorizado: () => { lerCampos(); const r = S.run; r.path = []; r.naoaut = false; r.ini = Date.now(); chegar(FL[r.fid].root); },
  naoaut: () => { lerCampos(); const r = S.run; r.path = []; r.naoaut = true; r.cur = FL[r.fid].root; r.fim = 'i'; r.dur = 0; pintar(true); },
  resp: d => { const r = S.run, n = noh(), o = n.o[d.i]; r.path.push({ n: r.cur, q: n.q, a: o.l, f: fonte(FL[r.fid], n) }); chegar(o.to); },
  feito: () => { const r = S.run, n = noh(); r.path.push({ n: r.cur, q: corta(n.pre[0], 120), a: 'Feito', f: fonte(FL[r.fid], n) }); chegar(n.to); },
  naosei: () => { S.run.fim = 'i'; S.run.dur = Math.round((Date.now() - S.run.ini) / 1000); pintar(true); },
  voltar: () => { lerCampos(); const r = S.run, n = noh(); if (r.naoaut) return A.preparo(); if (r.fim && n.k !== 'f') { r.fim = null; return pintar(true); } if (!r.path.length) return A.preparo(); A.voltarpara({ i: r.path.length - 1 }); },
  voltarpara: d => { const r = S.run, p = r.path[d.i]; r.path.length = +d.i; r.naoaut = false; chegar(p.n); }, preparo: () => { const r = S.run; r.path = null; r.fim = null; r.naoaut = false; pintar(true); },
  recomecar: () => { S.run.path = []; chegar(FL[S.run.fid].root); }, sair: () => { S.run = null; ir('inicio'); }, novo: () => { S.run = null; S.f = vazio(); ir('inicio'); },
  conf: d => { lerCampos(); S.run.conf = d.c; document.querySelectorAll('[data-a=conf]').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === d.c)); guardar(); },
  reg: d => abrirReg(d.id), confreg: async d => { const h = { ...HIST.find(x => x.id === d.id), conf: d.c }; avisoGravado(await gravar('historico', h.id, h)); abrirReg(d.id); pintar(); },
  apagareg: async (d, b) => { if (!confirma(b, 'Toque de novo para excluir')) return; (await apagar('historico', d.id)) ? (dlg.close(), toast('Registro excluído.'), pintar()) : toast('Você não tem permissão para excluir.'); },
  per: d => { S.per = +d.v; pintar(); }, secao: d => { dlg.close(); S.man = +d.n; S.mq = ''; ir('manual'); }, tab: d => { S.tab = d.t; pintar(); },
  editar: d => { const f = structuredClone(FL[d.id]); S.ed = { f, no: f.root }; pintar(true); }, nova: () => { const f = { id: 'app-' + Date.now().toString(36), t: '', codes: [], g: '', sy: '', models: [], root: 'n1', nodes: {}, st: 'rascunho' }; S.ed = { f, no: 'n1' }; novoNo('q'); pintar(true); },
  fechared: (d, b) => { if (S.ed.mudou && !confirma(b, 'Sair sem salvar?')) return; S.ed = null; pintar(true); }, no: d => { S.ed.no = d.id; edPinta(); },
  addop: () => { S.ed.f.nodes[S.ed.no].o.push({ l: '', to: '' }); S.ed.mudou = 1; edPinta(); }, remop: d => { S.ed.f.nodes[S.ed.no].o.splice(d.j, 1); S.ed.mudou = 1; edPinta(); },
  remno: (d, b) => { if (!confirma(b, 'Toque de novo')) return; const { f, no } = S.ed; delete f.nodes[no]; Object.values(f.nodes).forEach(n => { n.o?.forEach(o => o.to === no && (o.to = '')); if (n.to === no) n.to = ''; }); S.ed.no = f.root; S.ed.mudou = 1; edPinta(); },
  salvared: async d => { const f = S.ed.f, e = validar(f); if (d.st === 'publicado' && e.length) return toast(`Corrija ${e.length} pendências antes de publicar.`); f.rev = (f.rev || 0) + 1; f.st = d.st; f.em = new Date().toISOString(); const r = await gravar('fluxos', f.id, structuredClone(f)); GEMEA = null; if (r !== 'erro') S.ed.mudou = 0; avisoGravado(r); pintar(); },
  restaurar: async (d, b) => { if (!confirma(b, 'Toque de novo para restaurar')) return; if (await apagar('fluxos', S.ed.f.id)) { S.ed = null; toast('Original restaurada.'); pintar(true); } else toast('Você não tem permissão para restaurar.'); },
  excluirfl: async (d, b) => { if (!confirma(b, 'Toque de novo para excluir')) return; if (await apagar('fluxos', S.ed.f.id)) { S.ed = null; toast('Árvore excluída.'); pintar(true); } else toast('Você não tem permissão para excluir.'); },
  modoimp: d => { S.imp.modo = d.m; mapear(); pintar(); }, cancimp: () => { S.imp = null; pintar(); }, confimp: () => importar(),
  remimp: async (d, b) => { if (!confirma(b, 'Toque de novo')) return; if (await apagar('importacoes', d.id)) { GEMEA = null; toast('Importação removida.'); pintar(); } else toast('Você não tem permissão para remover.'); },
  modelo: () => baixar('modelo-arvore.csv', linhasFluxo([FL.fc50])), csvfl: () => baixar('arvores-de-diagnostico.csv', linhasFluxo(Object.values(FL))),
  csvhist: () => baixar('historico-diagnosticos.csv', [['data', 'locomotiva', 'responsavel', 'codigo', 'falha', 'sistema', 'resultado', 'causa pela base', 'causa em campo', 'situacao', 'duracao (s)', 'observacoes', 'caminho', 'fonte'], ...HIST.map(h => [data(h.em), h.loco, h.tec, h.cod, h.titulo, h.sis, RES[h.res], h.causa, h.campo, CF[h.conf]?.[1], h.dur, h.nota, h.path.map(p => p.q + ' ' + p.a).join(' | '), h.fonte])])
};
function edPinta() { const m = $('#map'), x = m?.scrollLeft, y = m?.scrollTop, w = scrollY; editor(); const n = $('#map'); if (n) { n.scrollLeft = x; n.scrollTop = y; } scrollTo(0, w); guardar(); }
addEventListener('click', e => { const b = e.target.closest?.('[data-a]'); if (b) A[b.dataset.a]?.(b.dataset, b); else if (e.target === dlg) dlg.close(); });
addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[data-a],tr[data-a]')) { e.preventDefault(); A[e.target.dataset.a](e.target.dataset, e.target); } });
addEventListener('submit', e => { e.preventDefault(); const s = e.target.dataset.s; if (s === 'busca') { S.f.q = $('#q').value.trim(); S.f.lim = 40; pintar(); } if (s === 'registrar') registrar(); });
let bt; addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'q' && $('#res')) { clearTimeout(bt); bt = setTimeout(() => { S.f.q = t.value.trim(); S.f.lim = 40; lista(); guardar(); }, 120); }
  else if (t.id === 'mq') { S.mq = t.value; clearTimeout(bt); bt = setTimeout(manres, 150); }
  else if (t.id === 'hq') { S.hq = t.value; clearTimeout(bt); bt = setTimeout(() => { historico(); const i = $('#hq'); i.focus(); i.setSelectionRange(9e3, 9e3); }, 250); }
  else if (t.id.startsWith('r-')) { lerCampos(); guardar(); }
  else if (S.ed && (d.e || d.n || d.ol) && t.tagName !== 'SELECT') { const f = S.ed.f, n = f.nodes[S.ed.no]; S.ed.mudou = 1; if (d.e) f[d.e] = d.e === 'codes' ? t.value.split(',').map(x => x.trim()).filter(Boolean) : t.value; else if (d.ol) n.o[d.ol].l = t.value; else n[d.n] = d.n === 'pre' ? t.value.split('\n').filter(Boolean) : t.value; guardar(); }
});
addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'arq') return receber(t.files[0]);
  if (t.id.startsWith('f-')) { S.f[t.id.slice(2)] = t.type === 'checkbox' ? t.checked : t.value; S.f.lim = 40; lista(); guardar(); }
  if (d.map != null) { S.imp.map[d.map] = +t.value; pintar(); }
  if (S.ed && (d.n || d.ot || d.ol || d.e)) {
    const f = S.ed.f, n = f.nodes[S.ed.no]; S.ed.mudou = 1; let v = t.value;
    if (d.ot || d.n === 'to') { if (v[0] === '+') v = novoNo(v[1]); if (d.ot) n.o[d.ot].to = v; else n.to = v; }
    else if (d.n === 'k') { const N = { k: v, pre: n.pre, src: n.src, pg: n.pg, pdf: n.pdf }; if (v === 'q') Object.assign(N, { q: n.q || '', o: n.o || [{ l: 'Sim', to: '' }, { l: 'Não', to: '' }] }); if (v === 'a') N.to = n.to || ''; if (v === 'f') Object.assign(N, { t: 'c', c: n.c || '' }); f.nodes[S.ed.no] = N; }
    else if (d.n === 't') n.t = v;
    setTimeout(() => S.ed && edPinta(), t.tagName === 'SELECT' ? 0 : 180);
  }
});
addEventListener('dragover', e => { if ($('#drop')) { e.preventDefault(); $('#drop').classList.add('over'); } });
addEventListener('dragleave', () => $('#drop')?.classList.remove('over'));
addEventListener('drop', e => { if ($('#drop')) { e.preventDefault(); $('#drop').classList.remove('over'); receber(e.dataTransfer.files[0]); } });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (TELAS[h] && h !== S.view) { S.view = h; pintar(true); } });

/* ---------- partida ---------- */
let lidos = 0; const TOTAL = 1176371;
async function carregar(p) {
  const r = await fetch('dados/' + p); if (!r.ok) throw Error(p + ' ' + r.status);
  const d = r.body.getReader(), c = []; for (;;) { const { done, value } = await d.read(); if (done) break; c.push(value); lidos += value.length; const b = $('#bootbar'); if (b) b.style.width = Math.min(100, lidos / TOTAL * 100) + '%'; }
  return JSON.parse(await new Blob(c).text());
}
async function banco() {
  try { db = await window.claude?.use?.('db') ?? null; } catch { db = null; }
  dbState = db ? 'ok' : 'sem';
  if (!db) return;
  for (const col of Object.keys(remoto)) db.collection(col).onSnapshot(s => {
    remoto[col] = {}; s.docs.forEach(d => { try { remoto[col][d.id] = JSON.parse(d.data().json); } catch { } });
    juntar(); GEMEA = null; if (!main.contains(document.activeElement?.closest?.('input,textarea,select')) && !dlg.open && ['historico', 'painel'].includes(S.view)) pintar();
    if (col === 'fluxos' && S.view === 'admin' && !S.ed && !S.imp) pintar();
  }, e => console.warn(col, e?.code || e));
}
async function partida(h) {
  dbPronto = banco();
  try {
    const [f, m, l, x] = await Promise.all(['fluxos.json', 'mensagens.json', 'manual.json', 'indice.json'].map(carregar)); INDICE = x;
    BASE = f; MANUAL = l; MSGS = m.map(([c, pt, en, hw, tp, sk, cl, pr, rf, es, ln]) => ({ c, pt, en, hw, tp, sk, cl, pr, rf, es, ln }));
  } catch (e) { $('#bootmsg').textContent = 'A base de falhas não carregou. Recarregue a página.'; return console.error(e); }
  juntar(); const g = LS.get('dl-run', null); S.tec = g?.tec || ''; if (g?.run) S.run = g.run;
  if (h?.S) S = { ...S, ...h.S }; else if (TELAS[location.hash.slice(1)]) S.view = location.hash.slice(1);
  if (S.run && !S.run.semarv && (!FL[S.run.fid] || (S.run.cur && !FL[S.run.fid].nodes[S.run.cur]))) S.run = null;
  pintar();
}
window.claude?.hot?.ready ? window.claude.hot.ready(partida) : partida(window.claude?.hot?.data);
}
