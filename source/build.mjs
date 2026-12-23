// Bundles source/src into the single file the site serves: ../index.html
import { build, transform } from 'esbuild'; import fs from 'fs'; import { fileURLToPath } from 'url';
const at = p => fileURLToPath(new URL(p, import.meta.url));
const js = (await build({ entryPoints: [at('src/main.js')], bundle: true, minify: true, format: 'iife', target: 'es2020', write: false, charset: 'utf8' })).outputFiles[0].text.trim().replace(/<\/script/g, '<\\/script');
const css = (await transform(fs.readFileSync(at('src/style.css'), 'utf8'), { loader: 'css', minify: true, charset: 'utf8' })).code.trim();
const out = fs.readFileSync(at('src/page.html'), 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
fs.writeFileSync(at('../index.html'), out); console.log('index.html', (Buffer.byteLength(out) / 1024).toFixed(1) + ' KB');
