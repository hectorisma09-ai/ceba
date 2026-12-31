/* Sirve la página y una hoja de Google de mentira, para probar en la computadora. */
const http = require('http'), fs = require('fs'), path = require('path');
const { crearGas } = require('./gas-falso');
const raiz = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
function iniciar(puerto = 8377, claves = { perDueno: 'toro2026' }) {
  const gas = crearGas();
  gas.ctx.instalar();
  Object.entries(claves).forEach(([id, c]) => gas.escribirAMano('personas', id, 'clave', c));
  const estado = { caido: false, lento: 0 };
  const srv = http.createServer((req, res) => {
    if (req.url.startsWith('/api')) {
      let cuerpo = ''; req.on('data', d => cuerpo += d);
      req.on('end', () => { if (estado.caido) { req.socket.destroy(); return; }
        setTimeout(() => { let r; try { r = gas.llamar(JSON.parse(cuerpo)); } catch (e) { r = { ok: false, error: String(e) }; } res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(r)); }, estado.lento); });
      return;
    }
    let ruta = decodeURIComponent(req.url.split('?')[0]); if (ruta === '/') ruta = '/index.html';
    if (ruta === '/config.js') { res.writeHead(200, { 'Content-Type': TIPOS['.js'] }); res.end("window.CEBA_URL='/api';"); return; }
    const archivo = path.join(raiz, ruta);
    if (!archivo.startsWith(raiz) || !fs.existsSync(archivo) || fs.statSync(archivo).isDirectory()) { res.writeHead(404); res.end('no'); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(fs.readFileSync(archivo));
  });
  return new Promise(ok => srv.listen(puerto, () => ok({ srv, gas, estado, url: 'http://localhost:' + puerto })));
}
module.exports = { iniciar };
if (require.main === module) iniciar(+process.argv[2] || 8377).then(x => console.log('Listo en ' + x.url + '  (clave del dueño: toro2026)'));
