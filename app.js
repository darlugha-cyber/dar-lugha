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
  const route=$$('.route-item');route.forEach((el,i)=>el.classList.toggle('current',i===0));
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
function speak(text){
 pauseSpotify();
 const clean=String(text||'').trim();if(!clean)return;
 if('speechSynthesis'in window){
  speechSynthesis.cancel();
  const voices=speechSynthesis.getVoices();
  const voice=voices.find(v=>/^ar([-_]|$)/i.test(v.lang))||null;
  if(!voice){playRemoteArabic(clean);return;}
  const u=new SpeechSynthesisUtterance(clean);u.lang=voice.lang;u.rate=.82;u.voice=voice;
  let finished=false,started=false;const done=()=>{if(finished)return;finished=true;resumeSpotify();};
  u.onstart=()=>{started=true;};u.onend=done;u.onerror=()=>{done();playRemoteArabic(clean);};
  speechSynthesis.speak(u);
  setTimeout(()=>{if(!started){speechSynthesis.cancel();playRemoteArabic(clean);}},1200);
  return;
 }
 playRemoteArabic(clean);
}
function playRemoteArabic(text){
 try{
  const audio=new Audio('https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=ar&q='+encodeURIComponent(text));
  audio.onended=resumeSpotify;audio.onerror=()=>{const status=$('#micStatus');if(status)status.textContent='La voix arabe n’est pas disponible sur cet appareil. Essaie avec un navigateur récent et le son activé.';};
  audio.play().catch(()=>{const status=$('#micStatus');if(status)status.textContent='Lecture audio bloquée par le navigateur. Vérifie le volume et réessaie.';});
 }catch(e){const status=$('#micStatus');if(status)status.textContent='Lecture audio indisponible sur cet appareil.';}
}
function pauseSpotify(){const f=$('#spotifyFrame iframe');if(f){spotifyWasPlaying=true;f.contentWindow.postMessage(JSON.stringify({method:'pause'}),'https://open.spotify.com');}}
function resumeSpotify(){if(!spotifyWasPlaying)return;spotifyWasPlaying=false;/* Spotify embed may require user action to resume; no autoplay is forced. */}
const scenes=[{title:'Faire connaissance',prompt:'Tu rencontres une personne pour la première fois. Dis bonjour et présente-toi.',target:'سلام، سميتي …',latin:'Salam, smiti …',meaning:'Bonjour, je m’appelle …'},{title:'Au café',prompt:'Tu arrives dans un café. Demande poliment de l’eau.',target:'عافاك، بغيت الما',latin:'Afak, bghit l-ma',meaning:'S’il te plaît, je voudrais de l’eau.'},{title:'Dans la famille',prompt:'Un membre de ta famille te demande comment tu vas. Réponds simplement.',target:'لاباس، الحمد لله',latin:'Labas, lhamdulillah',meaning:'Ça va, Dieu merci.'}];let sceneIndex=0;
function setScene(){const s=scenes[sceneIndex%scenes.length];$('#oralSceneTitle').textContent=s.title;$('#oralPrompt').textContent=s.prompt;$('#sceneTarget').textContent=s.target;$('#sceneLatin').textContent=s.latin;$('#sceneMeaning').textContent=s.meaning;$('#oralTranscript').value='';$('#sceneFeedback').textContent='';}
let micDestination='scene';
function startMic(destination='scene'){pauseSpotify();micDestination=destination;const SR=window.SpeechRecognition||window.webkitSpeechRecognition;const status=destination==='word'?'#wordMicStatus':'#micStatus';if(!SR){$(status).textContent='La reconnaissance vocale n’est pas prise en charge par ce navigateur. Essaie avec Safari récent ou Chrome, ou saisis ta réponse.';return;}try{if(recognition){recognition.stop();recognition=null;}recognition=new SR();recognition.lang='ar-MA';recognition.continuous=false;recognition.interimResults=true;recognition.onresult=e=>{let text='';for(let i=0;i<e.results.length;i++)text+=e.results[i][0].transcript+' ';const field=destination==='word'?'#oralTranscript':'#oralTranscript';$(field).value=text.trim();};recognition.onerror=e=>{$(status).textContent='Reconnaissance interrompue : '+e.error+'. La darija peut être transcrite de façon imparfaite.'};recognition.onend=()=>{$(status).textContent='Micro arrêté. Vérifie la transcription puis appuie sur le bouton de correction.';resumeSpotify();};recognition.start();$(status).textContent='Je t’écoute… prononce la phrase en darija.';}catch(e){$(status).textContent='Impossible de démarrer le micro : vérifie les autorisations du navigateur.';}}
function stopMic(){if(recognition){recognition.stop();recognition=null;}$('#micStatus').textContent='Micro arrêté.';$('#wordMicStatus').textContent='Micro arrêté.';resumeSpotify();}
$('#micStart').addEventListener('click',()=>startMic('scene'));$('#micWordStart')?.addEventListener('click',()=>startMic('word'));$('#micStop').addEventListener('click',stopMic);$('#listenOralTarget')?.addEventListener('click',()=>speak($('#oralTarget')?.dataset.target||'لاباس الحمد لله'));

$('#listenSceneTarget')?.addEventListener('click',()=>speak(scenes[sceneIndex%scenes.length].target.replace('…','')));
function normalizedSpeech(s){return String(s||'').toLowerCase().replace(/[ًٌٍَُِّْـٰ]/g,'').replace(/[،,.!?؟؛…]/g,'').replace(/\s+/g,' ').trim();}
function giveFeedback(said,target,latin){if(!said)return 'Je n’ai pas reçu de transcription. Appuie sur le micro et réessaie.';const a=normalizedSpeech(said),b=normalizedSpeech(target);if(!a)return 'Je n’ai pas réussi à reconnaître ta phrase. Réessaie lentement.';if(a===b||a.includes(b)||b.includes(a))return 'La reconnaissance a retrouvé la phrase attendue. Bien joué ! Cela vérifie les mots reconnus, pas précisément ton accent.';return 'La transcription ne correspond pas exactement au modèle. Compare les mots affichés avec « '+latin+' », réécoute la phrase et réessaie. Attention : le moteur peut aussi se tromper en transcrivant la darija.';}
$('#checkSceneResponse')?.addEventListener('click',()=>{const s=scenes[sceneIndex%scenes.length];$('#sceneFeedback').textContent=giveFeedback($('#oralTranscript').value,s.target,s.latin);});
$('#checkPronunciation')?.addEventListener('click',()=>{
 const said=($('#oralTranscript').value||'').trim(),target=$('#oralTarget')?.dataset.target||'';
 const norm=s=>s.toLowerCase().replace(/[ًٌٍَُِّْـٰ]/g,'').replace(/[،,.!?؟؛]/g,'').replace(/\s+/g,' ').trim();
 if(!said){$('#pronunciationFeedback').textContent='Je n’ai pas reçu de transcription. Lance le micro et répète la phrase.';return;}
 const a=norm(said),b=norm(target);
 const score=b?Math.round((a===b?1:((a.includes(b)||b.includes(a))?0.75:similarity(a,b)))*100):0;
 $('#pronunciationFeedback').textContent=score>=85?'La reconnaissance a bien retrouvé la phrase. C’est encourageant ! Cela ne mesure toutefois pas précisément les sons.':score>=50?'Une partie de la phrase a été reconnue. Réécoute le modèle et essaie encore, doucement.':'La phrase n’a pas été reconnue clairement. Essaie de parler près du micro, dans un endroit calme.';
});
function similarity(a,b){const x=a.split(' '),y=b.split(' ');if(!x.length||!y.length)return 0;let hit=0;x.forEach(w=>{if(y.includes(w))hit++});return hit/Math.max(x.length,y.length);}
setScene();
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
 if(reduced||window.matchMedia('(prefers-reduced-motion: reduce)').matches){el.classList.add('done');try{sessionStorage.setItem('darLughaIntroSeenV2','1')}catch(e){}return;}
 if(window.DARLUGHA_INTRO?.start){window.DARLUGHA_INTRO.start();return;}
 el.classList.add('intro-fallback');
 const finish=()=>{el.classList.add('done');try{sessionStorage.setItem('darLughaIntroSeenV2','1')}catch(e){}};
 $('#skipIntro')?.addEventListener('click',finish);$('#enterAcademy')?.addEventListener('click',finish);
}

try{if(sessionStorage.getItem('darLughaIntroSeenV2'))$('#intro').classList.add('done');else intro();}catch(e){intro();}
updateProfile();updateHome();renderLevels();renderChapters();showFlashcard();setTimerText();
window.DARLUGHA_SYNC={getProgress(){return {profile,completed,due};},setProgress(data){if(!data||typeof data!=='object')return;if(data.profile&&typeof data.profile==='object')profile=data.profile;if(Array.isArray(data.completed))completed=data.completed;if(data.due&&typeof data.due==='object')due=data.due;store.set('profile',profile);store.set('completed',completed);store.set('due',due);updateProfile();updateHome();renderVocab();}};window.addEventListener('beforeunload',()=>{if(recognition)recognition.stop();if('speechSynthesis'in window)speechSynthesis.cancel();});
})();