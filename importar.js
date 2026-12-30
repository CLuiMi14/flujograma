/* Lectores de otros formatos: Mermaid (.mmd) y draw.io (.drawio / .xml). Los convierten al formato
   «flujograma-v1» y el editor los abre como cualquier otro. Sin librerías; todo en este equipo. */
(function (root) {
  'use strict';
  var NOMBRE_LIMITE = 400;

  function limpiarTexto(t) {
    t = String(t == null ? '' : t).trim();
    if (t.charAt(0) === '"' && t.charAt(t.length - 1) === '"' && t.length > 1) t = t.slice(1, -1);
    t = t.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
      .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
    return t.trim().slice(0, NOMBRE_LIMITE);
  }

  function detectar(txt) {
    var t = String(txt || '').replace(/^\uFEFF/, '').trim();
    if (!t) return 'vacio';
    if (t.charAt(0) === '<' && /<mxfile|<mxGraphModel|<diagram/i.test(t)) return 'drawio';
    if (/^\s*(?:%%[^\n]*\n|\s)*(?:---[\s\S]*?---\s*)?(?:%%[^\n]*\n|\s)*(flowchart|graph)\b/i.test(t) && t.charAt(0) !== '{') return 'mermaid';
    if (/"formato"\s*:\s*"flujograma-respaldo/.test(t)) return 'respaldo';
    return 'json';
  }

  /* ======================= Mermaid ======================= */
  var ABRE = [['((', '))', 'circulo'], ['([', '])', 'estadio'], ['[[', ']]', 'sub'], ['[(', ')]', 'datos'], ['{{', '}}', 'proceso'],
    ['{', '}', 'decision'], ['(', ')', 'proceso'], ['[', ']', 'proceso'], ['>', ']', 'documento']];
  var ID = /^[A-Za-z0-9_\u00C0-\uFFFF]+/;

  function nodoEn(s, p) {
    var rest = s.slice(p), lead = /^\s*/.exec(rest)[0].length, m = ID.exec(rest.slice(lead));
    if (!m) return null;
    var id = m[0], q = p + lead + id.length, r = s.slice(q), shape = null, text = null, i, ab;
    for (i = 0; i < ABRE.length; i++) {
      ab = ABRE[i];
      if (r.indexOf(ab[0]) === 0) {
        var from = ab[0].length, body = r.slice(from), tx;
        var sp = /^\s*/.exec(body)[0].length;
        if (body.charAt(sp) === '"') {
          var cierre = body.indexOf('"', sp + 1);
          if (cierre < 0) return null;
          tx = body.slice(sp + 1, cierre);
          var tras = body.indexOf(ab[1], cierre);
          if (tras < 0) return null;
          q += from + tras + ab[1].length;
        } else {
          var fin = body.indexOf(ab[1]);
          if (fin < 0) return null;
          tx = body.slice(0, fin);
          q += from + fin + ab[1].length;
        }
        if (ab[0] === '[') tx = tx.replace(/^[\/\\]|[\/\\]$/g, '');
        shape = ab[2]; text = limpiarTexto(tx);
        break;
      }
    }
    return { id: id, shape: shape, text: text, end: q };
  }

  var LINK_TXT = /^(<?)(--|==|-\.)\s([^>|]*?)\s(-->|---|==>|===|\.->|\.-)/;
  var LINK = /^(<?)(-{2,}>|-{2,}|={2,}>|={2,}|-\.+->|-\.+-)(?:\s*\|([^|]*)\|)?/;
  function enlaceEn(s, p) {
    var r = s.slice(p), lead = /^\s*/.exec(r)[0].length, x = r.slice(lead), m = LINK_TXT.exec(x), flecha, punt, label = '', ini = '', len;
    if (m) { ini = m[1]; label = limpiarTexto(m[3]); flecha = m[4]; punt = m[2] === '-.' || /\./.test(m[4]); len = m[0].length; }
    else {
      m = LINK.exec(x);
      if (!m) return null;
      ini = m[1]; flecha = m[2]; punt = /\./.test(flecha); label = m[3] ? limpiarTexto(m[3]) : ''; len = m[0].length;
    }
    return { end: p + lead + len, texto: label, linea: punt ? 'punteada' : 'continua',
      flechas: /\>$/.test(flecha) ? (ini ? 'ambas' : 'fin') : 'ninguna' };
  }

  function mermaid(txt) {
    var t = String(txt || '').replace(/^\uFEFF/, '').replace(/^\s*---[\s\S]*?---\s*/, '');
    var sentencias = [];
    t.split(/\r?\n/).forEach(function (l) {
      l = l.replace(/%%.*$/, '');
      l.split(/;(?=(?:[^"]*"[^"]*")*[^"]*$)/).forEach(function (x) { x = x.trim(); if (x) sentencias.push(x); });
    });
    var cab = sentencias.shift() || '', mc = /^(flowchart|graph)\s*([A-Za-z]{2})?/i.exec(cab);
    if (!mc) throw new Error('No es un diagrama Mermaid de tipo flowchart o graph.');
    var dir = (mc[2] || 'TD').toUpperCase(), horizontal = dir === 'LR' || dir === 'RL';
    var nodos = {}, orden = [], enlaces = [], calles = [], pila = [];
    function nodo(n) {
      var o = nodos[n.id];
      if (!o) { o = nodos[n.id] = { id: n.id, text: null, shape: null, lane: null }; orden.push(o); }
      if (n.shape && !o.shape) o.shape = n.shape;
      if (n.text != null && o.text == null) o.text = n.text;
      if (pila.length && !o.lane) o.lane = pila[pila.length - 1];
      return o;
    }
    function leerGrupo(s, p) {
      var g = [], n = nodoEn(s, p);
      if (!n) return null;
      g.push(nodo(n)); p = n.end;
      for (;;) {
        var m = /^\s*&\s*/.exec(s.slice(p));
        if (!m) break;
        var n2 = nodoEn(s, p + m[0].length);
        if (!n2) break;
        g.push(nodo(n2)); p = n2.end;
      }
      return { g: g, end: p };
    }
    sentencias.forEach(function (st) {
      var m;
      if ((m = /^subgraph\s+(.*)$/i.exec(st))) {
        var rest = m[1].trim(), id, nombre, mm = /^([^\s\[]+)\s*\[(.*)\]\s*$/.exec(rest);
        if (mm) { id = mm[1]; nombre = limpiarTexto(mm[2]); } else { nombre = limpiarTexto(rest); id = rest.replace(/\W+/g, '_') || 'c' + (calles.length + 1); }
        var c = { id: 'c' + (calles.length + 1), nombre: nombre || id };
        calles.push(c); pila.push(c.id); return;
      }
      if (/^end$/i.test(st)) { pila.pop(); return; }
      if (/^(direction|classDef|class|style|linkStyle|click|accTitle|accDescr|title)\b/i.test(st)) return;
      var a = leerGrupo(st, 0);
      if (!a) return;
      var p = a.end, prev = a.g;
      for (;;) {
        var l = enlaceEn(st, p);
        if (!l) break;
        var b = leerGrupo(st, l.end);
        if (!b) break;
        prev.forEach(function (x) { b.g.forEach(function (y) { enlaces.push({ de: x.id, a: y.id, texto: l.texto, linea: l.linea, flechas: l.flechas }); }); });
        prev = b.g; p = b.end;
      }
    });
    if (!orden.length) throw new Error('No encontré figuras en el diagrama Mermaid.');
    /* capas: se ignoran las vueltas atrás (ciclos) para ordenar el flujo */
    var salida = {}, entra = {}, i;
    orden.forEach(function (n) { salida[n.id] = []; entra[n.id] = 0; });
    enlaces.forEach(function (e, k) { salida[e.de].push(k); entra[e.a]++; });
    var estado = {}, atras = {};
    function dfs(u) {
      estado[u] = 1;
      salida[u].forEach(function (k) { var v = enlaces[k].a; if (estado[v] === 1) atras[k] = true; else if (!estado[v]) dfs(v); });
      estado[u] = 2;
    }
    orden.filter(function (n) { return !entra[n.id]; }).concat(orden).forEach(function (n) { if (!estado[n.id]) dfs(n.id); });
    var capa = {}, grado = {};
    orden.forEach(function (n) { capa[n.id] = 0; grado[n.id] = 0; });
    enlaces.forEach(function (e, k) { if (!atras[k]) grado[e.a]++; });
    var cola = orden.filter(function (n) { return !grado[n.id]; }).map(function (n) { return n.id; }), h = 0;
    while (h < cola.length) {
      var u = cola[h++];
      salida[u].forEach(function (k) {
        if (atras[k]) return;
        var v = enlaces[k].a;
        capa[v] = Math.max(capa[v], capa[u] + 1);
        if (--grado[v] === 0) cola.push(v);
      });
    }
    var haySub = calles.length > 0, sinCalle = orden.some(function (n) { return !n.lane; });
    if (haySub && sinCalle) calles.push({ id: 'c' + (calles.length + 1), nombre: 'Otras' });
    var otras = haySub && sinCalle ? calles[calles.length - 1].id : null;
    var pos = {}, cuenta = {}, maxPila = {};
    orden.forEach(function (n) {
      var lane = n.lane || otras || '_', key = lane + '|' + capa[n.id];
      pos[n.id] = cuenta[key] = (cuenta[key] == null ? 0 : cuenta[key] + 1);
      maxPila[lane] = Math.max(maxPila[lane] || 0, pos[n.id] + 1);
    });
    var figuras = orden.map(function (n) {
      var tipo = 'proceso', ent = 0;
      enlaces.forEach(function (e) { if (e.a === n.id) ent++; });
      var sal = salida[n.id].length;
      if (n.shape === 'decision') tipo = 'decision';
      else if (n.shape === 'estadio' || n.shape === 'circulo') tipo = !ent ? 'inicio' : !sal ? 'fin' : 'proceso';
      else if (n.shape === 'sub') tipo = 'subproceso';
      else if (n.shape === 'datos') tipo = 'datos';
      else if (n.shape === 'documento') tipo = 'documento';
      var lane = n.lane || otras || null, f = { id: n.id, tipo: tipo, texto: n.text != null ? n.text : n.id, paso: capa[n.id] + 1 };
      if (lane) { f.calle = lane; if (maxPila[lane] > 1) f.fila = pos[n.id] + 1; } else f.fila = pos[n.id] + 1;
      return f;
    });
    return { formato: 'flujograma-v1', titulo: 'Importado de Mermaid', orientacion: horizontal ? 'horizontal' : 'vertical',
      calles: calles, figuras: figuras, conexiones: enlaces };
  }

  /* ======================= draw.io ======================= */
  function b64bytes(b) { var s = root.atob(b.replace(/\s+/g, '')), u = new Uint8Array(s.length), i; for (i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function inflar(b64) {
    if (typeof root.DecompressionStream !== 'function') return Promise.reject(new Error('Este navegador no puede abrir un draw.io comprimido. En draw.io usa Archivo → Propiedades → desmarca «Comprimido» y vuelve a guardar.'));
    var ds = new root.DecompressionStream('deflate-raw');
    var rs = new root.Response(new root.Blob([b64bytes(b64)]).stream().pipeThrough(ds));
    return rs.text().then(function (t) { try { return decodeURIComponent(t); } catch (e) { return t; } });
  }
  function textoHtml(v, esHtml) {
    if (v == null) return '';
    var t = String(v);
    if (esHtml || /<[a-z\/][^>]*>/i.test(t)) {
      t = t.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|p|li|h\d)>/gi, '\n').replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
    }
    return t.replace(/\n{2,}/g, '\n').trim().slice(0, NOMBRE_LIMITE);
  }
  function modeloDrawio(txt) {
    var parse = function (x) { return new root.DOMParser().parseFromString(x, 'text/xml'); };
    var doc = parse(txt);
    if (doc.getElementsByTagName('parsererror').length) return Promise.reject(new Error('El archivo draw.io no es un XML válido.'));
    var model = doc.getElementsByTagName('mxGraphModel')[0], titulo = 'Importado de draw.io';
    var dg = doc.getElementsByTagName('diagram')[0];
    if (dg && dg.getAttribute('name')) titulo = dg.getAttribute('name').slice(0, 120);
    if (model) return Promise.resolve({ model: model, titulo: titulo });
    if (!dg || !dg.textContent.trim()) return Promise.reject(new Error('No encontré un diagrama dentro del archivo draw.io.'));
    return inflar(dg.textContent.trim()).then(function (x) {
      var d2 = parse(x), m = d2.getElementsByTagName('mxGraphModel')[0];
      if (!m) throw new Error('No pude leer el diagrama comprimido de draw.io.');
      return { model: m, titulo: titulo };
    });
  }
  function drawio(txt) {
    return modeloDrawio(txt).then(function (r) {
      var root_ = r.model.getElementsByTagName('root')[0], cells = {}, lista = [];
      if (!root_) throw new Error('El diagrama de draw.io está vacío.');
      Array.prototype.forEach.call(root_.children, function (el) {
        var tag = el.tagName, c, cel = el;
        if (tag === 'object' || tag === 'UserObject') { cel = el.getElementsByTagName('mxCell')[0]; if (!cel) return; }
        else if (tag !== 'mxCell') return;
        var g = cel.getElementsByTagName('mxGeometry')[0];
        c = { id: el.getAttribute('id') || cel.getAttribute('id'), parent: cel.getAttribute('parent'),
          value: tag === 'mxCell' ? cel.getAttribute('value') : (el.getAttribute('label') || el.getAttribute('value')),
          style: cel.getAttribute('style') || '', vertex: cel.getAttribute('vertex') === '1', edge: cel.getAttribute('edge') === '1',
          source: cel.getAttribute('source'), target: cel.getAttribute('target'),
          g: g ? { x: +g.getAttribute('x') || 0, y: +g.getAttribute('y') || 0, w: +g.getAttribute('width') || 0, h: +g.getAttribute('height') || 0 } : null };
        cells[c.id] = c; lista.push(c);
      });
      function abs(c) {
        var x = c.g ? c.g.x : 0, y = c.g ? c.g.y : 0, p = cells[c.parent], n = 0;
        while (p && n++ < 20) { if (p.g) { x += p.g.x; y += p.g.y; } p = cells[p.parent]; }
        return { x: x, y: y, w: c.g ? c.g.w : 0, h: c.g ? c.g.h : 0 };
      }
      var esCalle = function (c) { return c.vertex && /swimlane|(^|;)pool(;|$)|shape=pool/i.test(c.style); };
      var calleCells = lista.filter(esCalle), contenedor = {};
      calleCells.forEach(function (c) { var p = cells[c.parent]; while (p) { if (esCalle(p)) contenedor[p.id] = true; p = cells[p.parent]; } });
      var hojas = calleCells.filter(function (c) { return !contenedor[c.id]; });
      var filas = hojas.length ? hojas.some(function (c) { return /horizontal=0/.test(c.style); }) : true;
      hojas.forEach(function (c) { c.A = abs(c); });
      hojas.sort(function (a, b) { return filas ? a.A.y - b.A.y : a.A.x - b.A.x; });
      var figs = lista.filter(function (c) { return c.vertex && !esCalle(c) && c.g && c.g.w > 0 && !/(^|;)group(;|$)/.test(c.style); });
      var ids = {}; figs.forEach(function (c) { ids[c.id] = c; });
      var aristas = lista.filter(function (c) { return c.edge && ids[c.source] && ids[c.target]; });
      var ent = {}, sal = {};
      aristas.forEach(function (e) { sal[e.source] = (sal[e.source] || 0) + 1; ent[e.target] = (ent[e.target] || 0) + 1; });
      figs.forEach(function (c) { c.A = abs(c); c.cx = c.A.x + c.A.w / 2; c.cy = c.A.y + c.A.h / 2; });
      var minL = Infinity, minT = Infinity;
      (hojas.length ? hojas : figs).forEach(function (c) { minL = Math.min(minL, c.A.x); minT = Math.min(minT, c.A.y); });
      if (!isFinite(minL)) { minL = 0; minT = 0; }
      function laneDe(c) {
        var p = cells[c.parent], n = 0;
        while (p && n++ < 20) { if (hojas.indexOf(p) >= 0) return p; p = cells[p.parent]; }
        for (var i = 0; i < hojas.length; i++) { var a = hojas[i].A; if (c.cx >= a.x && c.cx <= a.x + a.w && c.cy >= a.y && c.cy <= a.y + a.h) return hojas[i]; }
        return null;
      }
      var HW = 112, HH = 56;
      var calles = hojas.map(function (c, i) {
        return { id: 'c' + (i + 1), nombre: textoHtml(c.value, true) || 'Calle ' + (i + 1), alto: Math.round(filas ? c.A.h : c.A.w), _c: c };
      });
      var figuras = figs.map(function (c) {
        var st = c.style, tipo = 'proceso';
        if (/rhombus|flowchart\.decision/.test(st)) tipo = 'decision';
        else if (/ellipse|terminator|flowchart\.start|flowchart\.end/.test(st)) tipo = !ent[c.id] ? 'inicio' : !sal[c.id] ? 'fin' : 'proceso';
        else if (/delay/.test(st)) tipo = 'plazo';
        else if (/shape=document|flowchart\.document/.test(st)) tipo = 'documento';
        else if (/cylinder|database|stored_data/.test(st)) tipo = 'datos';
        else if (/shape=process|predefined/.test(st)) tipo = 'subproceso';
        else if (/(^|;)text(;|$)/.test(st) || /shape=text/.test(st)) tipo = 'texto';
        var f = { id: c.id, tipo: tipo, texto: textoHtml(c.value, /html=1/.test(st)) };
        if (c.A.w > 60) f.ancho = Math.min(500, Math.round(c.A.w));
        var ln = hojas.length ? (laneDe(c) || hojas[0]) : null;
        if (ln) {
          var lc = calles.filter(function (k) { return k._c === ln; })[0], A = ln.A;
          f.calle = lc.id;
          if (filas) { f.x = Math.round(c.cx - minL + HW + 24); f.y = Math.max(10, Math.round(c.cy - A.y)); }
          else { f.x = Math.max(10, Math.round(c.cx - A.x)); f.y = Math.round(c.cy - minT + HH + 24); }
        } else { f.x = Math.round(c.cx - minL + 60); f.y = Math.round(c.cy - minT + 60); }
        return f;
      });
      var conex = aristas.map(function (e) {
        var st = e.style, endNone = /endArrow=none/.test(st), startOn = /startArrow=(?!none)\w+/.test(st), a = e.source, b = e.target, fl = 'fin';
        if (endNone && startOn) { a = e.target; b = e.source; } else if (endNone) fl = 'ninguna'; else if (startOn) fl = 'ambas';
        return { id: e.id, de: a, a: b, texto: textoHtml(e.value, /html=1/.test(st)), linea: /dashed=1/.test(st) ? 'punteada' : 'continua', flechas: fl };
      });
      if (!figuras.length) throw new Error('No encontré figuras en el archivo draw.io.');
      calles.forEach(function (k) { delete k._c; });
      return { formato: 'flujograma-v1', titulo: r.titulo, orientacion: hojas.length && !filas ? 'vertical' : 'horizontal',
        calles: calles, figuras: figuras, conexiones: conex };
    });
  }

  var API = { detectar: detectar, mermaid: mermaid, drawio: drawio };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CLImportar = API;
})(typeof window !== 'undefined' ? window : globalThis);
