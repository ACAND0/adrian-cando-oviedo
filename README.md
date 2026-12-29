# Portfolio de Adrián Cando Oviedo

Portfolio estático de ingeniería documental: Documentum, Java, DFCs, JavaFX,
migraciones ECM, integraciones y automatización empresarial.

## Diseño y contenido

El diseño principal es corporativo, con fondos blancos, azul y página
continua. La versión anterior, carbón y dorado, se conserva en `v1.html`.
El contenido presenta un perfil profesional, su especialización y
su trayectoria, sin plantearse como un catálogo de servicios. La portada
presenta nombre, cargo y enlaces directos al trabajo y al contacto profesional.

- El mapa ECM relaciona cuatro áreas de experiencia con trabajo documentado,
  tecnologías y referencias a casos o etapas profesionales.
- Los seis casos de Minsait, Repsol, ADIF, Ferrovial y ACCIONA recogen la
  información de la trayectoria y las aportaciones facilitadas por el autor.
  Minsait destaca el trabajo actual en herramientas internas con JavaFX y DFCs
  para automatización y operativa técnica. No se añaden métricas ni resultados
  no facilitados.
- ADIF cuenta con dos casos diferenciados: la migración del repositorio y el
  desarrollo desde cero de aplicaciones con Java y Spring. Este último detalle
  fue facilitado directamente por el autor; no se infieren métricas ni resultados.
- Las recreaciones de aplicaciones se presentan por separado, como material
  ilustrativo con datos ficticios.
- Se conservan las seis etapas profesionales principales, las tres anteriores,
  la formación académica y las certificaciones.
- Los detalles se amplían con controles nativos `details/summary`.
- La fotografía y su fondo CSS, los colores de los logos, el logotipo completo
  de DFCs y el engranaje de D2-Config se mantienen.

## Archivos

### Perfil corporativo principal

`index.html` presenta el perfil principal inspirado en la composición
de OpenText: blanco, azul, cabecera corporativa y bloques amplios. Enlaza la
versión anterior en `v1.html`, que permite regresar al perfil principal.

- Tres diapositivas de perfil y carruseles independientes de empresas y tecnologías.
- La portada avanza automáticamente cada 6,5 segundos. Empresas y tecnologías
  se desplazan de forma continua en bucle, alineadas con los márgenes del contenido
  y con un degradado hacia blanco en ambos extremos, sin botones de carrusel.
  Las cintas mantienen una velocidad constante, también al pasar el puntero.
  Las empresas aparecen antes de los proyectos: Minsait, NTT DATA y SERBATIC.
  El foco, la interacción táctil o salir de pantalla pausan las cintas. La portada
  también se pausa con el puntero. Se puede recorrer con flechas, Inicio/Fin y gestos; Espacio permite
  pausar desde el teclado. Se respeta la preferencia de movimiento reducido.
  Las copias del bucle quedan ocultas a lectores de pantalla y fuera del foco.
  El hover y el clic de las copias se gestionan desde la cinta, enlazando a la
  misma experiencia que el elemento original también después de cada vuelta.
  Se añaden las repeticiones necesarias para evitar huecos también en pantallas 4K.
- Se incorpora INDRA como «Proyecto · Desarrollo y mantenimiento», con su
  logotipo oficial. No se asignan fechas, tecnologías ni resultados no facilitados.
- Los logos enlazan a la experiencia correspondiente. Se distingue empresa de
  proyecto; las marcas originales mantienen colores y proporciones. Las fuentes
  están documentadas en `assets/companies/SOURCES.md`.
- La fotografía conserva el recorte original y el fondo pizarra en CSS.
- DFCs utiliza `assets/technologies/dfc-light.svg`, con el texto negro, y REST APIs
  conserva su logo negro. Ambos se muestran sobre fondo transparente; la versión
  anterior mantiene el logotipo DFCs original para el fondo oscuro.
- `scripts/build-corporate.cjs` genera el HTML a partir del contenido de
  `v1.html`; ejecutarlo tras actualizar trabajos, trayectoria o formación.
- `css/corporate.css` y `js/corporate.js` definen la presentación y los carruseles.
  Se reutilizan los estilos base y las interacciones del portfolio original.
- `assets/brand/corporate.html`, `assets/og-corporate.png` y
  `assets/favicon-corporate.svg` contienen la identidad de esta alternativa.

Comprobación de contenido conservado, carruseles, navegación, imágenes y móvil:

```sh
node scripts/build-corporate.cjs
node scripts/check-corporate.cjs
```

El perfil principal se publica en
https://acand0.github.io/adrian-cando-oviedo/

La dirección anterior `corporativo.html` redirige al perfil principal y conserva
los parámetros y enlaces a secciones cuando JavaScript está disponible.

### Versión anterior

- `v1.html`: versión carbón y dorado, contenido completo y metadatos propios.
- `css/styles.css`: composición responsive, foco, movimiento reducido e impresión.
- `js/main.js`: mapa accesible, enlaces directos, navegación activa y diálogo de imágenes.
- `assets/optimized/`: versiones WebP dimensionadas; retrato y logos con transparencia y compresión sin pérdida.
- `assets/adrian-cando-cutout.png`, `assets/technologies/` y
  `assets/app-examples/`: originales conservados para futuras exportaciones.
- `scripts/optimize-assets.cjs`: exportación mecánica de versiones responsive,
  sin retoque ni regeneración de imágenes.
- `scripts/check-portfolio.cjs`: comprobaciones de navegador y capturas de escritorio/móvil.
- `assets/og-profile.png`: miniatura de 1200 x 630 para compartir.

## Funcionamiento

Abrir `index.html` o servir la carpeta con un servidor HTTP estático.
No hay framework, compilación ni dependencias de ejecución. Manrope se carga de
Google Fonts y dispone de fuente de respaldo.

La navegación utiliza anclas normales: `#sobre`, `#soluciones`, `#casos`,
`#aplicaciones`, `#experiencia`, `#tecnologias`, `#formacion` y `#contacto`.
Los enlaces anteriores `#inicio` y `#perfil` mantienen compatibilidad con JavaScript.

El mapa admite Tab, flechas, Inicio y Fin. Solo el selector activo forma parte
del recorrido de Tab y cada panel tiene su etiqueta accesible. Las selecciones
se pueden compartir con `#solucion-migrar`, `#solucion-automatizar`,
`#solucion-herramientas` y `#solucion-integrar`.

Los enlaces a casos y etapas abren su detalle correspondiente. El diálogo de
ejemplos se cierra con Escape y devuelve el foco al botón de origen.
Sin JavaScript, los cuatro enfoques y toda la página permanecen disponibles.
La preferencia de movimiento reducido desactiva las transiciones.

No se utiliza un selector de temas ni se leen preferencias antiguas.

## Desarrollo y comprobación

Los scripts requieren Node.js y herramientas de desarrollo externas al sitio:
Playwright para las pruebas y Sharp para exportar imágenes.

```sh
node scripts/optimize-assets.cjs
node scripts/check-portfolio.cjs
node scripts/check-portfolio.cjs https://acand0.github.io/adrian-cando-oviedo/v1.html
```

Se puede indicar un Chrome instalado mediante `CHROME_PATH`. Las capturas de
prueba se guardan en `outputs/portfolio-desktop.png` y
`outputs/portfolio-mobile.png` (no se incluyen en Git).

Las comprobaciones cubren el mapa, teclado, URLs e historial, aperturas de
detalles, diálogo y retorno de foco, nueve anchuras de pantalla, movimiento
reducido, funcionamiento sin JavaScript, IDs y enlaces internos.

El retrato conserva el original de aproximadamente 1,3 MB y utiliza versiones
de 320, 384 y 640 píxeles (aproximadamente 62, 84 y 224 KB).
Los seis logos rasterizados servidos pesan entre 2 y 12 KB por archivo.
Los ejemplos usan miniaturas WebP de 480/960 píxeles y carga diferida; la imagen
original ampliada solo se solicita al abrir el diálogo.

## Publicación

GitHub Pages sirve la raíz de `portfolio-profile`:
https://acand0.github.io/adrian-cando-oviedo/
Un push a esa rama activa el despliegue de Pages.

La miniatura y los favicons se pueden regenerar desde
`assets/brand/artwork.html` mediante `node scripts/build-brand.cjs`.
