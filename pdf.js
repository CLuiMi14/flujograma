/* PDF simple, sin librerías: una página con la imagen (JPEG) del flujograma.
   CLPDF.crear(jpeg:Uint8Array, imgAncho, imgAlto, paginaAnchoPx, paginaAltoPx, titulo) -> Uint8Array con el PDF.
   La página mide lo mismo que el flujograma (96 dpi → puntos), con tope de 200 pulgadas del PDF. */
(function (root) {
  'use strict';
  function ascii(s) { var b = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; }
  function hexUtf16(t) { var h = 'FEFF'; for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i).toString(16); h += ('0000' + c).slice(-4); } return '<' + h + '>'; }
  function num(n) { return (Math.round(n * 100) / 100).toString(); }
  function crear(jpeg, wPx, hPx, pagW, pagH, titulo) {
    var k = 0.75, w = pagW * k, h = pagH * k, tope = 14400;
    if (Math.max(w, h) > tope) { var f = tope / Math.max(w, h); w *= f; h *= f; }
    var partes = [], pos = 0, offs = [];
    function add(b) { partes.push(b); pos += b.length; }
    function obj(n, cabecera, flujo) {
      offs[n] = pos;
      add(ascii(n + ' 0 obj\n' + cabecera));
      if (flujo) { add(ascii('\nstream\n')); add(flujo); add(ascii('\nendstream')); }
      add(ascii('\nendobj\n'));
    }
    add(ascii('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + num(w) + ' ' + num(h) + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    obj(4, '<< /Type /XObject /Subtype /Image /Width ' + wPx + ' /Height ' + hPx + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpeg.length + ' >>', jpeg);
    var c = 'q ' + num(w) + ' 0 0 ' + num(h) + ' 0 0 cm /Im0 Do Q';
    obj(5, '<< /Length ' + c.length + ' >>', ascii(c));
    obj(6, '<< /Title ' + hexUtf16(String(titulo || 'Flujograma')) + ' /Producer (Editor de flujogramas LuiLab) >>');
    var xref = pos, x = 'xref\n0 7\n0000000000 65535 f \n';
    for (var i = 1; i <= 6; i++) x += ('0000000000' + offs[i]).slice(-10) + ' 00000 n \n';
    x += 'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    add(ascii(x));
    var out = new Uint8Array(pos), o = 0;
    partes.forEach(function (p) { out.set(p, o); o += p.length; });
    return out;
  }
  /* Varias páginas: cada una {w,h (pt), jpeg, wPx, hPx, x, y, iw, ih (pt, origen abajo-izquierda), pie (texto ASCII opcional)} */
  function paginas(pags, titulo) {
    var partes = [], pos = 0, offs = [];
    function add(b) { partes.push(b); pos += b.length; }
    function obj(n, cabecera, flujo) {
      offs[n] = pos;
      add(ascii(n + ' 0 obj\n' + cabecera));
      if (flujo) { add(ascii('\nstream\n')); add(flujo); add(ascii('\nendstream')); }
      add(ascii('\nendobj\n'));
    }
    var N = pags.length, kids = [];
    for (var i = 0; i < N; i++) kids.push((5 + i * 3) + ' 0 R');
    add(ascii('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'));
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + N + ' >>');
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj(4, '<< /Title ' + hexUtf16(String(titulo || 'Flujograma')) + ' /Producer (Editor de flujogramas LuiLab) >>');
    pags.forEach(function (p, i) {
      var b = 5 + i * 3;
      obj(b, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + num(p.w) + ' ' + num(p.h) + '] /Resources << /XObject << /Im0 ' + (b + 1) + ' 0 R >> /Font << /F1 3 0 R >> >> /Contents ' + (b + 2) + ' 0 R >>');
      obj(b + 1, '<< /Type /XObject /Subtype /Image /Width ' + p.wPx + ' /Height ' + p.hPx + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpeg.length + ' >>', p.jpeg);
      var c = 'q ' + num(p.iw) + ' 0 0 ' + num(p.ih) + ' ' + num(p.x) + ' ' + num(p.y) + ' cm /Im0 Do Q';
      c += ' 0.8 G 0.5 w ' + num(p.x) + ' ' + num(p.y) + ' ' + num(p.iw) + ' ' + num(p.ih) + ' re S';
      if (p.pie) c += ' BT /F1 9 Tf 0.35 g ' + num(p.x) + ' ' + num(Math.max(8, p.y - 14)) + ' Td (' + String(p.pie).replace(/[^\x20-\x7E]/g, '?').replace(/([()\\])/g, '\\$1') + ') Tj ET';
      obj(b + 2, '<< /Length ' + c.length + ' >>', ascii(c));
    });
    var total = 5 + N * 3, xref = pos, x = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var j = 1; j < total; j++) x += ('0000000000' + offs[j]).slice(-10) + ' 00000 n \n';
    x += 'trailer\n<< /Size ' + total + ' /Root 1 0 R /Info 4 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    add(ascii(x));
    var out = new Uint8Array(pos), o = 0;
    partes.forEach(function (q) { out.set(q, o); o += q.length; });
    return out;
  }
  var API = { crear: crear, paginas: paginas };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.CLPDF = API;
})(typeof window !== 'undefined' ? window : globalThis);
