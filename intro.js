(()=>{
'use strict';
const box=document.getElementById('intro');
const title=document.getElementById('titre');
const skip=document.getElementById('skipIntro');
const enter=document.getElementById('enterAcademy');
const replay=document.getElementById('replayIntroFlight');
if(!box||!title||!skip||!enter||!replay)return;
let timer=0,finished=false;
function finish(){
 if(finished)return;
 finished=true;
 clearTimeout(timer);
 box.classList.add('done');
 try{sessionStorage.setItem('darLughaIntroSeenV2','1')}catch(e){}
}
function run(){
 finished=false;
 clearTimeout(timer);
 box.classList.remove('done');
 title.classList.remove('on');
 replay.hidden=true;
 skip.textContent='Passer ↗';
 timer=setTimeout(()=>{
  if(finished)return;
  title.classList.add('on');
  replay.hidden=false;
  skip.textContent='Entrer ↗';
 },950);
}
function start(){run()}
skip.addEventListener('click',finish);
enter.addEventListener('click',finish);
replay.addEventListener('click',run);
window.DARLUGHA_INTRO={start,finish,replay:()=>{try{sessionStorage.removeItem('darLughaIntroSeenV2')}catch(e){}start()}};
})();