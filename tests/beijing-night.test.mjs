import assert from 'node:assert/strict';
import test from 'node:test';
import { TRACK, setTrack, projectTrack } from '../src/engine.js';
import { cornerMarkers, roadsideLamps, sceneryPlacements } from '../src/renderer.js';
import { cityLandmarkPlacements } from '../src/city-scenery.js';
import { beijingFixtures, addBeijingBoulevard } from '../src/beijing-boulevard.js';
import { beijingLightField } from '../src/beijing-night.js';

test.afterEach(()=>setTrack('coast'));

test('Beijing lanterns follow the verge, clear the arrows and give way to stadium banks',()=>{
  setTrack('coast-beijing');
  const markers=cornerMarkers(), lights=beijingFixtures(roadsideLamps(),markers);
  const silk=lights.filter(p=>p.kind==='silk');
  assert.ok(silk.length>=70);
  assert.ok(lights.some(p=>p.kind==='stadium'));
  for(const {x,z,q} of silk){
    assert.ok(projectTrack(x,z).distance >= TRACK.roadWidth/2+14);
    assert.ok(markers.every(m=>Math.hypot(m.x-q.x,m.y-q.y)>=42));
    assert.ok(q.s<TRACK.stadium.start-250 || q.s>TRACK.stadium.end+250);
  }
});

test('Beijing decorative courts, start canopy and lanterns are finite and leave the drive clear',()=>{
  setTrack('coast-beijing');
  const lights=beijingFixtures(roadsideLamps(),cornerMarkers());
  const colliders=[], mesh={colliders};
  let n=0;
  const check=([x,y,z])=>{
    n++;
    assert.ok(Number.isFinite(x+y+z));
    if(y<90)assert.ok(projectTrack(x,z).distance>TRACK.roadWidth/2+7);
  };
  mesh.box=(x,y,z,w,h,d)=>{
    assert.equal(mesh.colliders,null);
    assert.ok(w>0&&h>0&&d>0);
    check([x,y-h/2,z]);
  };
  mesh.quad=(a,b,c,d)=>[a,b,c,d].forEach(check);
  addBeijingBoulevard(mesh,lights,cityLandmarkPlacements());
  assert.equal(mesh.colliders,colliders);
  assert.ok(n>10000);
});

test('Lighting field is stable in world space with separate shadow, lantern, warm and cool channels',()=>{
  setTrack('coast-beijing');
  const lamps=beijingFixtures(roadsideLamps(),cornerMarkers());
  const plots=sceneryPlacements(),landmarks=cityLandmarkPlacements();
  const {pixels,size}=beijingLightField(plots,landmarks,lamps);
  assert.equal(pixels.length,size*size*4);
  const totals=[0,0,0,0];
  for(let i=0;i<pixels.length;i++)if(pixels[i]>64)totals[i%4]++;
  assert.ok(totals.every(n=>n>1000));
  assert.deepEqual(beijingLightField(plots,landmarks,lamps.slice().reverse()).pixels,pixels);
});
