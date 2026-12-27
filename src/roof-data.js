// Local tests and tools provide the same payloads synchronously. The public
// bundle substitutes a small index of files with integrity hashes.
import {compileRoofs} from '../build-roofs.mjs';
const tiles=new Map();
export function tilesFor(kind){
  if(!tiles.has(kind))tiles.set(kind,compileRoofs(kind).tiles);
  return tiles.get(kind);
}
