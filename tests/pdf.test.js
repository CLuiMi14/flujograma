const assert = require('assert'); const P = require('../pdf.js');
const jpeg = new Uint8Array([0xFF, 0xD8, 0xFF, 0xD9]);
const pdf = P.crear(jpeg, 1000, 500, 500, 250, 'Título ñ');
const txt = Buffer.from(pdf).toString('latin1');
assert.ok(txt.startsWith('%PDF-1.4'));
assert.ok(txt.trimEnd().endsWith('%%EOF'));
// la tabla xref apunta a cada objeto
const sx = +/startxref\n(\d+)/.exec(txt)[1];
assert.strictEqual(txt.slice(sx, sx + 4), 'xref');
const offs = [...txt.slice(sx).matchAll(/(\d{10}) 00000 n /g)].map(m => +m[1]);
assert.strictEqual(offs.length, 6);
offs.forEach((o, i) => assert.strictEqual(txt.slice(o, o + (i + 1 + ' 0 obj').length), (i + 1) + ' 0 obj'));
// página = tamaño en puntos (96 dpi → 0,75)
assert.ok(txt.includes('/MediaBox [0 0 375 187.5]'));
// tope de 200 pulgadas
const g = Buffer.from(P.crear(jpeg, 10, 10, 30000, 100, 'x')).toString('latin1');
assert.ok(/MediaBox \[0 0 14400 48\]/.test(g));
console.log('pdf ok');
