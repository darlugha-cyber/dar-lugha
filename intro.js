(()=>{
'use strict';
const box=document.getElementById('intro'),title=document.getElementById('titre'),skip=document.getElementById('skipIntro'),enter=document.getElementById('enterAcademy'),replay=document.getElementById('replayIntroFlight'),canvas=document.getElementById('scene');
if(!box||!title||!skip||!enter||!replay||!canvas)return;
let renderer,scene,camera,raf=0,startedAt=0,finished=false,built=false;
const DURATION=16000;
function finish(){if(finished)return;finished=true;if(raf)cancelAnimationFrame(raf);box.classList.add('done');try{sessionStorage.setItem('darLughaIntroSeenV2','1')}catch(e){}}
function build(){
 const T=window.THREE;if(!T)throw Error('Three.js indisponible');
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
 scene=new T.Scene();scene.fog=new T.Fog(0xe8a074,30,260);
 camera=new T.PerspectiveCamera(75,1,.1,900);
 scene.add(new T.HemisphereLight(0xbfd0ff,0x8a4a2a,.85));
 const sun=new T.DirectionalLight(0xffc988,.7);sun.position.set(20,40,-30);scene.add(sun);
 const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],mat=(c,o={})=>new T.MeshLambertMaterial({color:c,...o});
 const B=(x,y,z)=>new T.BoxGeometry(x,y,z);
 function mesh(g,m,x,y,z,p=scene){const o=new T.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o}
 function tex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=8;return t}
 function grain(g,w,h){for(let i=0;i<1800;i++){g.fillStyle=Math.random()<.5?'#ffffff14':'#0000000f';g.fillRect(rnd(0,w),rnd(0,h),rnd(1,5),rnd(1,5))}}
 function arch(g,x,y,w,h){g.beginPath();g.moveTo(x,y+h);g.lineTo(x,y+w/2);g.bezierCurveTo(x-w*.12,y,x+w*.3,y,x+w/2,y-w*.16);g.bezierCurveTo(x+w*.7,y,x+w*1.12,y,x+w,y+w/2);g.lineTo(x+w,y+h);g.fill()}
 const walls=['#c4623f','#d98e4f','#e8c39a','#2f6fb5','#7fb2d9','#b5503a','#f0e2c8'],blues=['#1f5f8b','#14705f','#7a3b23','#1d3f8f'];
 const facades=walls.map(c=>mat(0xffffff,{map:tex(256,512,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);grain(g,w,h);const door=pick(blues),x=rnd(40,120);g.fillStyle='#f3e3c3';arch(g,x-12,338,120,174);g.fillStyle=door;arch(g,x,352,96,160);g.fillStyle='#e0b35a';for(let i=0;i<4;i++)for(let j=0;j<5;j++)g.fillRect(x+14+i*22,385+j*24,4,4);[[35,190],[155,190],[95,60]].forEach(([a,b])=>{g.fillStyle='#f3e3c3';arch(g,a-6,b-4,68,84);g.fillStyle=door;arch(g,a,b,56,74);g.fillStyle='#1a1420';g.fillRect(a+26,b+4,4,70);g.fillRect(a,b+40,56,4)});for(let i=0;i<16;i++){g.fillStyle=['#14705f','#f3e3c3','#1d3f8f','#d9a441'][i%4];g.save();g.translate(i*17+8,296);g.rotate(Math.PI/4);g.fillRect(-6,-6,12,12);g.restore()}})}));
 const plains=walls.map(c=>mat(c));
 const carpets=[0,1,2].map(()=>mat(0xffffff,{side:T.DoubleSide,map:tex(128,192,(g,w,h)=>{g.fillStyle=pick(['#9e1f2f','#1d3f8f','#c0561d']);g.fillRect(0,0,w,h);for(let y=24;y<h;y+=48){g.fillStyle='#f3e3c3';g.beginPath();g.moveTo(64,y-22);g.lineTo(100,y);g.lineTo(64,y+22);g.lineTo(28,y);g.fill();g.fillStyle='#d9a441';g.fillRect(54,y-8,20,16)}g.strokeStyle='#f3e3c3';g.lineWidth=6;g.strokeRect(8,8,w-16,h-16)}))}));
 const floor=tex(256,256,(g,w,h)=>{g.fillStyle='#8d6248';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=-1;x<8;x++){g.fillStyle=pick(['#b98d6c','#a97c5e','#c59a76']);g.fillRect(x*32+(y%2)*16+2,y*32+2,28,28)}grain(g,w,h)});floor.wrapS=floor.wrapT=T.RepeatWrapping;floor.repeat.set(1,1);
 const curve=z=>4*Math.sin(z*.055),angle=z=>Math.atan(.22*Math.cos(z*.055)),lantern=mat(0xffc45e,{emissive:0xff9a2e});
 for(let z=8,n=0;z>-160;z-=4.4,n++){const g=new T.Group();g.position.set(curve(z),0,z);g.rotation.y=angle(z);scene.add(g);mesh(B(6,.2,4.9),mat(0xffffff,{map:floor}),0,-.1,0,g);for(const s of [-1,1]){const h=rnd(6,10.5),i=Math.random()*walls.length|0,m=Array(6).fill(plains[i]);m[s>0?1:0]=facades[i];mesh(B(4,h,4.7),m,s*4.4,h/2,0,g);mesh(B(4.2,.35,4.8),plains[(i+2)%walls.length],s*4.4,h,0,g);if(Math.random()<.22){const t=mesh(new T.PlaneGeometry(1.5,2.2),pick(carpets),s*2.33,rnd(3.5,4.5),0,g);t.rotation.y=Math.PI/2}if(Math.random()<.5){const pz=rnd(-2,2);mesh(new T.CylinderGeometry(.28,.18,.55,10),mat(0xb0492b),s*2,.27,pz,g);mesh(new T.IcosahedronGeometry(.4,0),mat(0x3f7d3a),s*2,.8,pz,g)}}if(n%3===1){mesh(B(.04,1.4,.04),mat(0x3a2418),0,5.6,0,g);mesh(new T.OctahedronGeometry(.3),lantern,0,4.7,0,g).scale.y=1.5}if(n%7===4){const f=new T.Shape();f.moveTo(-2.4,0);f.lineTo(-2.4,7);f.lineTo(2.4,7);f.lineTo(2.4,0);f.lineTo(1.7,0);f.lineTo(1.7,2.8);f.quadraticCurveTo(1.9,4.4,0,5);f.quadraticCurveTo(-1.9,4.4,-1.7,2.8);f.lineTo(-1.7,0);mesh(new T.ExtrudeGeometry(f,{depth:.8,bevelEnabled:false}),pick(plains),0,0,0,g)}}
 const cube=B(1,1,1);for(let i=0;i<900;i++){const x=rnd(-120,120),z=rnd(-300,40);if(Math.abs(x-curve(z))<10&&z>-166)continue;const h=rnd(3,8),o=mesh(cube,pick(plains),x,h/2,z);o.scale.set(rnd(3,8),h,rnd(3,8))}
 mesh(new T.PlaneGeometry(900,900),mat(0x9a5f42),0,-.3,-150).rotation.x=-Math.PI/2;
 const mx=-32,mz=-230;mesh(B(9,38,9),mat(0xc77a4c),mx,19,mz);mesh(B(10,2,10),mat(0x14705f),mx,35,mz);mesh(B(5,9,5),mat(0xd8925f),mx,42,mz);mesh(new T.SphereGeometry(2,16,12),mat(0xe0b35a),mx,48,mz);
 for(let x=-400;x<=400;x+=55){const h=rnd(35,75);mesh(new T.ConeGeometry(rnd(55,90),h,5),mat(0x6d5a86),x,h/2-4,rnd(-420,-370))}
 mesh(new T.SphereGeometry(20,32,16),new T.MeshBasicMaterial({color:0xffdf9e,fog:false}),60,45,-480);
 mesh(new T.SphereGeometry(600,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){float h=normalize(p).y;vec3 c=mix(vec3(.98,.66,.43),vec3(.78,.42,.52),smoothstep(0.,.18,h));c=mix(c,vec3(.11,.17,.33),smoothstep(.15,.65,h));gl_FragColor=vec4(c,1.);}'}),0,0,0);
 built=true;
}
function render(now){if(finished)return;const t=Math.min((now-startedAt)/1000,DURATION/1000),z=4-135*Math.sin(Math.max(0,Math.min(1,t/16))*Math.PI/2),m=(q=>q*q*(3-2*q))(Math.max(0,Math.min(1,(t-9)/6))),x=4*Math.sin(z*.055)*(1-m);camera.position.set(x,2.3+Math.sin(now/420)*.08+m*42,z);camera.lookAt(4*Math.sin((z-7)*.055)*(1-m)+x*m*.2,2.4+m*42+Math.sin(m*Math.PI)*3.5,z-7);camera.rotateZ(Math.sin(z*.055)*.07*(1-m));renderer.render(scene,camera);if(t>=12.5){title.classList.add('on');replay.hidden=false;skip.textContent='Entrer dans l’académie ↗'}if(t<16)raf=requestAnimationFrame(render)}
function run(){finished=false;box.classList.remove('done');title.classList.remove('on');replay.hidden=true;skip.textContent='Passer l’introduction ↗';startedAt=performance.now();if(raf)cancelAnimationFrame(raf);raf=requestAnimationFrame(render)}
function resize(){const w=box.clientWidth,h=box.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()}
function start(){try{if(!built)build();resize();window.addEventListener('resize',resize);run()}catch(e){console.error('DAR LUGHA 3D intro:',e);title.classList.add('on');skip.textContent='Entrer dans l’académie ↗'}}
skip.addEventListener('click',finish);enter.addEventListener('click',finish);replay.addEventListener('click',run);
window.DARLUGHA_INTRO={start,finish,replay:()=>{try{sessionStorage.removeItem('darLughaIntroSeenV2')}catch(e){}start()}};
})();