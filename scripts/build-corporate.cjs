/* Keep the alternative's professional content in sync with the original portfolio. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
function section(id) {
  const match = source.match(new RegExp('<section[^>]* id="' + id + '"[\\s\\S]*?</section>'));
  if (!match) throw new Error('Missing source section: ' + id);
  return match[0];
}
const portrait = source.match(/<figure class="hero-profile">[\s\S]*?<\/figure>/)[0];
function controls(id, label) {
  return `<div class="carousel-controls" data-carousel-controls><button type="button" data-prev aria-controls="${id}" aria-label="${label}: anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg></button><span data-carousel-status aria-live="polite" aria-atomic="true"></span><button type="button" data-next aria-controls="${id}" aria-label="${label}: siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6"/></svg></button></div>`;
}
const hero = `<section class="hero corporate-hero" id="sobre" aria-labelledby="hero-title">
  <div class="hero-inner content-width">
    <div class="hero-copy"><p class="hero-name">Adrián Cando Oviedo <span>Senior Documentum Consultant</span></p>
      <div class="hero-carousel" data-carousel data-carousel-kind="hero" aria-label="Áreas destacadas de mi perfil" role="region" aria-roledescription="carrusel">
        <div class="carousel-track hero-track" id="profile-slides" tabindex="0" aria-label="Diapositivas de experiencia; utiliza las flechas del teclado para recorrerlas">
          <div class="hero-slide" data-slide><p class="eyebrow">Ingeniería documental</p><h1 id="hero-title">Documentum.<br>Desarrollo.<br><span>Automatización.</span></h1><p class="hero-intro">Mi experiencia conecta el repositorio documental con las aplicaciones y los procesos de negocio.</p><div class="hero-actions"><a class="button button-primary" href="#casos">Explorar mi trabajo</a><a class="button button-secondary" href="#experiencia">Ver trayectoria</a></div></div>
          <div class="hero-slide" data-slide><p class="eyebrow">Minsait · Grupo Indra</p><h2>Herramientas internas.<br><span>Operativa más sencilla.</span></h2><p class="hero-intro">Desarrollo de aplicaciones con JavaFX y DFCs para facilitar la automatización y la operativa técnica.</p><div class="hero-actions"><a class="button button-primary" href="#caso-minsait">Mi etapa actual</a><a class="button button-secondary" href="#aplicaciones">Ejemplos de interfaces</a></div></div>
          <div class="hero-slide" data-slide><p class="eyebrow">ADIF · NTT DATA</p><h2>Del desarrollo Java<br>a la evolución<br><span>del repositorio.</span></h2><p class="hero-intro">Aplicaciones desde cero con Spring e integración REST. Responsabilidad técnica en la migración de Documentum 7.2 a 22.2.</p><div class="hero-actions"><a class="button button-primary" href="#caso-adif-desarrollo">Desarrollo de aplicaciones</a><a class="button button-secondary" href="#caso-adif">Migración documental</a></div></div>
        </div>${controls('profile-slides', 'Perfil')}
      </div>
    </div>${portrait}
  </div>
  <div class="hero-baseline content-width"><p>OpenText Documentum · Java · JavaFX · Spring · DFCs</p><a href="#contacto">Contacto profesional</a></div>
</section>`;
const companyData = [
  ['minsait', 'Minsait · Grupo Indra', 'Empresa · Etapa actual', 'trayectoria-minsait'],
  ['ntt-data', 'NTT DATA', 'Empresa · Desarrollo y análisis', 'trayectoria-adif-desarrollo'],
  ['serbatic', 'SERBATIC', 'Empresa · Desarrollo', 'trayectoria-ferrovial'],
  ['repsol', 'Repsol', 'Proyecto · Estrategia ECM', 'caso-repsol'],
  ['ferrovial', 'Ferrovial', 'Proyecto · Exportación documental', 'caso-ferrovial'],
  ['acciona', 'ACCIONA', 'Proyecto · Aplicaciones D2', 'caso-acciona'],
  ['mapfre', 'MAPFRE', 'Proyecto · Aplicaciones Java', 'etapas-anteriores']
];
const companies = `<section class="companies-section content-width" data-carousel data-auto-rotate aria-labelledby="companies-title" aria-roledescription="carrusel">
  <div class="rail-heading"><div><p class="eyebrow">Un recorrido en entornos empresariales</p><h2 id="companies-title">Empresas y proyectos de mi trayectoria</h2></div>${controls('company-track', 'Empresas')}</div>
  <div class="company-track carousel-track" id="company-track" tabindex="0" aria-label="Empresas y proyectos; desplázate para ver todos los logos">${companyData.map(([id, name, relation, target]) => `<a class="company-slide" data-slide href="#${target}"><span class="company-logo"><img src="assets/companies/${id}.svg" width="180" height="60" alt="${name}" loading="lazy" decoding="async"></span><span class="company-relation">${relation}</span></a>`).join('')}</div>
  <div class="rail-footer"><p class="rail-note">Etapas en Minsait, NTT DATA y SERBATIC; proyectos para las organizaciones indicadas.</p><button class="carousel-rotation" data-rotation type="button" aria-controls="company-track">Pausar movimiento</button></div>
</section>`;
let technologies = section('tecnologias');
technologies = technologies.replace('<section ', '<section data-carousel ')
  .replace('<div class="skill-grid" aria-label="Tecnologías">', '<div class="skill-grid carousel-track" id="technology-track" tabindex="0" aria-label="Tecnologías; desplázate para ver todos los logos">')
  .replaceAll('<div><span class="skill-art"', '<div class="technology-slide" data-slide><span class="skill-art"')
  .replace('Una base técnica al servicio de la operativa documental.', 'El ecosistema técnico de mi experiencia profesional.')
  .replace('        <div class="skill-grid', controls('technology-track', 'Tecnologías') + '<div class="skill-grid')
  .replace('Tecnologías<br>y especialidades.', 'Tecnologías que conectan mi trabajo.');
let html = source.replace(section('sobre'), hero).replace(section('tecnologias'), '');
html = html.replace(/<div class="domain-strip content-width"[\s\S]*?<\/div><\/div>/, companies + '\n' + technologies);
html = html.replace('<body>', '<body class="corporate"><div class="utility-bar"><div class="content-width"><span>Adrián Cando Oviedo · Portfolio profesional</span><a href="index.html">Ver versión original</a></div></div>');
html = html.replace('>acando<span>.</span></a><nav', '><span class="brand-symbol" aria-hidden="true">ac</span>acando<span>.</span></a><nav');
html = html.replace(/<p class="eyebrow">\d{2} \/ /g, '<p class="eyebrow">');
html = html.replace(/<span class="case-number">\d+<\/span>/g, '');
html = html.replaceAll('<span class="map-arrow" aria-hidden="true">↗</span>', '');
html = html.replaceAll(/<svg class="icon" aria-hidden="true"><use href="#i-arrow"><\/use><\/svg>/g, '');
html = html.replace('<div class="earlier">', '<div class="earlier" id="etapas-anteriores">');
html = html.replace('<link rel="stylesheet" href="css/styles.css">', '<link rel="stylesheet" href="css/styles.css">\n  <link rel="stylesheet" href="css/corporate.css">');
html = html.replace('<script src="js/main.js" defer></script>', '<script src="js/main.js" defer></script>\n  <script src="js/corporate.js" defer></script>');
html = html.replace('<title>Adrián Cando Oviedo · Senior Documentum Consultant</title>', '<title>Adrián Cando Oviedo · Senior Documentum Consultant · Versión corporativa</title>');
html = html.replaceAll('https://acand0.github.io/adrian-cando-oviedo/"', 'https://acand0.github.io/adrian-cando-oviedo/corporativo.html"');
html = html.replace('content="#141515"', 'content="#ffffff"');
html = html.replace('href="favicon.ico?v=profile"', 'href="assets/favicon-corporate.svg" type="image/svg+xml"').replace('sizes="16x16 32x32 48x48 256x256"', 'sizes="any"');
html = html.replace(/  <link rel="icon" type="image\/png"[^\n]*\n/g, '');
html = html.replaceAll('assets/og-profile.png', 'assets/og-corporate.png').replace('en negro y dorado.', 'en azul y blanco.');
html = html.replace('>Volver al inicio ↑</a>', '>Volver al inicio</a>');
html = html.replace(/<a class="alternative-link"[\s\S]*?<\/a>/g, '');
html = html.replace('<p>© <span data-year>', '<a class="original-link" href="index.html">Versión original</a><p>© <span data-year>');
fs.writeFileSync(path.join(root, 'corporativo.html'), html);
console.log('Built corporativo.html from the portfolio content.');
