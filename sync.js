/* 段階英単語：記録の引き継ぎ（Supabase）。ログインは任意。ログインしていなければ何もしない。 */
(function(){
const CFG={url:'https://igsubphulmpkaqzyrlxg.supabase.co',key:'sb_publishable_QNxF7TlwB0omEnuutiUAnw_W9DzZsxk'};
let sb=null;
try{sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}})}catch(e){}
const ready=sb?sb.auth.getSession().then(r=>(r.data&&r.data.session)||null).catch(()=>null):Promise.resolve(null);
const adapter=uid=>({doc(path){const name=path.split('/').pop();return{
  async get(){const r=await sb.from('records').select('body').eq('user_id',uid).eq('name',name).maybeSingle();if(r.error)throw r.error;return{exists:!!r.data,data:()=>r.data?JSON.parse(r.data.body):{}}},
  async set(obj){const r=await sb.from('records').upsert({user_id:uid,name,body:JSON.stringify(obj),updated_at:new Date().toISOString()});if(r.error)throw r.error}}}});
// アプリ本体は window.claude の db / user を探すので、同じ形で渡す
window.claude={use:async n=>{const s=await ready;if(!s)return null;if(n==='db')return adapter(s.user.id);if(n==='user')return{id:async()=>s.user.id};return null}};
window.DKSYNC={sb,ready};
addEventListener('DOMContentLoaded',()=>{
  const $=id=>document.getElementById(id),box=$('syncBox');if(!box)return;
  if(!sb){box.hidden=true;return}
  const msg=t=>{$('syncMsg').textContent=t};
  ready.then(s=>{if(s){$('syncOut').hidden=true;$('syncIn').hidden=false;$('syncWho').textContent=(s.user.email||'ログイン中')+' でログイン中'}});
  $('syncSend').onclick=async()=>{const m=$('syncMail').value.trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m)){msg('メールアドレスを入れてください。');return}
    $('syncSend').disabled=true;msg('送信中…');
    try{const r=await sb.auth.signInWithOtp({email:m,options:{emailRedirectTo:location.origin+location.pathname}});
      if(r.error)throw r.error;msg('メールを送りました。届いたメールのリンクを、この端末で開いてください。（迷惑メールに入ることがあります）')}
    catch(e){msg(e&&e.status===429?'いまメールを送れる回数の上限です。1時間ほどしてからもう一度ためしてください。':'メールを送れませんでした。通信を確かめて、もう一度ためしてください。')}
    $('syncSend').disabled=false};
  $('syncBye').onclick=async()=>{try{await sb.auth.signOut()}catch(e){}location.reload()};
});
})();
