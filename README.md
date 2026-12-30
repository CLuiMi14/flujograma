# Editor de flujogramas

PWA de LuiLab (v2.0.0). Dibuja flujogramas con calles, figuras (incluye «Plazo» con calendario), plantillas, alinear y repartir, encabezado y marca de agua al exportar, PDF en hoja grande o en hojas carta, texto con formato y flechas cuyo recorrido se puede editar.

- Datos solo en este navegador (sin nube): varios flujogramas en «Mis flujogramas». Respaldo: botón «i» → Guardar respaldo (`flujograma-respaldo-AAAA-MM-DD-HHMM.json`).
- Abre: `.json` (formato `flujograma-v1`), `.drawio` (diagrams.net, también comprimido) y Mermaid `.mmd`. Exporta PNG, PDF (una página del tamaño del flujograma), SVG y archivo editable.
- Estándar LuiLab: base (`luilab-base.js/css`: PIN opcional, Claro/Oscuro/Auto, hoja «i», avisos), Roboto incluida, firma, mantenimiento y aviso de actualización.
- La versión dentro de Claude (artefacto) no tiene PIN ni hoja «i» de la base y guarda en la cuenta de Claude.

Actualizar: subir el número de caché en `sw.js` (v19). El código principal está en `app.js` (la política CSP de `index.html` no permite scripts en línea). En el artefacto se vuelve a unir todo y no se copia la meta CSP. Pruebas: `node tests/<archivo>.test.js`.
