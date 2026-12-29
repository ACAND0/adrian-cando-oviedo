/* Generate the main corporate profile from the preserved professional content. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'v1.html'), 'utf8');
function section(id) {
  const match = source.match(new RegExp('<section[^>]* id="' + id + '"[\\s\\S]*?</section>'));
  if (!match) throw new Error('Missing source section: ' + id);
  return match[0];
}
const portrait = source.match(/<figure class="hero-profile">[\s\S]*?<\/figure>/)[0];
const hero = `<section class="hero corporate-hero" id="sobre" aria-labelledby="hero-title">
  <div class="hero-inner content-width">
    <div class="hero-copy"><p class="hero-name">Adrián Cando Oviedo <span>Senior Documentum Consultant</span></p>
      <div class="hero-carousel" data-carousel data-carousel-kind="hero" aria-label="Áreas destacadas de mi perfil" role="region" aria-roledescription="carrusel">
        <div class="carousel-track hero-track" id="profile-slides" tabindex="0" aria-label="Diapositivas de experiencia; utiliza las flechas del teclado para recorrerlas">
          <div class="hero-slide" data-slide><p class="eyebrow">Ingeniería documental</p><h1 id="hero-title">Documentum.<br>Desarrollo.<br><span>Automatización.</span></h1><p class="hero-intro">Mi experiencia conecta el repositorio documental con las aplicaciones y los procesos de negocio.</p><div class="hero-actions"><a class="button button-primary" href="#casos">Explorar mi trabajo</a><a class="button button-secondary" href="#experiencia">Ver trayectoria</a></div></div>
          <div class="hero-slide" data-slide><p class="eyebrow">Minsait · Grupo Indra</p><h2>Herramientas internas.<br><span>Operativa más sencilla.</span></h2><p class="hero-intro">Desarrollo de aplicaciones con JavaFX y DFCs para facilitar la automatización y la operativa técnica.</p><div class="hero-actions"><a class="button button-primary" href="#caso-minsait">Mi etapa actual</a><a class="button button-secondary" href="#aplicaciones">Ejemplos de interfaces</a></div></div>
          <div class="hero-slide" data-slide><p class="eyebrow">ADIF · NTT DATA</p><h2>Del desarrollo Java<br>a la evolución<br><span>del repositorio.</span></h2><p class="hero-intro">Aplicaciones desde cero con Spring e integración REST. Responsabilidad técnica en la migración de Documentum 7.2 a 22.2.</p><div class="hero-actions"><a class="button button-primary" href="#caso-adif-desarrollo">Desarrollo de aplicaciones</a><a class="button button-secondary" href="#caso-adif">Migración documental</a></div></div>
        </div>
      </div>
    </div>${portrait}
  </div>
  <div class="hero-baseline content-width"><p>OpenText Documentum · Java · JavaFX · Spring · DFCs</p><a href="#contacto">Contacto profesional</a></div>
</section>`;
const companyData = [
  ['minsait', 'Minsait · Grupo Indra', 'Empresa · Etapa actual', 'trayectoria-minsait'],
  ['ntt-data', 'NTT DATA', 'Empresa · Desarrollo y análisis', 'trayectoria-repsol', 'trayectoria-adif-migracion', 'trayectoria-adif-desarrollo'],
  ['serbatic', 'SERBATIC', 'Empresa · Desarrollo', 'trayectoria-ferrovial', 'trayectoria-acciona', 'trayectoria-mapfre'],
  ['indra', 'INDRA', 'Proyecto · Desarrollo y mantenimiento', 'caso-minsait', 'trayectoria-minsait'],
  ['adif', 'ADIF', 'Proyectos · Desarrollo con Java y Spring · Migración Documentum', 'caso-adif', 'caso-adif-desarrollo'],
  ['repsol', 'Repsol', 'Proyecto · Estrategia ECM', 'caso-repsol'],
  ['ferrovial', 'Ferrovial', 'Proyecto · Exportación documental', 'caso-ferrovial'],
  ['acciona', 'ACCIONA', 'Proyecto · Aplicaciones D2', 'caso-acciona'],
  ['mapfre', 'MAPFRE', 'Proyecto · Aplicaciones Java', 'trayectoria-mapfre']
];
function companySlide([id, name, relation, target, ...related]) {
  const caption = relation.split(' · ').join('<br>');
  return `<a class="company-slide" data-slide href="#${target}" data-related-cases="${related.join(' ')}"><span class="company-logo"><img src="assets/companies/${id}.svg" width="180" height="60" alt="${name}" loading="lazy" decoding="async"></span><span class="company-relation">${caption}</span></a>`;
}
const companies = `<section class="companies-section" data-carousel data-auto-rotate aria-labelledby="companies-title" aria-roledescription="carrusel">
  <div class="rail-heading content-width"><div><p class="eyebrow">Un recorrido en entornos empresariales</p><h2 id="companies-title">Empresas y proyectos de mi trayectoria</h2></div></div>
  <div class="company-track carousel-track" id="company-track" tabindex="0" aria-label="Empresas y proyectos; desplázate para ver todos los logos">${companyData.map(companySlide).join('')}</div>
  <p class="rail-note content-width">Etapas en Minsait, NTT DATA y SERBATIC; proyectos para las organizaciones indicadas.</p>
</section>`;
let technologies = section('tecnologias');
technologies = technologies.replace('<section ', '<section data-carousel ')
  .replace('class="section content-width"', 'class="section"')
  .replace('class="technology-heading"', 'class="technology-heading content-width"')
  .replace('class="skill-tags"', 'class="skill-tags content-width"')
  .replace('<div class="skill-grid" aria-label="Tecnologías">', '<div class="skill-grid carousel-track" id="technology-track" tabindex="0" aria-label="Tecnologías; desplázate para ver todos los logos">')
  .replaceAll('<div><span class="skill-art"', '<div class="technology-slide" data-slide><span class="skill-art"')
  .replace('Una base técnica al servicio de la operativa documental.', 'El ecosistema técnico de mi experiencia profesional.')
  .replace('Tecnologías<br>y especialidades.', 'Tecnologías que conectan mi trabajo.');
let html = source.replace(section('sobre'), hero).replace(section('tecnologias'), '');
html = html.replace(/<div class="domain-strip content-width"[\s\S]*?<\/div><\/div>/, companies + '\n' + technologies);
html = html.replace('<body>', '<body class="corporate">');
html = html.replace('>acando<span>.</span></a><nav', '><img class="brand-symbol" src="assets/favicon-corporate.svg?v=document-code-12" width="36" height="36" alt="">acando<span>.</span></a><nav');
html = html.replace(/<p class="eyebrow">\d{2} \/ /g, '<p class="eyebrow">');
html = html.replace(/<span class="case-number">\d+<\/span>/g, '');
html = html.replaceAll('<span class="map-arrow" aria-hidden="true">↗</span>', '');
html = html.replaceAll(/<svg class="icon" aria-hidden="true"><use href="#i-arrow"><\/use><\/svg>/g, '');
html = html.replace('<div class="earlier">', '<div class="earlier" id="etapas-anteriores">');
html = html.replace(/<article>([^<]*<span>2019 — 2020<\/span>[\s\S]*?<h4>MAPFRE · SERBATIC<\/h4>)(<p>[^<]+<\/p>)<\/article>/, '<article id="trayectoria-mapfre">$1<details><summary>Responsabilidades <span aria-hidden="true">+</span></summary><div class="details-body">$2</div></details></article>');
html = html.replace('<link rel="stylesheet" href="css/styles.css">', '<link rel="stylesheet" href="css/styles.css">\n  <link rel="stylesheet" href="css/corporate.css?v=highlight-space-13">');
html = html.replace('<script src="js/main.js" defer></script>', '<script src="js/main.js" defer></script>\n  <script src="js/corporate.js?v=company-cases-9" defer></script>');
html = html.replace('assets/technologies/dfc.svg', 'assets/technologies/dfc-light.svg');
html = html.replace('<title>Adrián Cando Oviedo · Senior Documentum Consultant · Versión anterior</title>', '<title>Adrián Cando Oviedo · Senior Documentum Consultant</title>');
html = html.replaceAll('https://acand0.github.io/adrian-cando-oviedo/v1.html"', 'https://acand0.github.io/adrian-cando-oviedo/"');
html = html.replace('content="#141515"', 'content="#ffffff"');
html = html.replace('href="favicon.ico?v=profile"', 'href="assets/favicon-corporate.svg?v=document-code-12" type="image/svg+xml"').replace('sizes="16x16 32x32 48x48 256x256"', 'sizes="any"');
html = html.replace('assets/apple-touch-icon.png?v=profile', 'assets/apple-touch-corporate.png?v=document-code-12');
html = html.replace(/  <link rel="icon" type="image\/png"[^\n]*\n/g, '');
html = html.replaceAll('assets/og-profile.png', 'assets/og-corporate.png?v=document-code-12').replace('en negro y dorado.', 'en azul y blanco.');
html = html.replace('>Volver al inicio ↑</a>', '>Volver al inicio</a>');
html = html.replace(/<a class="alternative-link"[\s\S]*?<\/a>/g, '');
html = html.replace('<p>© <span data-year>', '<a class="original-link" href="v1.html">Versión anterior</a><p>© <span data-year>');
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('Built the corporate index.html from the content in v1.html.');
