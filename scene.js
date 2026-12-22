// Coordinates are in meters: x right, y forward, z up.
export const frames = 36;
export const cameras = [
  { name: 'Forward', yaw: 0 }, { name: 'Left', yaw: -Math.PI / 2 },
  { name: 'Right', yaw: Math.PI / 2 }, { name: 'Rear', yaw: Math.PI }
];

function random(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function defaultBox(frame = 0) {
  return { x: -3 + frame * .18, y: 9, z: .9, width: 2.1, length: 4.2, height: 1.8, yaw: 0 };
}

export function corners(box) {
  const result = [];
  const c = Math.cos(box.yaw), s = Math.sin(box.yaw);
  for (const z of [-1, 1]) for (const y of [-1, 1]) for (const x of [-1, 1]) {
    const dx = x * box.width / 2, dy = y * box.length / 2;
    result.push([box.x + dx*c - dy*s, box.y + dx*s + dy*c, box.z + z*box.height/2]);
  }
  return result;
}
export const edges = [[0,1],[0,2],[1,3],[2,3],[4,5],[4,6],[5,7],[6,7],[0,4],[1,5],[2,6],[3,7]];

export function orthographic(p, view) {
  if (view === 'top') return [p[0], -p[1]];
  if (view === 'front') return [p[0], -p[2]];
  return [p[1], -p[2]];
}

export function dragBox(box, view, dx, dy, scale, resize = false) {
  const b = {...box};
  const horizontal = view === 'side' ? 'y' : 'x';
  const vertical = view === 'top' ? 'y' : 'z';
  if (resize) {
    const w = view === 'side' ? 'length' : 'width';
    const h = view === 'top' ? 'length' : 'height';
    b[w] = Math.max(.25, b[w] + dx / scale * 2);
    b[h] = Math.max(.25, b[h] - dy / scale * 2);
  } else {
    b[horizontal] += dx / scale;
    b[vertical] -= dy / scale;
  }
  return b;
}

export function orbitProject(p, yaw, pitch) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const x = p[0]*c - p[1]*s, y = p[0]*s + p[1]*c;
  return [x, y*Math.sin(pitch) - p[2]*Math.cos(pitch), y*Math.cos(pitch) + p[2]*Math.sin(pitch)];
}

export function cameraProject(p, yaw, height = 1.6) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const x = p[0]*c - p[1]*s, depth = p[0]*s + p[1]*c;
  if (depth < .5) return null;
  return [x/depth, (height-p[2])/depth, depth];
}

// A deterministic synthetic street scene, no recordings or external assets.
export function generateFrame(frame) {
  const rnd = random(9137 + frame), pts = [];
  const add = (x,y,z,kind) => pts.push({p:[x,y,z],kind});
  for(let i=0;i<4500;i++) {
    const x = (rnd()-.5)*34, y = (rnd()-.5)*55;
    add(x,y,(rnd()-.5)*.05,Math.abs(x)>7?'ground':'road');
  }
  for(let i=0;i<1500;i++) {
    const x = (i%2?1:-1)*(7.5+rnd()*.22), y = (rnd()-.5)*55;
    add(x,y,rnd()*.45,'curb');
  }
  for(let i=0;i<2600;i++) {
    const x = (i%2?1:-1)*(10+rnd()*2), y = (rnd()-.5)*45;
    add(x,y,rnd()*6,'building');
  }
  for(let i=0;i<650;i++) {
    const x = (rnd()-.5)*.13, y = (rnd()-.5)*48;
    if (Math.floor((y+30)/3)%2===0) add(x,y,.03,'line');
  }
  const car = defaultBox(frame);
  for(let i=0;i<1100;i++) {
    const x=(rnd()-.5)*car.width, y=(rnd()-.5)*car.length, z=rnd()*car.height;
    const side=i%3; add(car.x+(side===0?Math.sign(x)*car.width/2:x),car.y+(side===1?Math.sign(y)*car.length/2:y),side===2?car.height:z,'vehicle');
  }
  for(let i=0;i<520;i++) {
    const x=5.8+Math.cos(i)*.3*rnd(), y=4+Math.sin(i)*.3*rnd(), z=rnd()*1.8;
    add(x,y,z,'pedestrian');
  }
  return pts;
}
