import { frames, cameras, defaultBox, corners, edges, orthographic, dragBox,
  orbitProject, cameraProject, generateFrame } from './scene.js';

const $ = id => document.getElementById(id);
const views = ['orbit', 'top', 'front', 'side'];
const colors = {road:'#4d8099', ground:'#36586a', curb:'#8fa6a6', building:'#7995af',
  line:'#d4dcce', vehicle:'#f6ad67', pedestrian:'#e8ca9b'};
let frame = 0, points = generateFrame(0), boxes = new Map(), yaw = .65, pitch = .65;
let zoom = 1, mode = 'move', timer = null;
const sizes = new Map();
const box = () => boxes.get(frame) || defaultBox(frame);
const setBox = b => { boxes.set(frame, b); syncFields(); draw(); };

function canvasContext(canvas) {
  const {width:w, height:h} = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
    canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,w,h);
  return {ctx,w,h};
}
function line(ctx,a,b,color,width=1) {
  if (!a || !b) return;
  ctx.strokeStyle=color; ctx.lineWidth=width; ctx.beginPath();
  ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
}
function drawBox(ctx, project) {
  if (!$('show-box').checked) return;
  const c = corners(box()).map(project);
  for (const [a,b] of edges) line(ctx,c[a],c[b],'#45d8c6',1.6);
}
function drawView(view) {
  const {ctx,w,h} = canvasContext($(view));
  if (!w || !h) return;
  const orbit = view === 'orbit';
  const scale = orbit ? Math.min(w/62,h/34)*zoom :
    view === 'top' ? Math.min(w/38,h/58) :
    view === 'front' ? Math.min(w/38,h/10) : Math.min(w/58,h/10);
  sizes.set(view,scale);
  const offset = orbit ? h*.58 : view === 'top' ? h*.5 : h*.82;
  const project = p => {
    const q = orbit ? orbitProject(p,yaw,pitch) : orthographic(p,view);
    return [w/2+q[0]*scale,offset+q[1]*scale];
  };
  if ($('show-grid').checked) {
    for (let i=-30;i<=30;i+=5) {
      line(ctx,project([i,-30,0]),project([i,30,0]),'#1d3345');
      line(ctx,project([-20,i,0]),project([20,i,0]),'#1d3345');
    }
  }
  ctx.globalAlpha = .8;
  for (const {p,kind} of points) {
    const [x,y] = project(p);
    ctx.fillStyle = $('height-color').checked ? 'hsl('+ (185-Math.min(6,p[2])*17) +' 70% 62%)' : colors[kind];
    const r = kind === 'vehicle' ? 1.8 : 1.2;
    ctx.fillRect(x,y,r,r);
  }
  ctx.globalAlpha = 1;
  drawBox(ctx,project);
  ctx.fillStyle='#89a5ba'; ctx.font='10px system-ui';
  ctx.fillText(orbit ? 'X right · Y forward · Z up' : view === 'top' ? 'X →   Y ↑' :
    view === 'front' ? 'X →   Z ↑' : 'Y →   Z ↑',10,h-10);
}
const sensorCanvases = cameras.map((cam,i) => {
  const panel = document.createElement('div');
  panel.className = 'panel';
  const head = document.createElement('div'); head.className='panel-head';
  const title = document.createElement('h2'); title.textContent=cam.name;
  head.append(title);
  const c = document.createElement('canvas'); c.setAttribute('aria-label',cam.name+' simulated sensor');
  panel.append(head,c); $('sensors').append(panel);
  return c;
});
function drawSensor(cam,canvas) {
  const {ctx,w,h} = canvasContext(canvas);
  if (!w || !h) return;
  const focal = Math.min(w,h)*.75;
  const project = p => {
    const q = cameraProject(p,cam.yaw);
    return q ? [w/2+q[0]*focal,h*.48+q[1]*focal] : null;
  };
  line(ctx,[0,h*.48],[w,h*.48],'#203649');
  for (const {p,kind} of points) {
    const q = project(p);
    if (!q || q[0]<0 || q[0]>w || q[1]<0 || q[1]>h) continue;
    ctx.fillStyle=colors[kind]; ctx.fillRect(q[0],q[1],1.4,1.4);
  }
  drawBox(ctx,project);
}
function draw() {
  views.forEach(drawView);
  cameras.forEach((cam,i)=>drawSensor(cam,sensorCanvases[i]));
}
const fields = {};
for (const [group,keys] of [['position',['x','y','z']],['dimensions',['width','length','height']]]) {
  for (const key of keys) {
    const l = document.createElement('label'); l.textContent=key;
    const input = document.createElement('input'); input.type='number'; input.step='.1';
    if (group==='dimensions') input.min='.25';
    input.addEventListener('change',()=>{
      const v = input.valueAsNumber;
      if (!Number.isFinite(v)) return syncFields();
      setBox({...box(),[key]:group==='dimensions'?Math.max(.25,v):v});
    });
    l.append(input); $(group).append(l); fields[key]=input;
  }
}
function syncFields() {
  const b=box();
  for (const [key,input] of Object.entries(fields)) input.value=Number(b[key].toFixed(2));
  const deg=Math.round(b.yaw*180/Math.PI);
  $('yaw').value=deg; $('angle').value=deg+'°';
}
$('yaw').oninput=()=>setBox({...box(),yaw:Number($('yaw').value)*Math.PI/180});
for (const m of ['move','resize']) $(m).onclick=()=>{
  mode=m; for (const name of ['move','resize']) $(name).classList.toggle('active',name===m);
};
for (const id of ['show-box','show-grid','height-color']) $(id).onchange=draw;
$('reset-box').onclick=()=>setBox(defaultBox(frame));
function selectFrame(i) {
  frame=Math.max(0,Math.min(frames-1,i)); points=generateFrame(frame);
  $('frame').value=frame; $('frame-text').textContent='Frame '+(frame+1)+' / '+frames;
  $('timestamp').value=(frame*.1).toFixed(2)+' s';
  $('point-count').textContent=points.length.toLocaleString()+' points';
  syncFields(); draw();
}
function pause() {
  clearInterval(timer); timer=null; $('play').textContent='▶'; $('play').ariaLabel='Play scans';
}
$('frame').oninput=()=>{pause();selectFrame(Number($('frame').value));};
$('prev').onclick=()=>{pause();selectFrame(frame-1);};
$('next').onclick=()=>{pause();selectFrame(frame+1);};
$('play').onclick=()=>{
  if(timer) return pause();
  $('play').textContent='Ⅱ'; $('play').ariaLabel='Pause scans';
  timer=setInterval(()=>selectFrame((frame+1)%frames),100);
};
$('reset').onclick=()=>{pause();boxes.clear();yaw=.65;pitch=.65;zoom=1;selectFrame(0);};
$('export').onclick=()=>{
  const data={frame, timestamp:frame*.1, units:'meters', yawUnit:'radians', cuboid:box()};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  const a=document.createElement('a'); a.href=url; a.download='cuboid-frame-'+frame+'.json';
  a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
};
for (const view of views) {
  const canvas=$(view); let drag=null;
  canvas.addEventListener('pointerdown',e=>{
    if (e.button!==0) return;
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,box:{...box()},yaw,pitch};
    pause();
  });
  canvas.addEventListener('pointermove',e=>{
    if (!drag) return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if (view==='orbit') {
      yaw=drag.yaw+dx*.008;pitch=Math.max(.08,Math.min(1.5,drag.pitch+dy*.008));draw();
    } else setBox(dragBox(drag.box,view,dx,dy,sizes.get(view)||1,mode==='resize'));
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture']) canvas.addEventListener(event,()=>drag=null);
}
$('orbit').addEventListener('wheel',e=>{
  e.preventDefault();zoom=Math.max(.4,Math.min(4,zoom*Math.exp(-e.deltaY*.001)));draw();
},{passive:false});
const observer=new ResizeObserver(draw);
for (const c of [...views.map($),...sensorCanvases]) observer.observe(c);
selectFrame(0);
