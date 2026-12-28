/* ---------- leer archivos en el navegador, sin librerías ---------- */
const TXT = new TextDecoder();
async function inflar(b) {
  const s = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}
async function abrirZip(buf) {
  const u = new Uint8Array(buf), v = new DataView(buf);
  let e = u.length - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('Este archivo no parece un Excel .xlsx válido.');
  const n = v.getUint16(e + 10, true), dir = {};
  let p = v.getUint32(e + 16, true);
  for (let i = 0; i < n; i++) {
    const m = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true),
      xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    dir[TXT.decode(u.subarray(p + 46, p + 46 + nl))] = [m, tam, off];
    p += 46 + nl + xl + cl;
  }
  return async nombre => {
    const d = dir[nombre]; if (!d) return null;
    const [m, tam, off] = d, ini = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    const b = u.subarray(ini, ini + tam);
    return new DOMParser().parseFromString(TXT.decode(m ? await inflar(b) : b), 'application/xml');
  };
}
const tags = (x, t) => x ? [...x.getElementsByTagNameNS('*', t)] : [];
const colNum = r => { let n = 0; for (const c of r) { if (c < 'A' || c > 'Z') break; n = n * 26 + c.charCodeAt(0) - 64; } return n - 1; };
const dos = n => String(n).padStart(2, '0');
function serie(n, b1904) {
  const d = new Date(Math.round((n + (b1904 ? 1462 : 0) - 25569) * 86400) * 1000);
  const f = `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`, h = d.getUTCHours(), m = d.getUTCMinutes();
  return h || m ? `${f} ${dos(h)}:${dos(m)}` : f;
}
async function leerXlsx(buf) {
  const abrir = await abrirZip(buf), libro = await abrir('xl/workbook.xml');
  if (!libro) throw Error('Este archivo no parece un Excel .xlsx válido.');
  const rel = {};
  tags(await abrir('xl/_rels/workbook.xml.rels'), 'Relationship').forEach(r => rel[r.getAttribute('Id')] = r.getAttribute('Target'));
  const texto = si => tags(si, 't').filter(t => t.parentNode.localName !== 'rPh').map(t => t.textContent).join('');
  const comp = tags(await abrir('xl/sharedStrings.xml'), 'si').map(texto);
  const est = await abrir('xl/styles.xml'), fmt = {};
  tags(est, 'numFmt').forEach(f => fmt[f.getAttribute('numFmtId')] = f.getAttribute('formatCode'));
  const esFecha = tags(tags(est, 'cellXfs')[0], 'xf').map(x => {
    const id = +x.getAttribute('numFmtId'), c = (fmt[id] || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, '');
    return (id >= 14 && id <= 17) || id === 22 || (/[dy]/i.test(c) && !/[#0]/.test(c));
  });
  const b1904 = /^(1|true)$/.test(tags(libro, 'workbookPr')[0]?.getAttribute('date1904') || '');
  const hojas = [];
  for (const s of tags(libro, 'sheet')) {
    const id = s.getAttribute('r:id') || s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
    const t = (rel[id] || '').replace(/^\//, ''), x = await abrir(t.startsWith('xl/') ? t : 'xl/' + t);
    if (!x) continue;
    const filas = [];
    for (const r of tags(x, 'row')) {
      const f = []; let k = 0;
      for (const c of tags(r, 'c')) {
        const ref = c.getAttribute('r'); if (ref) k = colNum(ref);
        const tp = c.getAttribute('t'), val = tags(c, 'v')[0]?.textContent ?? '';
        let o = val;
        if (tp === 's') o = comp[+val] ?? '';
        else if (tp === 'inlineStr') o = texto(c);
        else if (tp === 'b') o = val === '1' ? 'VERDADERO' : 'FALSO';
        else if (tp === 'd') o = val.replace(/T00:00:00.*/, '');
        else if (!tp || tp === 'n') o = val === '' ? '' : esFecha[+c.getAttribute('s')] ? serie(+val, b1904) : String(+val);
        f[k++] = o;
      }
      filas.push(Array.from(f, y => y ?? ''));
    }
    if (filas.some(f => f.some(y => y !== ''))) hojas.push({ nombre: s.getAttribute('name'), filas });
  }
  if (!hojas.length) throw Error('El Excel no tiene datos.');
  return hojas;
}
function leerCsv(buf) {
  let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch { t = new TextDecoder('windows-1252').decode(buf); }
  t = t.replace(/^\uFEFF/, '');
  const l1 = t.split(/\r?\n/).find(l => l.trim()) || '', sin = l1.replace(/"[^"]*"/g, '');
  const sep = [',', ';', '\t', '|'].map(s => [sin.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1];
  const filas = []; let f = [], c = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const x = t[i];
    if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"' && c === '') q = true;
    else if (x === sep) { f.push(c); c = ''; }
    else if (x === '\n') { f.push(c); filas.push(f); f = []; c = ''; }
    else if (x !== '\r') c += x;
  }
  if (c !== '' || f.length) { f.push(c); filas.push(f); }
  return [{ nombre: 'Datos', filas }];
}
/* De filas sueltas a tabla: el encabezado es la primera fila con al menos la mitad de las columnas llenas */
function tabla(filas) {
  const ancho = Math.max(...filas.map(f => f.filter(x => x !== '').length));
  let h = filas.findIndex(f => f.filter(x => String(x).trim() !== '').length >= Math.max(1, ancho / 2));
  if (h < 0) h = 0;
  const vistos = {}, cols = filas[h].map((c, i) => {
    let n = String(c).trim() || `columna ${i + 1}`; vistos[n] = (vistos[n] || 0) + 1;
    return vistos[n] > 1 ? `${n} (${vistos[n]})` : n;
  });
  return { cols, filas: filas.slice(h + 1).filter(f => f.some(x => String(x).trim() !== '')).map(f => cols.map((_, i) => String(f[i] ?? ''))) };
}

/* ---------- comparar ---------- */
const plano = s => String(s).normalize('NFD').replace(/n\u0303/gi, 'ñ').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[\s.,;:_-]+/g, ' ').trim();
const vacio = s => /^(|nan|none|null|n\/?a|#n\/a|<na>|nat)$/i.test(String(s).trim());
const limpio = s => /^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(s.trim());
const MES = { ene: 1, jan: 1, feb: 2, mar: 3, abr: 4, apr: 4, may: 5, jun: 6, jul: 7, ago: 8, aug: 8, sep: 9, set: 9, oct: 10, nov: 11, dic: 12, dec: 12 };
/* Devuelve {n, duda}. duda = un solo punto o coma con tres cifras, sin signo de moneda: puede ser de miles o decimal */
function numero(s) {
  s = s.trim();
  // 8.980 u 8,980: un solo separador seguido de tres cifras puede ser de miles (8980) o decimal (8,98)
  if (/^-?\d{1,3}[.,]\d{3}$/.test(s)) return { n: +s.replace(/[.,]/, ''), alt: +s.replace(',', '.'), duda: true };
  if (limpio(s)) return { n: +s };
  const moneda = /[$€£]|pesos|cop|usd|eur/i.test(s);
  let t = s.replace(/pesos|cop|usd|euros?|d[oó]lares|[$€£\s\u00a0]/gi, '');
  if (!/^-?\d[\d.,]*$/.test(t)) return null;
  const g = /^-?\d{1,3}([.,]\d{3})+$/.test(t), seps = t.match(/[.,]/g) || [];
  if (g && new Set(seps).size === 1) return { n: +t.replace(/[.,]/g, ''), duda: seps.length === 1 && !moneda };
  const u = Math.max(t.lastIndexOf('.'), t.lastIndexOf(','));
  if (u < 0) return { n: +t };
  if (seps.filter(x => x === t[u]).length > 1) return null;
  return { n: +(t.slice(0, u).replace(/[.,]/g, '') + '.' + t.slice(u + 1)) };
}
/* Lista de fechas posibles: 03/04/2018 puede ser 3 de abril o 4 de marzo */
function fechas(s) {
  s = s.trim().toLowerCase().replace(/[ t]\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(z| ?[ap]\.? ?m\.?)?$/, '');
  const ok = (a, m, d) => { a = +a; m = +m; d = +d; if (a < 100) a += a < 50 ? 2000 : 1900; return m >= 1 && m <= 12 && d >= 1 && d <= 31 ? `${a}-${dos(m)}-${dos(d)}` : null; };
  let m, r = [];
  if (m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/)) r = [ok(m[1], m[2], m[3])];
  else if (m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/)) r = [ok(m[3], m[2], m[1]), ok(m[3], m[1], m[2])];
  else if (m = s.match(/^(\d{1,2})[\s-]*(?:de\s+)?([a-z]{3})[a-z]*\.?[\s-]*(?:de\s+|del\s+)?(\d{4})$/)) r = MES[m[2]] ? [ok(m[3], MES[m[2]], m[1])] : [];
  else if (m = s.match(/^([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})$/)) r = MES[m[1]] ? [ok(m[3], MES[m[1]], m[2])] : [];
  return [...new Set(r.filter(Boolean))];
}
/* La hora de una fecha con hora, en minutos desde la medianoche (o null si no trae hora) */
function hora(s) {
  const m = String(s).trim().toLowerCase().match(/[ t](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(z)?(?: ?([ap])\.? ?m\.?)?$/);
  if (!m) return null; let h = +m[1]; if (m[5] === 'p' && h < 12) h += 12; if (m[5] === 'a' && h === 12) h = 0;
  return h * 3600 + +m[2] * 60 + +(m[3] || 0);
}
function comparar(a, b) {
  const va = vacio(a), vb = vacio(b);
  if (va && vb || a === b) return null;
  if (vb) return { t: 'borro' };
  if (va) return { t: 'lleno', nota: 'Antes no había nada. ¿De dónde salió este valor?' };
  a = a.trim(); b = b.trim();
  const fa = fechas(a), fb = fechas(b);
  if (fa.length && fb.length) {
    const ig = fa.some(x => fb.includes(x));
    const ha = hora(a), hb = hora(b);
    if (ig && ha !== null && hb !== null && ha !== hb) return { t: 'cambio', nota: 'Es el mismo día, pero cambió la hora.' };
    if (ig && (ha === null) !== (hb === null) && (ha || hb)) return { t: 'cambio', nota: ha !== null ? 'Es el mismo día, pero se perdió la hora.' : 'Es el mismo día, pero apareció una hora.' };
    if (ig && fa.length === 1 && fb.length === 1) return a === b ? null : { t: 'forma', nota: 'Es la misma fecha, escrita de otra manera.' };
    if (ig) return { t: 'cambio', nota: 'El día y el mes se pueden leer al revés. Confirma cuál es.' };
    return { t: 'cambio', nota: fa[0].slice(4) === fb[0].slice(4) ? 'Cambió el año.' : 'Cambió la fecha.' };
  }
  const na = numero(a), nb = numero(b);
  if (na && nb) {
    // enteros escritos solo con cifras se comparan exactos (un código de 10 cifras no admite redondeo)
    const ent = /^-?\d+$/.test(a) && /^-?\d+$/.test(b);
    const ig = ent ? BigInt(a) === BigInt(b) : Math.abs(na.n - nb.n) <= 1e-12 * Math.max(1, Math.abs(na.n));
    const cerca = (x, y) => x !== undefined && Math.abs(x - y) <= 1e-12 * Math.max(1, Math.abs(y));
    if (!ig && (cerca(na.alt, nb.n) || cerca(nb.alt, na.n) || cerca(na.alt, nb.alt))) return { t: 'cambio', nota: 'El punto o la coma podía ser de miles o decimal, y la IA lo leyó de una forma. Confirma cuál era.' };
    if (ig) {
      if (/^0\d/.test(a) !== /^0\d/.test(b) || (ent && a !== b)) return { t: 'cambio', nota: 'Perdió o ganó ceros al comienzo. En un código, eso lo daña.' };
      if (na.duda || nb.duda) return { t: 'cambio', nota: 'El punto o la coma podía ser de miles o decimal. Confirma cuál era.' };
      return limpio(a) && limpio(b) ? null : { t: 'forma', nota: 'Es el mismo número, sin símbolos ni texto.' };
    }
    const r = nb.n / na.n, z = [10, 100, 1000].find(k => Math.abs(r - k) < 1e-6 || Math.abs(r - 1 / k) < 1e-6);
    return { t: 'cambio', nota: z ? (r > 1 ? `Lo multiplicó por ${z}.` : `Lo dividió entre ${z}.`) : '' };
  }
  if (plano(a) === plano(b)) return a === b ? null : { t: 'forma', nota: 'Solo cambian mayúsculas, tildes, espacios o puntos.' };
  return { t: 'cambio', nota: '' };
}
function columnas(A, B) {
  const m = new Map(B.cols.map((c, i) => [plano(c), i])), par = [];
  A.cols.forEach((c, i) => { const j = m.get(plano(c)); if (j !== undefined) par.push([i, j, c]); });
  return { par, faltan: A.cols.filter(c => !B.cols.some(d => plano(d) === plano(c))), nuevas: B.cols.filter(c => !A.cols.some(d => plano(d) === plano(c))) };
}
const unicos = (T, i) => { const s = new Set(); for (const f of T.filas) { const v = f[i].trim(); if (!v || s.has(v)) return null; s.add(v); } return s; };
function llaves(A, B, par) {
  const r = [];
  for (const [i, j, c] of par) {
    const a = unicos(A, i), b = a && unicos(B, j); if (!b || !a.size || !b.size) continue;
    let k = 0; b.forEach(x => a.has(x) && k++);
    const s = k / Math.min(a.size, b.size); if (s < 0.6) continue;
    r.push([s + (/^(fila|id|no|num|n°|nº|row|index|consecutivo|registro|codigo|code)( |$)/.test(plano(c)) || /( id|_id)$/i.test(c) ? 1 : 0), i, j, c]);
  }
  return r.sort((x, y) => y[0] - x[0]);
}
/* Une cada fila del original con su fila en la respuesta. modo: índice de columna, 'orden' o 'parecido' */
function unir(A, B, par, modo) {
  const p = new Array(A.filas.length).fill(-1), libre = new Set(B.filas.keys());
  if (typeof modo === 'number') {
    const j = par.find(x => x[0] === modo)[1], m = new Map();
    B.filas.forEach((f, k) => { const v = f[j].trim(); m.has(v) ? m.get(v).push(k) : m.set(v, [k]); });
    A.filas.forEach((f, i) => { const l = m.get(f[modo].trim()); if (l && l.length) { p[i] = l.shift(); libre.delete(p[i]); } });
  } else if (modo === 'orden') {
    A.filas.forEach((_, i) => { if (i < B.filas.length) { p[i] = i; libre.delete(i); } });
  } else {
    const firma = (f, l) => par.map(x => plano(f[x[l]])).join('\u0001'), m = new Map();
    B.filas.forEach((f, k) => { const s = firma(f, 1); m.has(s) ? m.get(s).push(k) : m.set(s, [k]); });
    A.filas.forEach((f, i) => { const l = m.get(firma(f, 0)); if (l && l.length) { p[i] = l.shift(); libre.delete(p[i]); } });
    const ind = new Map();
    libre.forEach(k => par.forEach(x => { const s = x[1] + '\u0001' + plano(B.filas[k][x[1]]); ind.has(s) ? ind.get(s).push(k) : ind.set(s, [k]); }));
    const cand = [];
    A.filas.forEach((f, i) => {
      if (p[i] >= 0) return; const pts = new Map();
      par.forEach(x => { const v = plano(f[x[0]]), l = v && ind.get(x[1] + '\u0001' + v); if (l && l.length <= 400) l.forEach(k => pts.set(k, (pts.get(k) || 0) + 1 + 1 / l.length)); });
      pts.forEach((s, k) => { if (s >= par.length / 2) cand.push([s, -Math.abs(i - k), i, k]); });
    });
    cand.sort((x, y) => y[0] - x[0] || y[1] - x[1]).forEach(([, , i, k]) => { if (p[i] < 0 && libre.has(k)) { p[i] = k; libre.delete(k); } });
  }
  return { p, nuevas: [...libre] };
}
function revisar(A, B, modo) {
  const { par, faltan, nuevas } = columnas(A, B);
  if (!par.length) throw Error('Los dos archivos no comparten ninguna columna con el mismo nombre.');
  const ll = llaves(A, B, par);
  if (modo === undefined) modo = ll.length ? ll[0][1] : 'parecido';
  const u = unir(A, B, par, modo), llave = typeof modo === 'number' ? modo : -1, items = [];
  const nombre = i => llave >= 0 ? `${A.cols[llave]} ${A.filas[i][llave]}` : `fila ${i + 1}`;
  const firma = f => A.cols.map((_, c) => c === llave ? '' : plano(f[c])).join('\u0001'), quedan = new Map();
  A.filas.forEach((f, i) => { if (u.p[i] >= 0) { const s = firma(f); if (!quedan.has(s)) quedan.set(s, i); } });
  A.filas.forEach((f, i) => {
    const k = u.p[i];
    if (k < 0) {
      const g = quedan.get(firma(f));
      items.push({ t: 'quito', fila: nombre(i), i, col: '', antes: A.cols.map((c, n) => n === llave ? '' : f[n]).filter(x => x !== '').join(' · '), despues: '',
        nota: g !== undefined ? `Era igual a la ${nombre(g).replace(/^fila /, 'fila ')}, que sí quedó.` : 'No era igual a ninguna otra fila. Confirma que debía irse.' });
    } else for (const [a, b, c] of par) {
      if (a === llave) continue; const r = comparar(f[a], B.filas[k][b]);
      if (r) items.push({ ...r, fila: nombre(i), i, k, a, b, col: c, antes: f[a], despues: B.filas[k][b], nota: r.nota || '' });
    }
  });
  u.nuevas.forEach(k => items.push({ t: 'nueva', fila: llave >= 0 ? `${A.cols[llave]} ${B.filas[k][par.find(x => x[0] === llave)[1]]}` : `fila ${k + 1} de la respuesta`, k, col: '', antes: '', despues: B.filas[k].filter(x => x !== '').join(' · '), nota: 'Esta fila no estaba en tu archivo.' }));
  const prom = (T, i) => { let s = 0, n = 0, no = 0; for (const f of T.filas) { if (vacio(f[i])) continue; const x = numero(f[i]); x && !/^0\d/.test(f[i]) ? (s += x.n, n++) : no++; } return { m: n ? s / n : 0, n, no, v: T.filas.filter(f => vacio(f[i])).length }; };
  const cuentas = par.filter(x => x[0] !== llave && !/^(cod|id|nit|tel|cel)/.test(plano(x[2])) && !A.filas.slice(0, 50).some(f => fechas(f[x[0]]).length))
    .map(([i, j, c]) => ({ c, a: prom(A, i), b: prom(B, j) })).filter(x => x.b.n && x.b.no <= x.b.n * 0.05 && x.a.no <= x.a.n * 0.2);
  return { items, par, faltan, nuevas, modo, llaves: ll, celdas: A.filas.length * (par.length - (llave >= 0 ? 1 : 0)), cuentas, p: u.p };
}
