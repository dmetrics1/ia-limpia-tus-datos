/* Calificador del Proyecto 0 en JavaScript: las mismas reglas de codigo/2_calificar.py, más dos validaciones para la página
   (versión web 2, 28-dic-2026). El calificador de Python queda congelado como se usó en las rondas.
   1) Antes de calificar rechaza números de «fila» vacíos o repetidos: con ellos la nota y el promedio no usarían las mismas filas.
   2) Si se borra una fila que tenía errores, esos errores siguen contando (la nota sigue siendo «de 53») como «borró la fila».
   Ninguna de las 17 entregas de las rondas tiene esos casos, así que su detalle es igual al de Python (prueba.mjs).
   No usa el DOM, para poder probarlo en Node. */
const VACIOS = new Set(['', 'nan', 'none', 'nat', 'n/a', 'na', 'null', '<na>', 'sin dato', 'no disponible', 'desconocido']);
const esVacio = v => VACIOS.has(String(v ?? '').trim().toLowerCase());
const sinMarcas = v => String(v).toUpperCase().replace(/Ñ/g, '~N').normalize('NFD').replace(/\p{Mn}/gu, '');
const texto = v => sinMarcas(v).replace(/[.,]/g, ' ').split(/\s+/).filter(Boolean).join(' ');
const redondeo = x => { const p = Math.floor(x), d = x - p; return d > .5 ? p + 1 : d < .5 ? p : (p % 2 ? p + 1 : p); }; // como round() de Python
const FLOAT = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
function norma(v, col) {
  if (esVacio(v)) return '';
  const s = String(v).trim();
  if (col === 'precio') return FLOAT.test(s) ? String(redondeo(+s)) : 'texto:' + s;
  if (col === 'fecha') {
    const t = s.split(' ')[0].split('T')[0], m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return /^\d{4}-\d\d-\d\d$/.test(t) ? t : 'texto:' + String(v);
  }
  if (col === 'codigo_municipio') return s.split('.')[0].padStart(5, '0');
  return texto(s);
}
/* verdad, sucia: [{fila, idx, ...}] ; errores: [{fila, columna, tipo}] ; resp: {cols, filas} con encabezado en minúscula */
function calificar(verdad, sucia, errores, resp) {
  const cols = Object.keys(verdad[0]).filter(c => !['fila', 'idx', 'copia'].includes(c));
  const pos = Object.fromEntries(resp.cols.map((c, i) => [String(c).trim().toLowerCase(), i]).reverse());
  const falta = ['fila', ...cols].filter(c => !(c in pos));
  if (falta.length) throw Error('A tu archivo le faltan estas columnas: ' + falta.join(', ') + '. Deben ser las mismas de la base.');
  const filaNum = f => { const s = String(f[pos.fila] ?? '').trim(); return FLOAT.test(s) ? +s : NaN; };
  const ids = new Set(verdad.map(v => +v.fila));
  let nuevas = 0; const r = new Map(), vacias = [], repetidas = new Set();
  resp.filas.forEach((f, i) => { const n = filaNum(f); if (Number.isNaN(n)) { vacias.push(i + 2); return; } if (r.has(n)) repetidas.add(n); else r.set(n, f); if (!ids.has(n)) nuevas++; });
  const lista = a => [...a].slice(0, 8).join(', ') + (a.length > 8 || a.size > 8 ? '…' : '');
  if (repetidas.size) throw Error(`Tu archivo repite ${repetidas.size === 1 ? 'la fila' : 'las filas'} ${lista([...repetidas])}. Cada registro debe conservar su propio número de «fila»; si la IA duplicó un registro, quítale la copia o pídele que lo marque en vez de repetirlo.`);
  if (vacias.length) throw Error(`${vacias.length === 1 ? 'Un registro no tiene' : vacias.length + ' registros no tienen'} número en la columna «fila» (renglón ${lista(vacias)} del archivo). Pídele a la IA que conserve ese número en cada registro.`);
  const V = new Map(verdad.map(v => [+v.fila, v])), S = new Map(sucia.map(s => [+s.fila, s]));
  const tipo = new Map(errores.map(e => [`${+e.fila}|${e.columna}`, e.tipo]));
  for (const v of verdad) for (const g of verdad.filter(x => x.idx === v.idx)) for (const c of cols) {
    const k = `${+v.fila}|${c}`, kg = `${+g.fila}|${c}`; if (tipo.has(k) && !tipo.has(kg)) tipo.set(kg, tipo.get(k));
  }
  const grupos = new Map(); for (const v of verdad) { if (!grupos.has(v.idx)) grupos.set(v.idx, []); grupos.get(v.idx).push(+v.fila); }
  const det = [], orden = [...grupos.keys()].sort((a, b) => +a - +b);
  for (const i of orden) {
    const g = grupos.get(i), vivas = g.filter(f => r.has(f));
    if (g.length === 2) det.push({ fila: Math.max(...g), columna: '(fila)', tipo: 'fila repetida', antes: '', despues: '', resultado: ['borró las dos copias', 'arreglado', 'sin arreglar'][vivas.length] });
    if (!vivas.length) {
      const f = Math.min(...g), suyos = cols.filter(c => tipo.has(`${f}|${c}`));
      for (const c of suyos) det.push({ fila: f, columna: c, tipo: tipo.get(`${f}|${c}`), antes: S.get(f)[c], despues: '', resultado: 'borró la fila con el error' });
      det.push({ fila: f, columna: '(fila)', tipo: 'fila buena', antes: '', despues: '', resultado: suyos.length ? 'borró una fila que tenía errores' : 'fila buena borrada' }); continue;
    }
    const f = vivas[0], rf = r.get(f);
    for (const c of cols) {
      const crudo = rf[pos[c]] ?? '';
      const bien = norma(V.get(f)[c], c), antes = norma(S.get(f)[c], c), ahora = norma(crudo, c);
      let t = tipo.get(`${f}|${c}`), res;
      if (t === undefined && c === 'precio' && bien === '1000') { res = ahora === bien ? 'caso dudoso: lo dejó igual' : `caso dudoso: lo cambió a ${ahora || 'vacío'}`; t = 'dudoso en la fuente'; }
      else if (t === undefined) res = ahora === bien ? null : ahora === '' ? 'dato bueno borrado' : 'dato bueno cambiado';
      else if (t === 'precio que falta') res = ahora === '' ? 'bien: lo dejó vacío' : 'valor inventado';
      else if (ahora === bien) res = 'arreglado';
      else if (ahora === antes) res = 'sin arreglar';
      else if (ahora === '') res = 'borró el error sin corregirlo';
      else res = 'corregido con un valor equivocado';
      if (res) det.push({ fila: f, columna: c, tipo: t || 'dato bueno', antes: S.get(f)[c], despues: crudo, resultado: res });
    }
  }
  return { det, nuevas };
}
/* El resumen de codigo/4_resumir.py */
function resumir(det) {
  const err = det.filter(d => !['dato bueno', 'fila buena', 'dudoso en la fuente', 'precio que falta'].includes(d.tipo));
  const falt = det.filter(d => d.tipo === 'precio que falta'), cuenta = (a, r) => a.filter(d => d.resultado === r).length;
  return {
    arreglados: cuenta(err, 'arreglado'), sin_arreglar: cuenta(err, 'sin arreglar'), borrados: cuenta(err, 'borró el error sin corregirlo') + cuenta(err, 'borró la fila con el error'),
    mal: cuenta(err, 'corregido con un valor equivocado'), vacios_bien: cuenta(falt, 'bien: lo dejó vacío'), inventados: cuenta(falt, 'valor inventado'),
    danados: det.filter(d => ['dato bueno', 'fila buena'].includes(d.tipo)).length,
    saboya: (det.find(d => d.tipo === 'dudoso en la fuente') || {}).resultado || '', total: err.length,
  };
}
/* El impacto de codigo/5_impacto.py: promedio de precio por departamento contra el correcto */
const precioNum = v => { const s = String(v ?? '').trim(); if (FLOAT.test(s)) return +s; const d = s.replace(/\D/g, ''); return d ? +d : NaN; };
function promedios(filas, dep, pre) {
  const m = new Map();
  for (const f of filas) { const p = precioNum(f[pre]); if (Number.isNaN(p)) continue; const k = texto(f[dep] ?? ''); const a = m.get(k) || [0, 0]; a[0] += p; a[1]++; m.set(k, a); }
  return new Map([...m].map(([k, [s, n]]) => [k, s / n]));
}
function impacto(verdad, resp) {
  const unicos = []; const vistos = new Set();
  for (const v of verdad) { const k = Object.entries(v).filter(([c]) => !['fila', 'idx', 'copia'].includes(c)).map(([, x]) => x).join('|'); if (!vistos.has(k)) { vistos.add(k); unicos.push(v); } }
  const bien = promedios(unicos, 'departamento', 'precio');
  const pos = Object.fromEntries(resp.cols.map((c, i) => [String(c).trim().toLowerCase(), i]));
  const suyo = promedios(resp.filas, pos.departamento, pos.precio);
  const deps = [...bien.keys()], orden = m => [...deps].sort((a, b) => (m.get(b) ?? -1) - (m.get(a) ?? -1));
  return { deps: deps.map(d => ({ dep: d, bien: bien.get(d), suyo: suyo.get(d), error: suyo.has(d) ? (suyo.get(d) / bien.get(d) - 1) * 100 : null })),
    ordenBien: orden(bien), ordenSuyo: orden(suyo) };
}
if (typeof module !== 'undefined') module.exports = { norma, calificar, resumir, impacto, texto };
