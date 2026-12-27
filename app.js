(()=>{
'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const C=window.DAR_CURRICULUM;
const store={get(k,d){try{const v=localStorage.getItem('darLugha_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('darLugha_'+k,JSON.stringify(v));window.dispatchEvent(new CustomEvent('darLugha:store',{detail:{key:k,value:v}}))}catch(e){}}};
let profile=store.get('profile',{firstName:''}), completed=store.get('completed',[]), due=store.get('due',{}), theme=store.get('theme','light'), reduced=store.get('reduced',false), environment=store.get('environment','Académie marocaine');
let currentPage='home',currentLesson={chapter:0,lesson:0},timerId=null,secondsLeft=600,cardIndex=0,showMeaning=true,recognition=null,spotifyWasPlaying=false;
const pages=['home','parcours','cours','lecon','vocabulaire','oral','evaluations','revision','settings'];
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function go(page){if(!pages.includes(page))return;currentPage=page;$$('.page').forEach(p=>p.classList.toggle('active',p.id===page));$$('[data-page]').forEach(b=>b.classList.toggle('active',b.dataset.page===page));$('#nav').classList.remove('open');window.scrollTo({top:0,behavior:reduced?'auto':'smooth'});if(page==='vocabulaire')renderVocab();if(page==='parcours')renderLevels();if(page==='cours')renderChapters();if(page==='home')updateHome();}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.page)));
$$('[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
$('#homeReview').addEventListener('click',()=>go('revision'));
$('#homeOral').addEventListener('click',()=>go('oral'));
$('#menuBtn').addEventListener('click',()=>$('#nav').classList.toggle('open'));
function updateProfile(){const name=profile.firstName||'';$('#greeting').textContent=name?'Marhba, '+name+' ! أهلاً وسهلاً':'Marhba ! أهلاً وسهلاً';$('#avatar').textContent=name?name.charAt(0).toUpperCase():'د';$('#profileLabel').textContent=name||'Mon espace';}
function openProfile(){$('#firstName').value=profile.firstName||'';$('#profileModal').classList.remove('hidden');$('#firstName').focus();}
$('#profileBtn').addEventListener('click',openProfile);$('#editProfile').addEventListener('click',openProfile);
$('#closeModal').addEventListener('click',()=>$('#profileModal').classList.add('hidden'));
$('#saveName').addEventListener('click',()=>{profile.firstName=$('#firstName').value.trim().slice(0,28);store.set('profile',profile);updateProfile();$('#profileModal').classList.add('hidden');});
$('#profileModal').addEventListener('click',e=>{if(e.target.id==='profileModal')$('#profileModal').classList.add('hidden')});
function setTheme(next){theme=next;document.documentElement.dataset.theme=theme;store.set('theme',theme);const dark=theme==='dark';$('#themeToggle').textContent=dark?'☀':'☾';$('#themeToggle').title=dark?'Activer le mode clair':'Activer le mode nuit';$('#themeToggle').setAttribute('aria-label',$('#themeToggle').title);$('#darkSwitch').setAttribute('aria-checked',String(dark));}
function setReduced(v){reduced=!!v;store.set('reduced',reduced);document.documentElement.dataset.reducedMotion=String(reduced);$('#motionSwitch').setAttribute('aria-checked',String(reduced));$('#motionToggle').textContent=reduced?'◌':'✧';$('#motionToggle').title=reduced?'Animations réduites (cliquer pour réactiver)':'Réduire les animations (cliquer pour activer)';$('#motionToggle').setAttribute('aria-label',$('#motionToggle').title);}
setTheme(theme);setReduced(reduced);
$('#themeToggle').addEventListener('click',()=>setTheme(theme==='dark'?'light':'dark'));
$('#darkSwitch').addEventListener('click',()=>setTheme(theme==='dark'?'light':'dark'));
$('#motionToggle').addEventListener('click',()=>setReduced(!reduced));
$('#motionSwitch').addEventListener('click',()=>setReduced(!reduced));
$('#environment').value=environment;document.body.dataset.environment=environment.toLowerCase().replaceAll(' ','-');$('#environment').addEventListener('change',e=>{environment=e.target.value;store.set('environment',environment);document.body.dataset.environment=environment.toLowerCase().replaceAll(' ','-')});
$('#replayIntro').addEventListener('click',()=>{try{sessionStorage.removeItem('darLughaIntroSeenV2')}catch(e){}location.reload()});
function allLessons(){return C.chapters.flatMap((ch,ci)=>ch.lessons.map((l,li)=>({...l,chapter:ci,lesson:li,chapterTitle:ch.title})));}
function lessonKey(ci,li){return ci+'-'+li}
function updateHome(){
 const total=C.chapters.reduce((n,ch)=>n+ch.lessons.length,0);
 const done=completed.length;
 const next=allLessons().find(l=>!completed.includes(lessonKey(l.chapter,l.lesson)));
 $('#progressBar').style.width=(total?Math.min(100,done/total*100):0)+'%';
 $('#progressText').textContent=done+' leçon'+(done!==1?'s':'')+' terminée'+(done!==1?'s':'');
 const title=$('#homeNextTitle'),desc=$('#homeNextDesc'),duration=$('#homeNextDuration'),progress=$('#homeNextProgress'),button=$('#homeContinue');
 if(next){
  title.textContent=next.title;
  desc.textContent=next.objective;
  duration.textContent='Environ 15 minutes';
  progress.textContent=done+' / '+total+' leçons terminées';
  button.textContent='Continuer mon apprentissage →';
  button.disabled=false;
  button.onclick=()=>openLesson(next.chapter,next.lesson);
  const route=$('.route-item');route.forEach((el,i)=>el.classList.toggle('current',i===0));
 }else{
  title.textContent='Bravo, le parcours disponible est terminé !';
  desc.textContent='Tu as terminé toutes les leçons actuellement disponibles. Tu peux maintenant réviser et pratiquer à l’oral.';
  duration.textContent='À toi de pratiquer';
  progress.textContent=done+' / '+total+' leçons terminées';
  button.textContent='Faire une révision →';
  button.onclick=()=>go('revision');
 }
 const dueWords=C.vocabulary.filter(v=>due[v[1]]!==undefined&&due[v[1]]<=Date.now()).length;
 const review=$('#homeReview');if(review)review.textContent=dueWords?'Réviser mes mots ('+dueWords+')':'Découvrir les révisions';
}
function renderLevels(){$('#levelList').innerHTML=C.levels.map((l,i)=>'<article class="level-row"><div class="level-code">'+escapeHTML(l.code)+'</div><div><h3>'+escapeHTML(l.title)+' · '+escapeHTML(l.city)+'</h3><p>'+escapeHTML(l.desc)+'</p></div><span class="tag '+(i===0?'green':'')+'">'+escapeHTML(l.status)+'</span></article>').join('');}
function renderChapters(){$('#courseChapters').innerHTML=C.chapters.map((ch,ci)=>'<article class="chapter"><div class="eyebrow">Chapitre '+(ci+1)+'</div><h3>'+escapeHTML(ch.title)+'</h3><p>'+escapeHTML(ch.goal)+'</p><div class="lesson-list">'+ch.lessons.map((l,li)=>'<div class="lesson-item"><div><strong>'+escapeHTML(l.title)+'</strong><small>'+ (completed.includes(lessonKey(ci,li))?'Leçon terminée':'Leçon · environ 15 min')+'</small></div><button data-open-lesson="'+ci+'-'+li+'">Ouvrir →</button></div>').join('')+'</div></article>').join('');$$('[data-open-lesson]').forEach(b=>b.addEventListener('click',()=>{const [ci,li]=b.dataset.openLesson.split('-').map(Number);openLesson(ci,li)}));}
function openLesson(ci,li){currentLesson={chapter:ci,lesson:li};const ch=C.chapters[ci],l=ch.lessons[li];$('#lessonBreadcrumb').textContent='A1 · Chapitre '+(ci+1)+' · Leçon '+(li+1);$('#lessonPageTitle').textContent=l.title;$('#lessonOutline').innerHTML=['Objectif','Rappel','Compréhension orale','Vocabulaire','Grammaire','Compréhension écrite','Exercice guidé','Expression écrite','Expression orale','Bilan'].map((s,i)=>'<div class="lesson-item"><div><strong>'+s+'</strong><small>Étape '+(i+1)+'</small></div></div>').join('');
const vocab=l.dialogue.map(row=>'<div class="vocab-row"><span class="arabic" dir="rtl">'+escapeHTML(row[0])+'</span><strong>'+escapeHTML(row[1])+'</strong><small class="translation">'+escapeHTML(row[2])+'</small></div>').join('');
$('#lessonContent').innerHTML='<div class="toolbar"><span class="tag green">A1 · Chapitre '+(ci+1)+' · Leçon '+(li+1)+'</span><span class="tag gold">À vérifier par un locuteur natif</span></div><h2>'+escapeHTML(l.title)+'</h2><p><strong>Objectif.</strong> '+escapeHTML(l.objective)+'</p><div class="lesson-step">'+['Objectif','Rappel','Écouter','Observer','Lire','Pratiquer','Écrire','Parler','Bilan'].map((s,i)=>'<span class="step-pill '+(i===0?'active':'')+'">'+(i+1)+'. '+s+'</span>').join('')+'</div><h3>1. Rappel de la leçon précédente</h3><p>'+escapeHTML(l.recap)+'</p><h3>2. Compréhension orale</h3><p>Écoute le dialogue une première fois sans lire la transcription. Puis relance la lecture en suivant les phrases. La voix proposée est une synthèse vocale du navigateur, pas un enregistrement natif.</p><div class="example" id="dialogueBox">'+l.dialogue.map(row=>'<p><span class="arabic" dir="rtl">'+escapeHTML(row[0])+'</span><br><strong>'+escapeHTML(row[1])+'</strong><br><span class="translation">'+escapeHTML(row[2])+'</span></p>').join('')+'</div><div class="toolbar"><button class="btn btn-primary" id="playDialogue">▶ Écouter le dialogue</button><button class="btn btn-secondary" id="toggleLessonTranslation">Masquer les traductions</button></div><h3>3. Vocabulaire</h3><div class="vocab-table">'+vocab+'</div><h3>4. Point de grammaire</h3><p>'+escapeHTML(l.grammar)+'</p><div class="notice">La darija n\'a pas d\'orthographe standard unique. La transcription latine est une aide de lecture ; certaines lettres et prononciations varient selon les régions et les familles.</div><h3>5. Compréhension écrite</h3><div class="example">'+escapeHTML(l.reading)+'</div><h3>6. Exercice guidé</h3><div class="exercise"><strong>'+escapeHTML(l.question)+'</strong><div class="answer-list">'+l.answers.map((a,i)=>'<button class="answer-option" data-answer="'+i+'">'+escapeHTML(a)+'</button>').join('')+'</div><div class="feedback" id="exerciseFeedback" aria-live="polite"></div></div><h3>7. Expression écrite</h3><p>Écris une phrase personnelle en réutilisant au moins un mot de cette leçon. Tu peux ensuite la relire à voix haute.</p><textarea id="writingAnswer" class="text-field" placeholder="Écris ta phrase ici…"></textarea><p class="small muted">La correction automatique n\'est pas activée dans cette version : aucune correction fictive ne sera affichée.</p><h3>8. Expression orale</h3><p>Lis les expressions à voix haute, puis essaie de répondre sans regarder la transcription. Pour une conversation libre, ouvre la rubrique Expression orale.</p><button class="btn btn-secondary" id="goOral">Aller à l\'expression orale</button><h3>9. Bilan</h3><p>Si tu peux reconnaître les expressions, comprendre le dialogue et produire une phrase personnelle, tu peux marquer cette leçon comme terminée. Les mots de la leçon seront ajoutés aux révisions espacées.</p><div class="lesson-controls"><button class="btn btn-secondary" id="previousLesson">← Leçon précédente</button><button class="btn btn-primary" id="finishLesson">Terminer la leçon ✓</button><button class="btn btn-secondary" id="nextLesson">Leçon suivante →</button></div>';
$$('[data-answer]').forEach(b=>b.addEventListener('click',()=>{const ok=Number(b.dataset.answer)===l.correct;$$('[data-answer]').forEach(x=>{x.classList.remove('correct','selected');if(Number(x.dataset.answer)===l.correct)x.classList.add('correct')});$('#exerciseFeedback').textContent=(ok?'Bonne réponse. ':'Pas encore. ')+l.explain;$('#exerciseFeedback').style.color=ok?'var(--green)':'var(--danger)';}));
$('#toggleLessonTranslation').addEventListener('click',()=>{const hidden=$('#dialogueBox').classList.toggle('translations-hidden');$$('#lessonContent .translation').forEach(el=>el.style.visibility=hidden?'hidden':'visible');$('#toggleLessonTranslation').textContent=hidden?'Afficher les traductions':'Masquer les traductions';});
$('#playDialogue').addEventListener('click',()=>speak(l.dialogue.map(r=>r[0]).join('، ')));
$('#goOral').addEventListener('click',()=>{go('oral');$('#oralSceneTitle').textContent=l.title;$('#oralPrompt').textContent='Réutilise les expressions de « '+l.title+' » pour créer un mini dialogue. '+l.objective;});
$('#finishLesson').addEventListener('click',()=>{const key=lessonKey(ci,li);if(!completed.includes(key))completed.push(key);store.set('completed',completed);const now=Date.now();l.dialogue.forEach(row=>{due[row[1]]=now+24*60*60*1000});store.set('due',due);updateHome();$('#finishLesson').textContent='Leçon terminée ✓';$('#finishLesson').disabled=true;});
$('#previousLesson').addEventListener('click',()=>{if(li>0)openLesson(ci,li-1);else if(ci>0)openLesson(ci-1,C.chapters[ci-1].lessons.length-1)});
$('#nextLesson').addEventListener('click',()=>{if(li<C.chapters[ci].lessons.length-1)openLesson(ci,li+1);else if(ci<C.chapters.length-1)openLesson(ci+1,0);else go('cours')});
go('lecon');}
function renderVocab(){const q=($('#vocabSearch').value||'').toLowerCase(),f=$('#vocabFilter').value;const arr=C.vocabulary.filter(v=>(f==='all'||v[3]===f)&&v.slice(1,3).join(' ').toLowerCase().includes(q));$('#vocabList').innerHTML=arr.map(v=>'<div class="chapter"><div class="word-card"><div class="arabic" dir="rtl">'+escapeHTML(v[0])+'</div><div class="latin">'+escapeHTML(v[1])+'</div><small class="vocab-meaning">'+escapeHTML(v[2])+'</small></div><span class="tag">'+escapeHTML(v[3])+'</span> <span class="tag gold">À vérifier</span><div class="toolbar" style="margin-top:10px"><button class="btn btn-secondary" data-say="'+escapeHTML(v[0])+'">▶ Écouter</button><button class="btn btn-secondary" data-hide-word>Masquer traduction</button></div></div>').join('')||'<p class="muted">Aucun mot ne correspond à cette recherche.</p>';$('[data-say]').forEach(b=>b.addEventListener('click',()=>speak(b.dataset.say)));$('[data-hide-word]').forEach(b=>b.addEventListener('click',()=>{const el=b.closest('.chapter').querySelector('.vocab-meaning');const hide=el.style.visibility!=='hidden';el.style.visibility=hide?'hidden':'visible';b.textContent=hide?'Afficher traduction':'Masquer traduction';}));}
$('#vocabSearch').addEventListener('input',renderVocab);$('#vocabFilter').addEventListener('change',renderVocab);
function speak(text){pauseSpotify();if(!('speechSynthesis'in window)){alert('La synthèse vocale n’est pas disponible sur ce navigateur.');return;}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='ar-MA';u.rate=.86;u.onend=resumeSpotify;speechSynthesis.speak(u);setTimeout(()=>{if(!speechSynthesis.speaking)resumeSpotify()},Math.max(3000,text.length*130));}
function pauseSpotify(){const f=$('#spotifyFrame iframe');if(f){spotifyWasPlaying=true;f.contentWindow.postMessage(JSON.stringify({method:'pause'}),'https://open.spotify.com');}}
function resumeSpotify(){if(!spotifyWasPlaying)return;spotifyWasPlaying=false;/* Spotify embed may require user action to resume; no autoplay is forced. */}
const scenes=[{title:'Faire connaissance',prompt:'Tu rencontres une personne pour la première fois. Salue-la et présente-toi en quelques phrases simples.'},{title:'Au café',prompt:'Tu arrives dans un café. Salue le serveur et demande poliment de l’eau.'},{title:'Dans la famille',prompt:'Un membre de ta famille te demande comment tu vas. Réponds et demande-lui des nouvelles.'}];let sceneIndex=0;
function setScene(){const s=scenes[sceneIndex%scenes.length];$('#oralSceneTitle').textContent=s.title;$('#oralPrompt').textContent=s.prompt;}
function startMic(){pauseSpotify();const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){$('#micStatus').textContent='La reconnaissance vocale n’est pas prise en charge par ce navigateur. Tu peux écrire ta réponse ou t’entraîner à voix haute sans transcription.';return;}try{recognition=new SR();recognition.lang='ar-MA';recognition.continuous=true;recognition.interimResults=true;recognition.onresult=e=>{let text='';for(let i=e.resultIndex;i<e.results.length;i++)text+=e.results[i][0].transcript+' ';$('#oralTranscript').value=text;};recognition.onerror=e=>{$('#micStatus').textContent='Reconnaissance interrompue : '+e.error+'. La reconnaissance de la darija peut être imprécise.'};recognition.onend=()=>{$('#micStatus').textContent='Micro arrêté. La transcription peut contenir des erreurs.';resumeSpotify()};recognition.start();$('#micStatus').textContent='Écoute en cours… parle naturellement. La transcription peut être imparfaite.';}catch(e){$('#micStatus').textContent='Impossible de démarrer le micro : vérifie les autorisations du navigateur.';}}
function stopMic(){if(recognition){recognition.stop();recognition=null;}$('#micStatus').textContent='Micro arrêté.';resumeSpotify();}
$('#micStart').addEventListener('click',startMic);$('#micStop').addEventListener('click',stopMic);setScene();
$('#startQuiz').addEventListener('click',()=>{const ls=allLessons(),questions=ls.slice(0,6).map(l=>({q:l.question,a:l.answers,c:l.correct,ex:l.explain}));let i=0,score=0;function show(){if(i>=questions.length){$('#quizArea').innerHTML='<div class="notice"><strong>Quiz terminé.</strong> '+score+' / '+questions.length+' bonnes réponses. Ce quiz est sans conséquence : reprends les leçons associées si besoin.</div><button class="btn btn-secondary" id="retryQuiz">Recommencer</button>';$('#retryQuiz').onclick=()=>$('#startQuiz').click();return;}const q=questions[i];$('#quizArea').innerHTML='<div class="exercise"><div class="eyebrow">Question '+(i+1)+' / '+questions.length+'</div><strong>'+escapeHTML(q.q)+'</strong><div class="answer-list">'+q.a.map((a,j)=>'<button class="answer-option" data-q="'+j+'">'+escapeHTML(a)+'</button>').join('')+'</div><div class="feedback" id="qfeedback"></div></div>';$$('[data-q]').forEach(b=>b.onclick=()=>{const ok=Number(b.dataset.q)===q.c;if(ok)score++;$$('[data-q]').forEach(x=>x.disabled=true);$('#qfeedback').textContent=(ok?'Bonne réponse. ':'À revoir. ')+q.ex;const next=document.createElement('button');next.className='btn btn-primary';next.textContent=i===questions.length-1?'Voir le résultat':'Question suivante';next.style.marginTop='12px';next.onclick=()=>{i++;show()};$('#quizArea').append(next);});}show();});
function setTimerText(){$('#timerDisplay').textContent=String(Math.floor(secondsLeft/60)).padStart(2,'0')+':'+String(secondsLeft%60).padStart(2,'0');}
$('#startTimer').addEventListener('click',()=>{clearInterval(timerId);secondsLeft=Math.min(90,Math.max(1,Number($('#minutes').value)||10))*60;setTimerText();timerId=setInterval(()=>{secondsLeft--;setTimerText();if(secondsLeft<=0){clearInterval(timerId);timerId=null;$('#timerDisplay').textContent='Temps écoulé · bravo !';}},1000);});
$('#stopTimer').addEventListener('click',()=>{clearInterval(timerId);timerId=null;});
function dueVocab(){const f=$('#reviewTheme').value;return C.vocabulary.filter(v=>(f==='all'||v[3]===f)&&due[v[1]]!==undefined&&due[v[1]]<=Date.now());}
function showFlashcard(){const arr=dueVocab();if(!arr.length){$('#flashcard').innerHTML='<strong>Tout est à jour !</strong><br><small>Tu n’as aucun mot en attente pour ce thème. Reviens plus tard pour une nouvelle révision.</small>';return;}cardIndex=cardIndex%arr.length;const v=arr[cardIndex];$('#flashcard').innerHTML='<div class="arabic" dir="rtl">'+escapeHTML(v[0])+'</div><div class="latin">'+escapeHTML(v[1])+'</div><small id="flashMeaning">'+(showMeaning?escapeHTML(v[2]):'Traduction masquée')+'</small>';$('#reviewCount').textContent=arr.length;}
$('#reviewTheme').addEventListener('change',()=>{cardIndex=0;showFlashcard()});
$('#showTranslation').addEventListener('click',()=>{showMeaning=!showMeaning;$('#showTranslation').textContent=showMeaning?'Masquer la traduction':'Afficher la traduction';showFlashcard()});
$('#nextCard').addEventListener('click',()=>{cardIndex++;showFlashcard()});
function gradeCard(known){const arr=dueVocab();if(!arr.length)return;const v=arr[cardIndex%arr.length];due[v[1]]=Date.now()+(known?3:0.02)*24*60*60*1000;store.set('due',due);cardIndex=0;showFlashcard();}
$('#knownCard').addEventListener('click',()=>gradeCard(true));$('#reviewCard').addEventListener('click',()=>gradeCard(false));
$('#loadSpotify').addEventListener('click',()=>{const url=$('#spotifyUrl').value.trim();const m=url.match(/open\.spotify\.com\/(playlist|album|track)\/([A-Za-z0-9]+)/);if(!m){$('#spotifyFrame').textContent='Ajoute un lien Spotify valide vers une playlist, un album ou un titre.';return;}const type=m[1],id=m[2];store.set('spotifyUrl',url);$('#spotifyFrame').innerHTML='<iframe title="Lecteur Spotify" style="border:0;border-radius:12px;width:100%;height:152px" src="https://open.spotify.com/embed/'+type+'/'+id+'" allow="autoplay;clipboard-write;encrypted-media;fullscreen;picture-in-picture" loading="lazy"></iframe>';});
const savedSpotify=store.get('spotifyUrl','');if(savedSpotify){$('#spotifyUrl').value=savedSpotify;}
$('#environment').value=environment;

const introMonaTrack=new Audio('./mona-intro.mp3');
introMonaTrack.preload='auto';
let introSoundAllowed=false,introAudioBusy=false;
const introAudioQueue=[];
function queueIntroClip(start,end){introAudioQueue.push({start,end});drainIntroAudio();}
function queuePersonalizedName(url){if(url){introAudioQueue.push({url});drainIntroAudio();}}
async function drainIntroAudio(){
 if(!introSoundAllowed||introAudioBusy||!introAudioQueue.length)return;
 const item=introAudioQueue.shift();introAudioBusy=true;
 const audio=item.url?new Audio(item.url):introMonaTrack;
 if(!item.url&&audio.readyState===0)await new Promise(resolve=>audio.addEventListener('loadedmetadata',resolve,{once:true}));
 if(!item.url)audio.currentTime=item.start;
 let done=false;
 const finish=()=>{if(done)return;done=true;audio.pause();audio.ontimeupdate=null;introAudioBusy=false;drainIntroAudio();};
 audio.ontimeupdate=()=>{if(!item.url&&audio.currentTime>=item.end)finish();};
 audio.onended=finish;
 try{await audio.play();}catch(e){introAudioQueue.unshift(item);introSoundAllowed=false;const b=document.querySelector('#enableIntroSound');if(b)b.classList.remove('hidden');introAudioBusy=false;return;}
 if(!item.url)setTimeout(finish,(item.end-item.start+0.5)*1000);
}
function getPersonalizedMonaName(){
 if(!profile.firstName)return Promise.resolve(null);
 return fetch('https://dar-lugha-voice.inesrochdy6.workers.dev/',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:profile.firstName})})
 .then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.blob();})
 .then(blob=>blob.size>1000?URL.createObjectURL(blob):null)
 .catch(e=>{console.warn('Mona voice unavailable',e);return null;});
}
function intro(){
 const el=$('#intro');if(!el)return;
 let ended=false,raf=0,resizeHandler=null,enterReady=false;
 const enterButton=$('#enterAcademy');
 function finish(){
  if(ended)return;ended=true;
  try{introMonaTrack.pause();introAudioQueue.length=0;}catch(e){}
  if(raf)cancelAnimationFrame(raf);
  if(resizeHandler)removeEventListener('resize',resizeHandler);
  el.classList.add('done');
  try{sessionStorage.setItem('darLughaIntroSeenV2','1')}catch(e){}
 }
 $('#skipIntro').addEventListener('click',finish);
 if(enterButton)enterButton.addEventListener('click',finish);
 const soundButton=$('#enableIntroSound');
 if(soundButton)soundButton.addEventListener('click',()=>{introSoundAllowed=true;soundButton.classList.add('hidden');drainIntroAudio();});
 const nameAudioPromise=getPersonalizedMonaName();
 introSoundAllowed=true;queueIntroClip(1,2);
 if(reduced||window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return;}
 if(!window.THREE){el.classList.add('intro-fallback');const fallbackTitle=$('.intro-brand');if(fallbackTitle)fallbackTitle.classList.add('visible');setTimeout(()=>{if(enterButton)enterButton.classList.add('visible')},1800);return;}
 try{
  const canvas=$('#scene');
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.65));renderer.setSize(innerWidth,innerHeight);
  renderer.setClearColor(0x91b6d0,1);
  if('outputColorSpace'in renderer)renderer.outputColorSpace=THREE.SRGBColorSpace;
  if('toneMapping'in renderer){renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;}
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x91b6d0);scene.fog=new THREE.Fog(0xc9b99e,42,128);
  const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,220);
  camera.position.set(0,2.7,25);
  scene.add(new THREE.HemisphereLight(0xfff0d7,0x76513a,2.15));
  const sun=new THREE.DirectionalLight(0xffd69a,3.1);sun.position.set(-25,38,24);scene.add(sun);
  const fill=new THREE.DirectionalLight(0xd5e7ff,1.1);fill.position.set(20,18,-30);scene.add(fill);
  const mat=(color,roughness=.9)=>new THREE.MeshStandardMaterial({color,roughness});
  const gold=mat(0xe0bd70,.38),sand=mat(0xc99a69),sandLight=mat(0xe0bd91),sandDark=mat(0x916344),white=mat(0xf0e5d1),blue=mat(0x3157c8,.48),blue2=mat(0x4169e1,.45),wood=mat(0x65432e),green=mat(0x476d45),leaf=mat(0x66834a),roadMat=mat(0xb58a5d),shadow=mat(0x826348);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(180,180),mat(0xbda078));ground.rotation.x=-Math.PI/2;ground.position.y=-.16;scene.add(ground);
  const road=new THREE.Mesh(new THREE.PlaneGeometry(6.4,100),roadMat);road.rotation.x=-Math.PI/2;road.position.set(0,-.08,-12);scene.add(road);
  // Distant ochre ridgelines frame the Moroccan village.
  for(let side of [-1,1]){
   const ridge=new THREE.Mesh(new THREE.ConeGeometry(24,18,5),mat(side<0?0xb58b69:0xa77b5d));ridge.position.set(side*31,7,-34);ridge.scale.z=1.7;scene.add(ridge);
   const far=new THREE.Mesh(new THREE.ConeGeometry(32,23,5),mat(0xc49b76));far.position.set(side*48,9,-62);far.scale.z=1.6;scene.add(far);
  }
  function box(parent,w,h,d,material,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);parent.add(m);return m;}
  function house(x,z,w,h,d,variant){
   const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
   const wall=[sand,sandLight,sandDark,white][variant%4];
   box(g,w,h,d,wall,0,h/2,0);
   box(g,w+.18,.18,d+.18,shadow,0,h+.08,0);
   // Flat rooftop parapet and a small roof terrace detail.
   box(g,w+.2,.32,.16,sandDark,0,h+.3,-d/2+.06);
   box(g,.16,.3,d,wall,-w/2+.08,h+.28,0);box(g,.16,.3,d,wall,w/2-.08,h+.28,0);
   // Blue or timber door, with a rounded-looking arched lintel.
   const doorX=(variant%2?-.22:.22);
   box(g,.72,1.45,.09,variant%3===0?blue:wood,doorX,.73,d/2+.055);
   const arch=new THREE.Mesh(new THREE.TorusGeometry(.36,.07,8,24,Math.PI),variant%3===0?blue2:wood);
   arch.position.set(doorX,1.46,d/2+.08);g.add(arch);
   for(let wx of [-w*.28,w*.28]){box(g,.48,.62,.08,blue2,wx,h*.66,d/2+.06);box(g,.58,.09,.1,white,wx,h*.66+.36,d/2+.08);box(g,.09,.68,.1,white,wx,h*.66,d/2+.08);}
   // Decorative zellige tile strip.
   box(g,w*.7,.16,.08,variant%2?blue2:green,0,h*.48,d/2+.06);
   return g;
  }
  // Compact homes, riad façades and little lanes on both sides of the flight path.
  const houses=[];
  const positions=[
   [-7,19,5,4.2,5], [7,15,5.5,5,5],[-9,8,4.8,5.5,6],[9,5,5.5,4.4,5],
   [-7,-2,5.5,5.8,5],[7,-5,4.7,4.6,6],[-10,-14,5,5.2,5],[9,-16,5.5,5.7,6],
   [-6,-25,5.2,4.8,5],[7,-29,5.4,5.5,5],[-12,-38,5.5,6,6],[12,-40,5,5,5],
   [-18,0,6,6,7],[18,-9,6,5.5,7],[-18,-25,6,5,7],[18,-34,6,6,7]
  ];
  positions.forEach((p,i)=>houses.push(house(p[0],p[1],p[2],p[3],p[4],i)));
  // Palm trees: textured trunks, layered fronds, and small garden courtyards.
  function palm(x,z,scale=1){
   const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(scale);scene.add(g);
   const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.17,.28,4.3,8),sandDark);trunk.position.y=2.15;trunk.rotation.z=-.08;g.add(trunk);
   for(let i=0;i<9;i++){const a=i*Math.PI*2/9;const frond=new THREE.Mesh(new THREE.ConeGeometry(.22,3.2,5),leaf);frond.position.set(Math.cos(a)*1.1,4.25+Math.sin(a*.7)*.15,Math.sin(a)*1.1);frond.rotation.z=-Math.cos(a)*.75;frond.rotation.x=Math.sin(a)*.75;g.add(frond);}
   return g;
  }
  [[-5,24,.9],[5,11,1.05],[-12,-7,.9],[12,-22,1.1],[-4,-33,.85],[4,-44,1.05],[-20,-7,1.2],[20,-25,1.15]].forEach(p=>palm(...p));
  // Low walls, planted courtyards and a small village square.
  for(let z of [13,-10,-31]){box(scene,1.1,1.1,5,sandDark,-13,.55,z);box(scene,1.1,1.1,5,sandDark,13,.55,z);}
  const square=new THREE.Mesh(new THREE.CylinderGeometry(4.5,4.5,.12,32),sandLight);square.position.set(0,-.01,-20);scene.add(square);
  const fountain=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.25,.8,20),white);fountain.position.set(0,.42,-20);scene.add(fountain);
  const water=new THREE.Mesh(new THREE.CylinderGeometry(.78,.78,.06,24),blue2);water.position.set(0,.86,-20);scene.add(water);
  // A minaret rising above the rooftops.
  const tower=new THREE.Group();tower.position.set(-14,0,-37);scene.add(tower);
  box(tower,2.5,11,2.5,sandLight,0,5.5,0);box(tower,2.9,.45,2.9,blue2,0,10.8,0);box(tower,1.6,2.2,1.6,sandDark,0,12,0);
  const finial=new THREE.Mesh(new THREE.ConeGeometry(.42,1.6,8),gold);finial.position.y=13.8;tower.add(finial);
  for(let y of [4,7,9])box(tower,.55,1.15,.12,blue,-.01,y,1.27);
  // Tiny awnings and lantern-like warm accents along the lane.
  for(let z of [17,3,-12,-28])for(let x of [-3.1,3.1]){
   box(scene,1.25,.12,.95,blue2,x,2.1,z);
   const post=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,2.1,8),wood);post.position.set(x,1.05,z+.4);scene.add(post);
  }
  // Atmospheric sun haze and floating dust.
  const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(2.2,24,16),new THREE.MeshBasicMaterial({color:0xffe0ad}));sunDisc.position.set(-25,27,-75);scene.add(sunDisc);
  const dustCount=380,dustGeo=new THREE.BufferGeometry(),dustPos=new Float32Array(dustCount*3);
  for(let i=0;i<dustCount;i++){dustPos[i*3]=(Math.random()-.5)*35;dustPos[i*3+1]=Math.random()*9;dustPos[i*3+2]=-Math.random()*90;}
  dustGeo.setAttribute('position',new THREE.BufferAttribute(dustPos,3));
  const dust=new THREE.Points(dustGeo,new THREE.PointsMaterial({color:0xffe1b5,size:.055,transparent:true,opacity:.65}));scene.add(dust);
  const start=performance.now(),duration=15500;
  function smooth(t){return t*t*(3-2*t);}
  function animate(now){
   if(ended)return;
   const p=Math.min(1,(now-start)/duration);
   // Drone-like flight stays just above rooftops and follows the village lane.
   const flight=Math.min(1,p/.76),e=smooth(flight);
   const x=Math.sin(e*Math.PI*1.35)*1.8;
   const z=25-e*59;
   const rise=smooth(Math.max(0,(p-.64)/.32));
   camera.position.set(x*(1-rise),2.65+rise*31,z+rise*3);
   const targetY=1.7+rise*3.5;
   camera.lookAt(Math.sin(e*Math.PI*1.35)*.8*(1-rise),targetY,z-13-rise*12);
   // Subtle drone banking makes the movement feel aerial rather than like a dolly.
   camera.rotation.z=Math.sin(e*Math.PI*1.35)*.035*(1-rise);
   dust.rotation.y=now*.000012;
   renderer.render(scene,camera);
   if(p<1)raf=requestAnimationFrame(animate);
   else{
    queueIntroClip(2,3);nameAudioPromise.then(queuePersonalizedName);
    if(enterButton)enterButton.classList.add('visible');
    const title=$('.intro-brand');if(title)title.classList.add('visible');
   }
  }
  raf=requestAnimationFrame(animate);
  resizeHandler=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);};
  addEventListener('resize',resizeHandler);
 }catch(e){
  console.error('DAR LUGHA 3D intro:',e);
  el.classList.add('intro-fallback');
  const title=$('.intro-brand');if(title)title.classList.add('visible');
  setTimeout(()=>{if(enterButton)enterButton.classList.add('visible')},3200);
 }
 setTimeout(()=>{if(!ended&&enterButton)enterButton.classList.add('visible')},18000);
}
try{if(sessionStorage.getItem('darLughaIntroSeenV2'))$('#intro').classList.add('done');else intro();}catch(e){intro();}
updateProfile();updateHome();renderLevels();renderChapters();showFlashcard();setTimerText();
window.DARLUGHA_SYNC={getProgress(){return {profile,completed,due};},setProgress(data){if(!data||typeof data!=='object')return;if(data.profile&&typeof data.profile==='object')profile=data.profile;if(Array.isArray(data.completed))completed=data.completed;if(data.due&&typeof data.due==='object')due=data.due;store.set('profile',profile);store.set('completed',completed);store.set('due',due);updateProfile();updateHome();renderVocab();}};window.addEventListener('beforeunload',()=>{if(recognition)recognition.stop();if('speechSynthesis'in window)speechSynthesis.cancel();});
})();