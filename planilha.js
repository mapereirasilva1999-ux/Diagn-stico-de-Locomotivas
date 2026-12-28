// Leitura de .xlsx e .csv sem bibliotecas externas. Devolve [{nome, linhas:[[...]]}].
const Planilha = (() => {
  async function inflar(bytes) {
    const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }
  async function zip(buf) {
    const v = new DataView(buf), u = new Uint8Array(buf), td = new TextDecoder();
    let e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw Error('O arquivo não é um .xlsx válido.');
    const total = v.getUint16(e + 10, true), out = {};
    let p = v.getUint32(e + 16, true);
    for (let k = 0; k < total; k++) {
      const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true);
      const nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), loc = v.getUint32(p + 42, true);
      const nome = td.decode(u.subarray(p + 46, p + 46 + nl));
      const ini = loc + 30 + v.getUint16(loc + 26, true) + v.getUint16(loc + 28, true);
      out[nome] = async () => { const d = u.slice(ini, ini + tam); return td.decode(metodo ? await inflar(d) : d); };
      p += 46 + nl + xl + cl;
    }
    return out;
  }
  const xml = t => new DOMParser().parseFromString(t, 'text/xml');
  const tags = (n, t) => [...n.getElementsByTagNameNS('*', t)];
  const col = r => [...r.replace(/\d/g, '')].reduce((a, c) => a * 26 + c.charCodeAt(0) - 64, 0) - 1;
  async function xlsx(buf) {
    const z = await zip(buf);
    if (!z['xl/workbook.xml']) throw Error('O arquivo não é um .xlsx válido.');
    const txt = si => tags(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
    const ss = z['xl/sharedStrings.xml'] ? tags(xml(await z['xl/sharedStrings.xml']()), 'si').map(txt) : [];
    const rel = {};
    tags(xml(await z['xl/_rels/workbook.xml.rels']()), 'Relationship').forEach(r => rel[r.getAttribute('Id')] = r.getAttribute('Target'));
    const out = [];
    for (const s of tags(xml(await z['xl/workbook.xml']()), 'sheet')) {
      const id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const alvo = (rel[id] || '').replace(/^\//, ''), f = z[alvo.startsWith('xl/') ? alvo : 'xl/' + alvo];
      if (!f) continue;
      const linhas = [];
      for (const r of tags(xml(await f()), 'row')) {
        const L = [];
        tags(r, 'c').forEach((c, i) => {
          const t = c.getAttribute('t'), v = tags(c, 'v')[0]?.textContent ?? '', a = c.getAttribute('r');
          L[a ? col(a) : i] = t === 's' ? ss[+v] ?? '' : t === 'inlineStr' ? txt(c) : v;
        });
        linhas[(+r.getAttribute('r') || linhas.length + 1) - 1] = Array.from(L, x => x ?? '');
      }
      out.push({ nome: s.getAttribute('name'), linhas: Array.from(linhas, l => l || []) });
    }
    return out;
  }
  function csv(t) {
    t = t.replace(/^\ufeff/, '');
    const l1 = t.split('\n')[0], sep = [';', ',', '\t'].sort((a, b) => l1.split(b).length - l1.split(a).length)[0];
    const R = []; let L = [], c = '', q = false;
    for (let i = 0; i < t.length; i++) {
      const x = t[i];
      if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
      else if (x === '"' && !c) q = true;
      else if (x === sep) { L.push(c); c = ''; }
      else if (x === '\n') { L.push(c.replace(/\r$/, '')); R.push(L); L = []; c = ''; }
      else c += x;
    }
    if (c || L.length) { L.push(c.replace(/\r$/, '')); R.push(L); }
    return R;
  }
  async function ler(file) {
    const buf = await file.arrayBuffer();
    if (/\.xlsx$/i.test(file.name)) return xlsx(buf);
    if (!/\.(csv|tsv|txt)$/i.test(file.name)) throw Error('Use um arquivo .xlsx ou .csv. Arquivos .xls antigos precisam ser salvos como .xlsx.');
    let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1252').decode(buf); }
    return [{ nome: file.name, linhas: csv(t) }];
  }
  // aspas e proteção contra fórmulas ao abrir no Excel
  const cel = v => { v = String(v ?? ''); if (/^[=+\-@\t]/.test(v) && !/^-?\d+([.,]\d+)?$/.test(v)) v = "'" + v; return /[";\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const gerar = R => '\ufeff' + R.map(l => l.map(cel).join(';')).join('\r\n');
  return { ler, csv, gerar };
})();
