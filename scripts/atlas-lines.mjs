import {itineraries} from '../src/western.js';
import {writeFileSync} from 'node:fs';
// Store a slim projection of existing training tracks. No depth/traffic payloads.
const lines=Object.fromEntries(Object.entries(itineraries).map(([id,r])=>[id,
  r.points.map(([x,y])=>[+x.toFixed(5),+y.toFixed(5)])]));
writeFileSync('data/atlas-lines.json',JSON.stringify(lines));
