// Uso:  node poner-dominio.js https://www.tudominio.com
// Cambia el dominio de ejemplo (https://TU-DOMINIO.com) en canonical, vistas previas,
// datos estructurados, sitemap.xml y robots.txt. Se puede volver a ejecutar si cambias de dominio.
const fs = require('fs');
const path = require('path');

const arg = (process.argv[2] || '').trim().replace(/\/+$/, '');
if (!/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[\w./-]*)?$/i.test(arg)) {
  console.log('Escribe el dominio completo con https, por ejemplo:\n  node poner-dominio.js https://www.tudominio.com');
  process.exit(1);
}

const marker = 'https://TU-DOMINIO.com';
const statePath = path.join(__dirname, '.dominio-actual');
const current = fs.existsSync(statePath) ? fs.readFileSync(statePath, 'utf8').trim() : marker;
let changed = 0;

fs.readdirSync(__dirname)
  .filter((file) => /\.(html|xml|txt)$/i.test(file) && file !== 'LEEME.txt')
  .forEach((file) => {
    const full = path.join(__dirname, file);
    const text = fs.readFileSync(full, 'utf8');
    if (!text.includes(current)) return;
    fs.writeFileSync(full, text.split(current).join(arg));
    changed += 1;
  });

fs.writeFileSync(statePath, arg);
console.log(`Listo: ${changed} archivos ahora usan ${arg}`);
