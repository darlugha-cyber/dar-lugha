(()=>{
'use strict';
const SUPABASE_URL='https://ydeytalmcdewvpckyshz.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_iDAyiVpNXJoS-sK3Lshk2A_pNKKCQkY';
const client=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false,storageKey:'dar-lugha-auth-v1'}});
const $=id=>document.getElementById(id);
const modal=$('accountModal'),form=$('accountForm'),status=$('accountStatus');
let mode='login',userId=null,syncTimer=null,ready=false;
const endpoint=SUPABASE_URL+'/functions/v1/account';
function showStatus(message,error=false){status.textContent=message||'';status.style.color=error?'#b04444':'';}
function setMode(next){
 mode=next;const signup=mode==='signup';
 $('accountTitle').textContent=signup?'Créer mon compte':'Se connecter';
 $('accountDescription').textContent=signup?'Choisis un identifiant et un mot de passe.':'Retrouve ta progression sur ordinateur et mobile.';
 $('accountPassword').autocomplete=signup?'new-password':'current-password';
 $('accountSubmit').textContent=signup?'Créer mon compte':'Se connecter';
 $('accountMode').textContent=signup?'J’ai déjà un compte':'Créer un compte';
 showStatus('');
}
async function accountRequest(action,extra={}){
 let response;try{response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','apikey':SUPABASE_PUBLISHABLE_KEY,'Authorization':'Bearer '+SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({action,...extra})});}catch(e){throw new Error('Connexion au serveur impossible. Vérifie ta connexion puis réessaie.');}
 const body=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(body.error||`Erreur serveur (${response.status}).`);
 if(body.ok!==true)throw new Error(body.error||'Le serveur n’a pas confirmé l’opération.');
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
 const {data:{user},error:userError}=await client.auth.getUser();if(userError||!user)throw new Error('Session introuvable. Réessaie de te connecter.');
 userId=user.id;ready=true;
 $('accountBtn').textContent='Mon compte · Déconnexion';modal.classList.add('hidden');
 const {data,error:readError}=await client.from('student_progress').select('progress').eq('user_id',userId).maybeSingle();
 if(readError){console.error('DAR LUGHA progress restore:',readError.message);return;}
 if(data?.progress&&Object.keys(data.progress).length){window.DARLUGHA_SYNC?.setProgress(data.progress);}else{await syncNow();}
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
  if(mode==='signup'){
   const result=await accountRequest('signup',{username,password});
   setMode('login');showStatus(result.message||'Compte créé. Tu peux maintenant te connecter.');
  }else{
   const result=await accountRequest('login',{username,password});if(!result.session?.access_token||!result.session?.refresh_token)throw new Error('Le serveur n’a pas renvoyé de session valide. Vérifie le déploiement de la fonction account.');await activateSession(result.session);
  }
 }catch(err){showStatus(err.message,true);}finally{submit.disabled=false;}
});
window.addEventListener('darLugha:store',e=>{if(['profile','completed','due'].includes(e.detail?.key))scheduleSync();});
client.auth.onAuthStateChange((event,session)=>{if(session){userId=session.user?.id||userId;$('accountBtn').textContent='Mon compte · Déconnexion';}else{userId=null;ready=false;$('accountBtn').textContent='Se connecter';if(event==='SIGNED_OUT')window.DARLUGHA_SYNC?.setProgress({profile:{firstName:''},completed:[],due:{}});}});
(async()=>{const {data:{session},error}=await client.auth.getSession();if(error){console.error('DAR LUGHA session restore:',error.message);return;}if(session){try{await activateSession(session);}catch(err){console.error('DAR LUGHA session:',err.message);$('accountBtn').textContent='Se reconnecter';}}})();
})();