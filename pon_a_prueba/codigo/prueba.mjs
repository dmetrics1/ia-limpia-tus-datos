// Compara califica.js con codigo/2_calificar.py: para cada resultados/*_N.csv|tsv, el detalle debe ser el mismo.
// Uso, desde proyecto-0: node pon_a_prueba/codigo/prueba.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { calificar, resumir, impacto } = require('./califica.js');
const core = readFileSync('revisor_y_guia/codigo/core.js', 'utf8');
const lector = new Function(core.slice(0, core.indexOf('/* ---------- comparar')) + '; return { leerCsv, tabla };')();
const csv = p => { const t = lector.tabla(lector.leerCsv(readFileSync(p))[0].filas); return t; };
const obj = p => { const t = csv(p); return t.filas.map(f => Object.fromEntries(t.cols.map((c, i) => [c, f[i]]))); };
const R = 'respuestas_no_mostrar_a_la_IA/';
const verdad = obj(R + 'verdad.csv'), sucia = obj(R + 'sucia.csv'), errores = obj(R + 'errores.csv');
let mal = 0;
for (const a of readdirSync('resultados').filter(a => /_\d\.(csv|tsv)$/.test(a))) {
  const { det } = calificar(verdad, sucia, errores, csv('resultados/' + a));
  const py = obj('resultados/' + a.replace(/\.(csv|tsv)$/, '_detalle.csv'));
  const k = d => `${d.fila}|${d.columna}|${d.tipo}|${d.resultado}`;
  const A = new Set(det.map(k)), B = new Set(py.map(k));
  const solo = [...A].filter(x => !B.has(x)), falta = [...B].filter(x => !A.has(x));
  const s = resumir(det), im = impacto(verdad, csv('resultados/' + a));
  const mag = im.deps.find(d => d.dep === 'MAGDALENA');
  console.log(solo.length || falta.length ? 'DISTINTO' : 'igual   ', a.padEnd(28), s.arreglados, s.inventados, s.danados, `Magdalena ${mag.error.toFixed(1)} %`, im.ordenSuyo.join('>') === im.ordenBien.join('>') ? 'orden igual' : 'orden cambia');
  if (solo.length || falta.length) { mal++; console.log('  solo JS:', solo.slice(0, 5), ' solo Python:', falta.slice(0, 5)); }
}
process.exit(mal ? 1 : 0);
