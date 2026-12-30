// Node's tests use the original sources. The browser build substitutes the
// same named collections, populated incrementally by build-areas.mjs.
export {default as westCoast} from '../data/west-coast.json' with {type:'json'};
export {default as westWeather} from '../data/west-weather.json' with {type:'json'};
import gsi from '../data/west-buildings.json' with {type:'json'};
// Only the foundations of the two custom landmarks are needed with the terrain.
export const westBuildings={roofs:gsi.roofs.filter(([,x,z])=>
  x===-801178&&z===143561||x===-801492&&z===143809)};
import westBase from '../data/west-marks.json' with {type:'json'};
import survey from '../data/light-survey.json' with {type:'json'};
export const westMarks=[...westBase,...survey.west];
export {default as setoSurvey} from '../data/seto-fairways.json' with {type:'json'};
export {default as kanmonTransits} from '../data/kanmon-transits.json' with {type:'json'};
export {default as kanmonTerrain} from '../data/kanmon-terrain.json' with {type:'json'};
import moji from '../data/kanmon-city.json' with {type:'json'};
export const kanmonCity={landmarks:moji.landmarks};
export {default as kureTerrain} from '../data/kure-terrain.json' with {type:'json'};
import kure from '../data/kure-city.json' with {type:'json'};
import ondo from '../data/ondo-shore.json' with {type:'json'};
export const kureCity={landmarks:kure.landmarks,ondo};
export {default as depth} from '../data/depth.json' with {type:'json'};
export {default as tide} from '../data/tide.json' with {type:'json'};
export {default as hourly} from '../data/weather-day.json' with {type:'json'};
export {default as anchorages} from '../data/anchorages.json' with {type:'json'};
export const areaPacks={};
import {readFileSync,existsSync} from 'node:fs';
import {worldNames} from './world.js';
const path=id=>new URL('../data/'+id+'.json',import.meta.url);
export const world=Object.fromEntries(worldNames.filter(id=>existsSync(path(id))).map(id=>[id,JSON.parse(readFileSync(path(id),'utf8'))]));
if(world.ryukyu){
  Object.assign(world.ryukyu,JSON.parse(readFileSync(path('ryukyu-aids'),'utf8')));
  const extra=JSON.parse(readFileSync(path('sakura-coast'),'utf8'));
  world.ryukyu.buildings=JSON.parse(readFileSync(path('ryukyu-roofs'),'utf8')).concat(extra.buildings);
  world.ryukyu.sakuraRoads=extra.roads;
  world.ryukyu.sakuraTrees=extra.trees;
}

for(const [id,chart] of Object.entries(world))if(survey[id]?.length)chart.survey=survey[id];
