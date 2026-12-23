import test from 'node:test';
import assert from 'node:assert/strict';
import {settingOf,stagingProblems,validatePlan} from './factory-core.mjs';

const sea={id:'bg_north_sea_grey',prompt:'The open North Sea in 1906, seen from low above the water. No ships, no people.'};
const quay={id:'bg_north_sea_quay',prompt:'A wide stone quay in front of the empty North Sea.'};
const yard={id:'bg_german_yard',prompt:'A Kiel shipyard slipway with an unfinished battleship hull.'};
const beat=(background,{actors=[],props=[]}={})=>[{groups:[{id:'G01',beats:[{background,actors,props}]}]}];
const officer={role:'britain'},ship={asset:'prop_dreadnought_ship'};

test('backgrounds are read as open water, ground or a picture with a ship',()=>{
 assert.deepEqual(settingOf(sea),{openWater:true,ship:false});
 assert.deepEqual(settingOf(quay),{openWater:false,ship:false});
 assert.deepEqual(settingOf(yard),{openWater:false,ship:true});
 assert.deepEqual(settingOf({id:'bg_london_dockyard'}),{openWater:false,ship:true});
 assert.deepEqual(settingOf({id:'bg_berlin_1914'}),{openWater:false,ship:false});
});
test('characters never stand on open water',()=>{
 assert.match(stagingProblems(beat(sea.id,{actors:[officer]}),[sea])[0],/beat 1 of G01 would stand on open water/);
 assert.deepEqual(stagingProblems(beat(quay.id,{actors:[officer]}),[quay]),[]);
 assert.deepEqual(stagingProblems(beat(sea.id,{props:[ship]}),[sea]),[]);
});
test('a ship cutout stays off streets and off painted ships',()=>{
 assert.match(stagingProblems(beat('bg_london_dockyard',{props:[ship]}))[0],/float in front of the ship already painted/);
 assert.match(stagingProblems(beat('bg_berlin_1914',{props:[ship]}))[0],/needs an open-water background/);
 for(const asset of ['prop_battleship_blueprint','prop_friendship_medal','prop_phone'])
  assert.deepEqual(stagingProblems(beat('bg_berlin_1914',{props:[{asset}]})),[]);
 assert.deepEqual(stagingProblems(beat('bg_berlin_1914',{props:[{...ship,insert:true}]})),[]);
});
test('a plan with a staging fault is returned to the writer',()=>{
 const b=background=>({background,actors:background===sea.id?[officer]:[],props:[]});
 const d={summary:'Tóm tắt ở đây',assets:[sea],script:{groups:[{id:'G01',vi:'Vì sao lại thế?'}]},scenes:[{groups:[{id:'G01',beats:[b(sea.id),b('b'),b('c')]}]}]};
 assert.throws(()=>validatePlan(d,{minutes:.75}),/open water/);
});
