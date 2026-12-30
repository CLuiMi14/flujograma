const assert = require('assert'); const I = require('../importar.js');
assert.strictEqual(I.detectar('flowchart TD\nA-->B'), 'mermaid');
assert.strictEqual(I.detectar('%% nota\ngraph LR\nA-->B'), 'mermaid');
assert.strictEqual(I.detectar('<mxfile><diagram/></mxfile>'), 'drawio');
assert.strictEqual(I.detectar('{"formato":"flujograma-v1","figuras":[]}'), 'json');
assert.strictEqual(I.detectar('{"formato":"flujograma-respaldo-v1","flujos":[]}'), 'respaldo');
const r = I.mermaid(`flowchart LR
  subgraph S[Solicitante]
    A([Inicio]) --> B[Completar]
  end
  subgraph J[Jefatura]
    C{¿Aprueba?}
  end
  B --> C
  C -->|Sí| D[(Registrar)]
  C -- No --> B
  D -.-> E([Fin])`);
assert.strictEqual(r.orientacion, 'horizontal');
assert.deepStrictEqual(r.calles.slice(0, 2).map(c => c.nombre), ['Solicitante', 'Jefatura']);
const t = Object.fromEntries(r.figuras.map(f => [f.id, f.tipo]));
assert.deepStrictEqual(t, { A: 'inicio', B: 'proceso', C: 'decision', D: 'datos', E: 'fin' });
assert.strictEqual(r.conexiones.length, 5);
assert.ok(r.conexiones.some(c => c.de === 'C' && c.a === 'D' && c.texto === 'Sí'));
assert.ok(r.conexiones.some(c => c.de === 'C' && c.a === 'B' && c.texto === 'No'));
assert.ok(r.conexiones.some(c => c.de === 'D' && c.a === 'E' && c.linea === 'punteada'));
// la vuelta atrás (C→B) no rompe el orden de pasos
const p = Object.fromEntries(r.figuras.map(f => [f.id, f.paso]));
assert.ok(p.A < p.B && p.B < p.C && p.C < p.D && p.D < p.E);
assert.throws(() => I.mermaid('sequenceDiagram\nA->>B: hola'), /Mermaid/);
// varios en una línea y flecha doble
const m2 = I.mermaid('graph TD\nA & B --> C\nC <--> D');
assert.strictEqual(m2.conexiones.length, 3);
assert.strictEqual(m2.conexiones[2].flechas, 'ambas');
console.log('importar ok');
