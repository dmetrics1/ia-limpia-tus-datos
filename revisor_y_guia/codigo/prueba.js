// Pruebas del revisor (core.js) sin navegador. Uso, desde esta carpeta: node prueba.js
// Reemplaza la prueba anterior, que dependía de jsdom y de rutas de otra máquina.
const fs = require('fs'), assert = require('assert');
const core = fs.readFileSync(__dirname + '/core.js', 'utf8');
const L = new Function(core + '; return { comparar, leerCsv, tabla, numero, fechas };')();
const t = (a, b) => (L.comparar(a, b) || { t: 'igual' }).t;
const casos = [
  ['00123', '0123', 'cambio'], ['05001', '5001', 'cambio'], ['1000000000', '1000000001', 'cambio'], ['123', '123', 'igual'],
  ['9218', '92180', 'cambio'], ['9218', '9218.0', 'igual'], ['$9.218', '9218', 'forma'], ['8.980', '8980', 'cambio'], ['8.980', '8.98', 'cambio'],
  ['16/04/2018', '2018-04-16', 'forma'], ['03/04/2018', '2018-04-03', 'cambio'], ['2081-03-02', '2018-03-02', 'cambio'],
  ['2018-04-16 10:00', '2018-04-16 16:00', 'cambio'], ['2018-04-16 10:00', '2018-04-16', 'cambio'], ['2018-04-16 10:00', '2018-04-16 10:00:00', 'forma'],
  ['Santa Marta', 'SANTA MARTA', 'forma'], ['Ciénaga', 'Cienaga', 'forma'], ['', '7900', 'lleno'], ['7900', '', 'borro'], ['nan', '', 'igual'],
];
let n = 0;
for (const [a, b, esp] of casos) { assert.strictEqual(t(a, b), esp, `${a} → ${b}: esperaba ${esp}, salió ${t(a, b)}`); n++; }
// lectura de un CSV real del proyecto
const s = L.tabla(L.leerCsv(fs.readFileSync(__dirname + '/../../respuestas_no_mostrar_a_la_IA/sucia.csv'))[0].filas);
assert.strictEqual(s.filas.length, 209); assert.ok(s.cols.includes('fila') && s.cols.includes('precio'));
console.log(`ok: ${n} comparaciones y la lectura de sucia.csv (${s.filas.length} registros, ${s.cols.length} columnas)`);
