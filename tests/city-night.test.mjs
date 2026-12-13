import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACK, setTrack, trackPoint } from '../src/engine.js';
import { roadsideLamps, perspective } from '../src/renderer.js';
import { DISTRICTS, cityFixtures, addNightGantry } from '../src/city-night.js';
import { addBeijingStadium } from '../src/beijing-stadium.js';

test.afterEach(()=>setTrack('coast'));

test('city lights and gateway silhouettes use the current circuit and add no solid bodies',()=>{
  const profiles=new Set(),shapes=new Set();
  for(const city of ['london','shanghai','rio','austin','paris']){
    setTrack('coast-'+city);
    profiles.add(DISTRICTS[city].id);
    const lamps=roadsideLamps(),fixtures=cityFixtures(lamps);
    assert.equal(fixtures.length,3*lamps.length);
    assert.ok(fixtures.every(f=>Number.isFinite(f.x+f.z+f.angle)));
    const geometry=[],hulls=[];
    const mesh={colliders:hulls};
    for(const [method,count] of [['box',6],['quad',4],['triangle',3]]){
      mesh[method]=(...args)=>{
        assert.equal(mesh.colliders,null);
        const coords=args.slice(0,count).flat();
        assert.ok(coords.every(Number.isFinite));
        geometry.push(coords);
      };
    }
    addNightGantry(mesh,trackPoint(TRACK.startDistance),TRACK.roadWidth/2+15);
    assert.equal(mesh.colliders,hulls);
    assert.ok(geometry.length>40);
    shapes.add(JSON.stringify(geometry));
  }
  assert.equal(profiles.size,5);
  assert.equal(shapes.size,5);
  for(const name of ['coast','coast-bay','coast-neon','coast-pines','coast-marina','coast-ridge','coast-beijing']){
    setTrack(name);assert.equal(cityFixtures([]),null);
  }
});

test('stadium facade and highest seating fascia have separate depth surfaces',()=>{
  setTrack('coast-beijing');
  const stadium=TRACK.stadium;
  const walls=[],text=[],display=[],chalk=[],grass=[];
  const mesh={
    colliders:[],
    box(x,y,z,w,h,d,color){if(color==='#102b32')display.push(z+d/2);},
    triangle(){},
    quad(a,b,c,d,color,glow){
      const points=[a,b,c,d];
      // End caps run radially across the staircase, the backing runs
      // around the stands at a constant offset on the stadium capsule.
      const onBack=([x,,z])=>Math.abs(Math.hypot(Math.max(0,Math.abs(x)-400),z)-(320+150+78))<1e-6;
      if(color==='#292e48'&&points.every(onBack))walls.push(Math.max(...points.map(p=>p[1])));
      if(color==='#cdeddf')chalk.push(...points.map(p=>p[1]));
      if(color==='#21634f')grass.push(...points.map(p=>p[1]));
      if(glow===.92)text.push(...points.map(p=>p[2]));
    }
  };
  addBeijingStadium(mesh,{x:0,z:0,angle:0,stadium});
  assert.equal(Math.max(...walls),88,'wall ends before the top 6-unit gold riser');
  assert.ok(Math.min(...chalk)-Math.max(...grass)>.4&&grass.length&&chalk.length);
  assert.equal(display.length,1);
  assert.ok(text.length&&Math.min(...text)-display[0]>1,'digits sit fully ahead of the screen');
  const projection=perspective(1,16/9);
  const depth=z=>.5*(1-projection[10]+projection[14]/z);
  assert.ok((depth(1901)-depth(1900))*2**24>30,'ample depth separation at the far end of the stands');
});
