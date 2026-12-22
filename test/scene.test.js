import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultBox,corners,orthographic,dragBox,cameraProject,generateFrame,orbitProject} from '../scene.js';

test('orthographic views use consistent world coordinates',()=>{
  assert.deepEqual(orthographic([2,3,4],'top'),[2,-3]);
  assert.deepEqual(orthographic([2,3,4],'front'),[2,-4]);
  assert.deepEqual(orthographic([2,3,4],'side'),[3,-4]);
});
test('cuboid dimensions and rotation',()=>{
  const b={x:0,y:0,z:0,width:2,length:4,height:6,yaw:0};
  assert.deepEqual(corners(b)[0],[-1,-2,-3]);
  assert.equal(corners(b).length,8);
  assert.ok(Math.abs(corners({...b,yaw:Math.PI/2})[0][0]-2)<1e-9);
});
test('moving top view updates x and y without changing z',()=>{
  const b=defaultBox();
  const moved=dragBox(b,'top',20,-10,10);
  assert.equal(moved.x,b.x+2);assert.equal(moved.y,b.y+1);assert.equal(moved.z,b.z);
  assert.equal(dragBox(b,'side',10,-20,10).z,b.z+2);
});
test('resize keeps dimensions positive',()=>{
  const b=dragBox(defaultBox(),'front',-100,100,10,true);
  assert.equal(b.width,.25); assert.equal(b.height,.25);
});
test('camera excludes points behind the sensor',()=>{
  assert.equal(cameraProject([0,-2,0],0),null);
  assert.deepEqual(cameraProject([0,5,1.6],0),[0,0,5]);
  assert.ok(cameraProject([5,0,1.6],Math.PI/2));
});
test('generated scans are deterministic and object moves',()=>{
  assert.deepEqual(generateFrame(1),generateFrame(1));
  assert.notDeepEqual(generateFrame(1),generateFrame(2));
  assert.ok(generateFrame(1).length>9000);
  assert.ok(defaultBox(2).x>defaultBox(1).x);
});
test('orbit projection is finite',()=>{
  assert.ok(orbitProject([3,2,1],.6,.7).every(Number.isFinite));
});
