// Används av prices.yml: avslutar med 0 om morgondagens priser finns kompletta för alla fyra zoner i data/prices, annars 1.
process.env.TZ = 'Europe/Stockholm';
import { readMonth, DEFAULT_OUT } from './fetch-prices.mjs';
import { ZONES, completeDay, addDays, dateKey } from '../store.js';
const k = addDays(dateKey(new Date()), 1);
const ok = ZONES.every((z) => completeDay(k, readMonth(DEFAULT_OUT, z, k.slice(0, 7))[k.slice(8)]));
console.log(`${k}: ${ok ? 'komplett' : 'saknas'} i alla zoner`);
process.exit(ok ? 0 : 1);
