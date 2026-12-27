(()=>{
'use strict';
const SUPABASE_URL='https://ydeytalmcdewvpckyshz.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_iDAyiVpNXJoS-sK3Lshk2A_pNKKCQkY';
const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
const $=id=>document.getElementById(id);
const modal=$('accountModal'),form=$('accountForm'),status=$('accountStatus');
let mode='login',userId=null,syncTimer=null,ready=false;
const endpoint=SUPABASE_URL+'/functions/v1/account';
function showStatus(message,error=false){status.textContent=message||'';status.style.color=error?'#b04444':'';}
function setMode(next){
 mode=next;const signup=mode==='signup',reset=mode==='reset';
 $('accountTitle').textContent=signup?'Créer mon compte':reset?'Choisir un nouveau mot de passe':'Se connecter';
 $('accountDescription').textContent=signup?'Choisis un pseudo, un mot de passe et un e-mail de récupération.':reset?'Définis le nouveau mot de passe de ton compte.':'Retrouve ta progression sur ordinateur et mobile.';
 $('recoveryField').classList.toggle('hidden',!signup);$('accountEmail').required=signup;$('confirmPasswordField').classList.toggle('hidden',!reset);$('accountPasswordConfirm').required=reset;
 $('accountPassword').autocomplete=(signup||reset)?'new-password':'current-password';
 $('accountSubmit').textContent=signup?'Créer mon compte':reset?'Enregistrer le nouveau mot de passe':'Se connecter';
 $('accountMode').classList.toggle('hidden',reset);$('accountMode').textContent=signup?'J’ai déjà un compte':'Créer un compte';
 $('accountReset').classList.toggle('hidden',signup||reset);showStatus('');
}
async function accountRequest(action,extra={}){
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({action,...extra})});
 const body=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(body.error||'Une erreur est survenue.');
 return body;
}
async function syncNow(){
 if(!userId||!ready)return;
 const progress=window.DARLUGHA_SYNC?.getProgress();if(!progress)return;
 const {error}=await client.from('student_progress').upsert({user_id:userId,progress,updated_at:new Date().toISOString()},{onConflict:'user_id'});
 if(error)console.error('DAR LUGHA sync:',error.message);
}
function scheduleSync(){if(!userId||!ready)return;clearTimeout(syncTimer);syncTimer=setTimeout(syncNow,700);}
async function activateSession(session){
 const {error}=await client.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token});if(error)throw error;
 const {data:{user}}=await client.auth.getUser();if(!user)throw new Error('Session introuvable.');
 userId=user.id;
 const {data,error:readError}=await client.from('student_progress').select('progress').eq('user_id',userId).maybeSingle();if(readError)throw readError;
 ready=true;
 if(data?.progress){window.DARLUGHA_SYNC?.setProgress(data.progress);}
 else{window.DARLUGHA_SYNC?.setProgress({profile:{firstName:''},completed:[],due:{}});await syncNow();}
 $('accountBtn').textContent='Mon compte · Déconnexion';modal.classList.add('hidden');
}
$('accountBtn').addEventListener('click',async()=>{
 if(userId){await client.auth.signOut();userId=null;ready=false;$('accountBtn').textContent='Se connecter';showStatus('Déconnexion effectuée.');return;}
 setMode('login');modal.classList.remove('hidden');$('accountUsername').focus();
});
$('accountClose').addEventListener('click',()=>modal.classList.add('hidden'));
modal.addEventListener('click',e=>{if(e.target===modal)modal.classList.add('hidden');});
$('accountMode').addEventListener('click',()=>setMode(mode==='login'?'signup':'login'));
form.addEventListener('submit',async e=>{
 e.preventDefault();const username=$('accountUsername').value.trim(),password=$('accountPassword').value,submit=$('accountSubmit');
 submit.disabled=true;showStatus('Traitement en cours…');
 try{
  if(mode==='reset'){
   if(password!==$('accountPasswordConfirm').value)throw new Error('Les deux mots de passe ne correspondent pas.');
   const {error}=await client.auth.updateUser({password});if(error)throw error;
   showStatus('Mot de passe modifié. Tu peux maintenant te connecter.');setMode('login');
  }else if(mode==='signup'){
   const result=await accountRequest('signup',{username,password,recoveryEmail:$('accountEmail').value.trim()});
   showStatus(result.message);if(!result.needsEmailConfirmation)setMode('login');
  }else{
   const result=await accountRequest('login',{username,password});await activateSession(result.session);
  }
 }catch(err){showStatus(err.message,true);}finally{submit.disabled=false;}
});
$('accountReset').addEventListener('click',async()=>{
 try{const result=await accountRequest('reset',{username:$('accountUsername').value.trim()});showStatus(result.message);}
 catch(err){showStatus(err.message,true);}
});
window.addEventListener('darLugha:store',e=>{if(['profile','completed','due'].includes(e.detail?.key))scheduleSync();});
client.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'){setMode('reset');modal.classList.remove('hidden');}if(!session){userId=null;ready=false;$('accountBtn').textContent='Se connecter';if(event==='SIGNED_OUT')window.DARLUGHA_SYNC?.setProgress({profile:{firstName:''},completed:[],due:{}});}});
(async()=>{const {data:{session}}=await client.auth.getSession();if(session){try{await activateSession(session);}catch(err){console.error('DAR LUGHA session:',err.message);}}})();
})();