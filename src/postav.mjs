// Zostaví hru do jedného súboru: node postav.mjs   (potrebuje: npm i three esbuild)
import { build } from 'esbuild'; import { readFileSync as r, writeFileSync as w } from 'node:fs';
const o = await build({ entryPoints: ['hra.js'], bundle: true, minify: true, format: 'iife', loader: { '.jpg': 'dataurl' }, write: false, nodePaths: (process.env.NODE_PATH || '').split(';').filter(Boolean), legalComments: 'none', charset: 'utf8' });
const js = o.outputFiles[0].text.replaceAll('</script', '<\\/script');
const h = r('sablona.html', 'utf8').replace('TITUL', () => 'data:image/jpeg;base64,' + r('titul.jpg').toString('base64')).replace('/*HRA*/', () => js);
w('../index.html', h); console.log('index.html', (h.length / 1e6).toFixed(2), 'MB');
