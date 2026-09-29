import { writeFileSync } from 'node:fs';
import { renderTokensCss } from '../src/tokens.js';

const destino = new URL('../tokens.css', import.meta.url);
writeFileSync(destino, renderTokensCss());
console.log(`tokens.css gerado em ${destino.pathname}`);
