// Barbearia Jogador Caro · lógica do site do cliente (index.html) e do painel (admin.html)
// A página do painel define window.JC_PAGE = "admin" antes de carregar este arquivo.
/* ================= Utilidades ================= */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const brl=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(Number(v)||0);
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parseYmd=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const addDays=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const toMin=s=>{const[h,m]=s.split(':').map(Number);return h*60+m};
const fromMin=m=>`${pad(Math.floor(m/60))}:${pad(m%60)}`;
const digits=s=>String(s||'').replace(/\D/g,'');
const dOf=ts=>String(ts).slice(0,10), tOf=ts=>String(ts).slice(11,16);
const WD=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const WDS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const MS=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const fmtLong=s=>{const t=parseYmd(s).toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'});return t.charAt(0).toUpperCase()+t.slice(1)};
const fmtShort=s=>{const d=parseYmd(s);return `${pad(d.getDate())}/${pad(d.getMonth()+1)}`};
const initials=n=>String(n||'').split(/\s+/).filter(Boolean).slice(0,2).map(p=>p[0]).join('').toUpperCase();
const isEmail=s=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(s).trim());
function maskPhone(v){const d=digits(v).slice(0,11);if(d.length<=2)return d?`(${d}`:'';if(d.length<=6)return `(${d.slice(0,2)}) ${d.slice(2)}`;if(d.length<=10)return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7)}`}
function genCode(){const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='JC';for(let i=0;i<5;i++)s+=c[Math.floor(Math.random()*c.length)];return s}
const BRAND={visa:'Visa',master:'Mastercard',elo:'Elo',amex:'Amex',hipercard:'Hipercard',debvisa:'Visa Débito',debmaster:'Master Débito',debelo:'Elo Débito'};

/* ================= Logo ================= */
function crest(){return `<svg viewBox="0 0 120 140" aria-hidden="true"><path d="M60 2 L114 16 V62 C114 99 91 124 60 138 C29 124 6 99 6 62 V16 Z" fill="#0B0B0C"/><path d="M60 11 L105 23 V62 C105 94 86 115 60 128 C34 115 15 94 15 62 V23 Z" fill="none" stroke="#C9A24A" stroke-width="2.5"/><path d="M42 47 L39 30 L50 38 L60 25 L70 38 L81 30 L78 47 Z" fill="#C9A24A"/><rect x="41" y="50" width="38" height="3.5" fill="#C9A24A"/><text x="60" y="95" text-anchor="middle" font-family="'Big Shoulders Display',Impact,sans-serif" font-weight="900" font-size="40" fill="#C9A24A">JC</text><rect x="28" y="104" width="64" height="1.5" fill="#C9A24A" opacity=".7"/><text x="60" y="117" text-anchor="middle" font-family="'Barlow Condensed','Arial Narrow',sans-serif" font-weight="600" font-size="9.5" letter-spacing="2.5" fill="#FFFFFF">BARBEARIA</text></svg>`}
function crestBig(){return `<svg viewBox="0 0 120 140" aria-hidden="true"><path d="M60 2 L114 16 V62 C114 99 91 124 60 138 C29 124 6 99 6 62 V16 Z" fill="#141416" stroke="#2B2A27"/><path d="M60 11 L105 23 V62 C105 94 86 115 60 128 C34 115 15 94 15 62 V23 Z" fill="none" stroke="#C9A24A" stroke-width="1.6"/><path d="M60 17 L99 27.5 V62 C99 90 82 109 60 121 C38 109 21 90 21 62 V27.5 Z" fill="none" stroke="#C9A24A" stroke-width=".5" opacity=".6"/><path d="M42 47 L39 30 L50 38 L60 25 L70 38 L81 30 L78 47 Z" fill="#C9A24A"/><rect x="41" y="50" width="38" height="3.5" fill="#C9A24A"/><text x="60" y="95" text-anchor="middle" font-family="'Big Shoulders Display',Impact,sans-serif" font-weight="900" font-size="40" fill="#C9A24A">JC</text><rect x="28" y="104" width="64" height="1.2" fill="#C9A24A" opacity=".7"/><text x="60" y="116" text-anchor="middle" font-family="'Barlow Condensed','Arial Narrow',sans-serif" font-weight="600" font-size="8" letter-spacing="2.6" fill="#FFFFFF">BARBEARIA</text></svg>`}
$$('[data-crest]').forEach(e=>e.innerHTML=crest());


/* ================= Conexão ================= */
const CFG=window.JC_CONFIG||{};
// Duas páginas separadas: o site do cliente (index.html) e o painel da equipe (admin.html)
const ADMIN_PAGE=window.JC_PAGE==='admin';
const DEMO_QS=/[?&]demo(=|&|$)/.test(location.search)?'?demo':'';
const SITE_URL_REL='index.html'+DEMO_QS, ADMIN_URL_REL='admin.html'+DEMO_QS;
const DEMO=!!window.JC_DEMO;
const READY=DEMO||!!(CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY&&!/SEU-PROJETO|COLE-AQUI/.test(CFG.SUPABASE_URL+CFG.SUPABASE_ANON_KEY)&&window.supabase);
const sb=DEMO?window.JC_DEMO.client:READY?window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{storageKey:ADMIN_PAGE?'jc-equipe-sessao':'jc-cliente-sessao'}}):null;
// Sem faixa no topo. Para recomeçar a demonstração do zero, abra o endereço com ?demo&zerar
if(DEMO&&new URLSearchParams(location.search).has('zerar')){window.JC_DEMO.reset();location.replace(location.pathname+'?demo')}

async function callFn(name,body,token){
  if(DEMO)return window.JC_DEMO.fn(name,body);
  let res;
  try{res=await fetch(`${CFG.SUPABASE_URL}/functions/v1/${name}`,{method:'POST',headers:{'Content-Type':'application/json',apikey:CFG.SUPABASE_ANON_KEY,Authorization:`Bearer ${token||CFG.SUPABASE_ANON_KEY}`},body:JSON.stringify(body)})}
  catch(e){throw new Error('Sem conexão. Verifique sua internet e tente de novo.')}
  let data={};try{data=await res.json()}catch(e){}
  if(!res.ok){const err=new Error(data.error||'Não foi possível concluir. Tente novamente.');err.code=data.code;throw err}
  return data;
}

/* ================= Dados públicos ================= */
let SERVICES=[],BARBERS=[],SETTINGS={hours:{},slot_interval:30,whatsapp:'',address:''};
// Regras ajustáveis em Painel → Configurações → Para o cliente (valores padrão se o configuracoes.sql ainda não rodou)
const RULE_DEF={min_advance_min:10,max_days_ahead:60,cancel_hours:2,max_installments:3,installment_min:100,club_grace_days:5,breaks:{},instagram:''};
const RULES=()=>{const x={...RULE_DEF};const s=(ADMIN_PAGE?(typeof ADM!=='undefined'&&ADM.settings):SETTINGS)||{};for(const k in RULE_DEF)if(s[k]!=null)x[k]=s[k];return x};
const instMax=price=>Number(price)>=+RULES().installment_min?Math.max(1,+RULES().max_installments):1;
const hTxt=h=>+h===0?'até o horário marcado':+h%24===0&&+h>=24?`até ${+h/24} dia${+h>24?'s':''} antes`:`até ${+h} hora${+h>1?'s':''} antes`;
const instTxt=()=>{const r=RULES();return +r.max_installments>1?`até ${r.max_installments}x sem juros${+r.installment_min>0?' a partir de '+brl(r.installment_min):''}`:'crédito à vista ou débito'};
const BUSY={};
async function loadPublic(){
  const [s,b,st]=await Promise.all([
    sb.from('services').select('*').eq('active',true).order('sort').order('price'),
    sb.from('barbers').select('id,name,role,sort').eq('active',true).order('sort'),
    sb.from('settings').select('*').eq('id',1).single()]);
  if(s.error||b.error||st.error)throw(s.error||b.error||st.error);
  SERVICES=s.data;BARBERS=b.data;SETTINGS=st.data;
  // Vitrine: só nome, categoria e preço de venda (função pública do melhorias.sql). Sem ela, a seção fica escondida.
  const pr=await sb.rpc('public_products');PRODUCTS=pr.error?[]:(pr.data||[]);
  // Portfólio (recursos.sql). Sem a tabela, a seção fica escondida.
  const gl=await sb.from('gallery').select('*').eq('active',true).order('sort');GALLERY=gl.error?[]:(gl.data||[]);
  // Clube de assinaturas (clube.sql). Sem ele, a seção fica escondida.
  const pl=await sb.rpc('public_plans');PLANS=pl.error?[]:(pl.data||[]);
}
let PLANS=[];
let PRODUCTS=[];
/* ================= Área do cliente ================= */
// Login por e-mail + código de 6 dígitos (Supabase Auth, sem senha). Os dados vêm da função my_area (clientes.sql).
var ACC={user:null,data:null,step:'email',email:'',tab:'horarios',err:'',busy:false,cool:0,ready:false,missing:false};
const accFirst=()=>{const n=ACC.data?.account?.name||'';return n?n.split(' ')[0]:(ACC.user?.email||'').split('@')[0]};
async function accRole(){
  ACC.admin=false;if(!ACC.user)return false;
  try{const{data}=await sb.from('admins').select('user_id').eq('user_id',ACC.user.id).maybeSingle();ACC.admin=!!data}catch(e){}
  return ACC.admin;
}
async function accInit(){
  if(!sb||!sb.auth)return;
  try{const{data:{session}}=await sb.auth.getSession();ACC.user=session?.user||null;
    if(ACC.user&&await accRole()){await sb.auth.signOut();ACC.user=null;ACC.admin=false}
    if(ACC.user)await accLoad(true)}catch(e){}
  ACC.ready=true;accHeader();if(location.hash==='#minha-conta')accRender();
}
async function accLoad(quiet){
  const{data,error}=await sb.rpc('my_area');
  if(error){ACC.missing=/my_area|function|schema cache/i.test(error.message);ACC.data=null;if(!quiet&&!ACC.missing)toast(error.message);return}
  ACC.missing=false;ACC.data=data||{account:null,bookings:[],orders:[]};
  // Primeira vez: cria a conta já com o que o cliente digitou no agendamento
  if(!ACC.data.account&&ACC.user){
    const lb=(ACC.data.bookings||[]).find(b=>b.client_name||b.phone)||{};
    const row={user_id:ACC.user.id,email:ACC.user.email,name:bk.name.trim()||lb.client_name||'',phone:digits(bk.phone)||lb.phone||''};
    const{error:e2}=await sb.from('client_accounts').upsert(row);if(!e2)ACC.data.account={...row,prefs:'',birthday:null,whatsapp_ok:true,created_at:new Date().toISOString()};
  }
  accPrefill();
  if(typeof renderClub==='function'&&PLANS.length)renderClub();
}
// Dados da conta preenchem o agendamento e a sacola
function accPrefill(){
  const a=ACC.data?.account;if(!a||bk.result)return;
  if(!bk.name&&a.name)bk.name=a.name;if(!bk.phone&&a.phone)bk.phone=maskPhone(a.phone);if(!bk.email&&ACC.user?.email)bk.email=ACC.user.email;
}
function accHeader(){
  const l=$('#nav-acc');if(!l)return;
  l.href='#minha-conta';
  l.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>${ACC.user?esc(accFirst()):'Entrar'}`;
  l.title=ACC.user?'Minha conta':'Entrar na sua conta';
}
function accMode(on){document.body.classList.toggle('acct',on);$('#minha-conta').hidden=!on;if(on){accRender();window.scrollTo(0,0)}}
// Lembra o último e-mail usado neste aparelho e corrige erros comuns de digitação
const LAST_EMAIL='jc-ultimo-email';
const lastEmail=()=>{try{return localStorage.getItem(LAST_EMAIL)||''}catch(e){return''}};
const MAIL_DOM=['gmail.com','hotmail.com','outlook.com','yahoo.com.br','yahoo.com','icloud.com','live.com','uol.com.br','bol.com.br','terra.com.br'];
function lev(a,b){const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]}
function emailFix(em){
  const m=String(em||'').trim().toLowerCase().match(/^([^\s@]+)@([^\s@]+)$/);if(!m)return null;
  let dom=m[2].replace(/\.con$/,'.com').replace(/\.co$/,'.com').replace(/\.com\.br\.?$/,'.com.br');
  if(MAIL_DOM.includes(dom))return dom===m[2]?null:`${m[1]}@${dom}`;
  let best=null,bd=3;for(const d of MAIL_DOM){const x=lev(dom,d);if(x<bd){bd=x;best=d}}
  return best&&bd<=2?`${m[1]}@${best}`:null;
}
function mailApp(em){
  const d=String(em||'').split('@')[1]||'';
  if(/gmail/.test(d))return['Abrir o Gmail','https://mail.google.com/mail/u/0/#search/Jogador+Caro'];
  if(/hotmail|outlook|live|msn/.test(d))return['Abrir o Outlook','https://outlook.live.com/mail/'];
  if(/yahoo/.test(d))return['Abrir o Yahoo Mail','https://mail.yahoo.com/'];
  if(/icloud|me\.com|mac\.com/.test(d))return['Abrir o iCloud Mail','https://www.icloud.com/mail'];
  if(/uol/.test(d))return['Abrir o UOL Mail','https://email.uol.com.br/'];
  return null;
}
let accTick=null;
function accCoolTick(){
  clearInterval(accTick);
  accTick=setInterval(()=>{const b=$('[data-act="acc-resend"]');if(!b||ACC.step!=='code'){clearInterval(accTick);return}
    const left=Math.max(0,Math.ceil((ACC.cool-Date.now())/1000));b.disabled=!!left;b.textContent=left?`Reenviar em ${left}s`:'Reenviar código';if(!left)clearInterval(accTick)},1000);
}
async function accSend(){
  const em=$('#acc-email').value.trim().toLowerCase();
  if(!isEmail(em)){ACC.err='Informe um e-mail válido.';return accRender()}
  ACC.busy=true;ACC.err='';accRender();
  const{error}=await sb.auth.signInWithOtp({email:em,options:{shouldCreateUser:true,emailRedirectTo:siteBase()+'#minha-conta'}});
  ACC.busy=false;
  if(error){ACC.err=/rate|seconds|security purposes/i.test(error.message)?'Aguarde um minuto antes de pedir outro código.':/signups? not allowed|disabled/i.test(error.message)?'O cadastro de clientes ainda não foi liberado pela barbearia.':'Não foi possível enviar o código. Confira o e-mail e tente de novo.';return accRender()}
  ACC.email=em;ACC.step='code';ACC.cool=Date.now()+60000;accRender();accCoolTick();setTimeout(()=>$('#acc-code')?.focus(),50);
}
async function accVerify(){
  const code=digits($('#acc-code').value);
  if(code.length!==6){ACC.err='Digite os 6 números do código.';return accRender()}
  ACC.busy=true;ACC.err='';accRender();
  const{data,error}=await sb.auth.verifyOtp({email:ACC.email,token:code,type:'email'});
  if(error){ACC.busy=false;ACC.err='Código incorreto ou vencido. Confira o e-mail ou peça outro código.';return accRender()}
  ACC.user=data?.user||data?.session?.user||(await sb.auth.getSession()).data.session?.user;
  // O login do site é só para clientes. A equipe entra pelo endereço do painel (admin.html).
  if(await accRole()){await sb.auth.signOut();ACC.user=null;ACC.admin=false;ACC.busy=false;ACC.step='email';ACC.err='Este e-mail é da equipe da barbearia. Para entrar no painel, use o endereço do painel (admin.html).';accHeader();return accRender()}
  try{localStorage.setItem(LAST_EMAIL,ACC.email)}catch(e){}
  await accLoad();ACC.busy=false;ACC.step='email';ACC.tab=ACC.data?.account?.name&&ACC.data?.account?.phone?'horarios':'dados';
  accHeader();accRender();$('#minha-conta').scrollIntoView({block:'start'});toast(`Bem-vindo, ${accFirst()}!`);renderClub();
  if(ACC.pendingPlan)clubJoin(ACC.pendingPlan);
}
async function accLogout(){await sb.auth.signOut();ACC.user=null;ACC.admin=false;ACC.data=null;admUser=null;ACC.step='email';accHeader();accRender();renderClub();toast('Você saiu da sua conta')}
function icsFor(b){
  const st=String(b.starts_at).slice(0,16).replace(/[-:]/g,'')+'00',en=(()=>{const d=new Date(String(b.starts_at).slice(0,16)+':00Z');d.setUTCMinutes(d.getUTCMinutes()+Number(b.duration||30));return d.toISOString().slice(0,16).replace(/[-:]/g,'')+'00'})();
  const txt=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Jogador Caro//Agenda//PT','BEGIN:VEVENT',`UID:${b.id}@jogadorcaro`,`DTSTAMP:${new Date().toISOString().replace(/[-:]/g,'').slice(0,15)}Z`,`DTSTART;TZID=America/Sao_Paulo:${st}`,`DTEND;TZID=America/Sao_Paulo:${en}`,`SUMMARY:${b.service_name} · Barbearia Jogador Caro`,`DESCRIPTION:Com ${b.barber_name||'a equipe'}. Código ${b.code}.`,`LOCATION:${(SETTINGS.address||'').replace(/[,;]/g,' ')}`,'BEGIN:VALARM','TRIGGER:-PT2H','ACTION:DISPLAY','DESCRIPTION:Seu horário na barbearia','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type:'text/calendar'}));a.download=`jogador-caro-${b.code}.ics`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
}
function accRender(){
  const R=$('#acc-root');if(!R)return;
  if(!ACC.ready){R.innerHTML='<p class="loading">Carregando</p>';return}
  if(!READY){R.innerHTML='<div class="empty-note">A área do cliente será liberada assim que a barbearia concluir a configuração.</div>';return}
  if(!ACC.user){R.innerHTML=accLoginHTML();onSubmit('#acc-f1',accSend);onSubmit('#acc-f2',accVerify);
    const ei=$('#acc-email'),sg=$('#acc-sugg');
    if(ei&&sg){const upd=()=>{const f=emailFix(ei.value);sg.hidden=!f;if(f)sg.innerHTML=`Você quis dizer <button type="button" class="lnk" data-act="acc-fix" data-e="${esc(f)}">${esc(f)}</button>?`};ei.addEventListener('input',upd);ei.addEventListener('blur',upd);upd()}
    if(ACC.step==='code')accCoolTick();
    const c=$('#acc-code');if(c)c.oninput=()=>{c.value=digits(c.value).slice(0,6);if(c.value.length===6&&!ACC.busy)$('#acc-f2').requestSubmit()};return}
  if(ACC.missing)return R.innerHTML=`<div class="acc-card"><h3>Área do cliente em preparação</h3><p style="color:var(--muted)">A barbearia ainda está terminando de configurar as contas de clientes. Enquanto isso, consulte seus horários em <a href="#meus-horarios" data-act="acc-guest">Meus horários</a>.</p><button class="btn btn-ghost btn-sm" data-act="acc-logout">Sair</button></div>`;
  R.innerHTML=accAreaHTML();accBind();
}
function accLoginHTML(){
  const perks=[['Agende mais rápido','Seus dados já vêm preenchidos.'],['Seus horários em um lugar','Próximos, histórico e pagamentos pendentes.'],['Repita o corte com um toque','Mesmo serviço e mesmo barbeiro.'],['O barbeiro já sabe como você gosta','Suas preferências aparecem para ele antes de começar.']];
  const left=Math.max(0,Math.ceil((ACC.cool-Date.now())/1000));
  return `<div class="acc-login">
    <div class="acc-pitch"><div class="eyebrow"><span class="rule"></span>Área do cliente</div><h2>Sua conta na <em>Jogador Caro</em></h2>
      <ul class="acc-perks">${perks.map(([t,d])=>`<li><span class="ck"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><span><b>${t}</b>${d}</span></li>`).join('')}</ul></div>
    <div class="acc-card">
      ${ACC.step==='email'?`<h3>Entrar ou criar conta</h3><p class="sub">Sem senha: enviamos um código de 6 números para o seu e-mail.</p>
        <form id="acc-f1" class="stack" novalidate><div class="fld"><label for="acc-email">E-mail</label><input class="inp" id="acc-email" type="email" autocomplete="email" value="${esc(ACC.email||bk.email||lastEmail()||'')}" placeholder="voce@email.com" autocapitalize="off" spellcheck="false"><p class="acc-sugg" id="acc-sugg" hidden></p></div>
        <div class="err-msg">${esc(ACC.err)}</div><button class="btn btn-gold" type="submit" ${ACC.busy?'disabled':''}>${ACC.busy?'Enviando…':'Receber código'}</button></form>
        <p class="acc-alt">Use o mesmo e-mail dos seus agendamentos para ver o histórico.</p>`
      :`<h3>Digite o código</h3><p class="sub">Enviamos para <b>${esc(ACC.email)}</b>. Confira também a caixa de spam.</p>
        <form id="acc-f2" class="stack" novalidate><div class="fld"><label for="acc-code">Código de 6 números</label><input class="inp acc-code" id="acc-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></div>
        ${DEMO?'<p class="demo-tip">Demonstração: o código é <b>123456</b>. Para ver um histórico de exemplo, entre com <b>lucas.silva@email.com</b>.</p>':''}
        <div class="err-msg">${esc(ACC.err)}</div><button class="btn btn-gold" type="submit" ${ACC.busy?'disabled':''}>${ACC.busy?'Entrando…':'Entrar'}</button></form>
        ${(()=>{const m=mailApp(ACC.email);return m&&!DEMO?`<a class="btn btn-line acc-mail" href="${m[1]}" target="_blank" rel="noopener">${m[0]}</a>`:''})()}
        <div class="acc-alt" style="display:flex;gap:14px;flex-wrap:wrap"><button type="button" class="lnk" data-act="acc-back">Trocar e-mail</button><button type="button" class="lnk" data-act="acc-resend" ${left?'disabled':''}>${left?`Reenviar em ${left}s`:'Reenviar código'}</button></div>`}
      <p class="acc-alt" style="border-top:1px solid var(--line);padding-top:14px;margin-top:18px">Prefere sem cadastro? <a href="#meus-horarios" data-act="acc-guest">Consulte pelo celular e e-mail</a>.</p>
    </div></div>`;
}
function accAreaHTML(){
  const d=ACC.data||{bookings:[],orders:[]},a=d.account||{},now=nowStamp();
  const up=d.bookings.filter(b=>b.status==='confirmado'&&String(b.starts_at).slice(0,16)>=now).sort((x,y)=>x.starts_at<y.starts_at?-1:1);
  const past=d.bookings.filter(b=>!up.includes(b));
  const done=d.bookings.filter(b=>b.status==='concluido'||(b.status==='confirmado'&&String(b.starts_at).slice(0,16)<now));
  const last=done[0],next=up[0];
  const openOrd=d.orders.filter(o=>o.status==='novo'||o.status==='separado');
  const cst=clubState(d.subscription);
  const tabs=[['horarios','Próximos horários',up.length],['historico','Histórico',0],['pedidos','Pedidos da loja',openOrd.length],...(PLANS.length||d.subscription?[['clube','Clube',cst==='pendente'||cst==='atrasada'||cst==='inadimplente'?'!':0]]:[]),['dados','Meus dados',0]];
  const incomplete=!a.name||!a.phone;
  let body='';
  if(ACC.tab==='horarios')body=up.length?`<div class="acc-list">${up.map(b=>accBookingCard(b,true)).join('')}</div>`:`<div class="acc-empty"><p>Você não tem horários marcados.</p><button class="btn btn-gold" data-act="acc-book">Agendar horário</button></div>`;
  if(ACC.tab==='historico')body=past.length?`<div class="acc-list">${past.map(b=>accBookingCard(b,false)).join('')}</div>`:`<div class="acc-empty"><p>Seu histórico aparece aqui depois do primeiro atendimento.</p></div>`;
  if(ACC.tab==='pedidos')body=d.orders.length?`<div class="acc-list">${d.orders.map(o=>{const [l,c]={novo:['Recebido','gold'],separado:['Pronto para retirar','gold'],entregue:['Entregue','ok'],cancelado:['Cancelado','neutral']}[o.status]||[o.status,'neutral'];return `<article class="acc-item"><div class="acc-date"><b>${pad(new Date(o.created_at).getDate())}</b><span>${MS[new Date(o.created_at).getMonth()]}</span></div><div class="acc-info"><h4>Pedido ${esc(o.code)} <span class="pill ${c}">${l}</span></h4><p>${o.items.map(i=>`${i.qty}x ${esc(i.name)}`).join(' · ')}</p><small>${o.pickup==='horario'?'Retirada no seu próximo horário':'Retirada na barbearia'} · pagamento na retirada</small></div><div class="acc-acts"><b class="num" style="color:var(--gold);font-family:var(--f-display);font-size:20px">${brl(o.total)}</b></div></article>`}).join('')}</div>`:`<div class="acc-empty"><p>Nenhum pedido ainda. Os pedidos feitos com a conta aberta aparecem aqui.</p><button class="btn btn-ghost" data-act="acc-shop">Ver a loja</button></div>`;
  if(ACC.tab==='clube')body=accClubHTML();
  if(ACC.tab==='dados')body=`<form id="acc-prof" class="stack acc-form" novalidate>
      <div class="grid2"><div class="fld"><label for="ap-name">Nome completo</label><input class="inp" id="ap-name" autocomplete="name" value="${esc(a.name||'')}"></div>
      <div class="fld"><label for="ap-phone">Celular (WhatsApp)</label><input class="inp" id="ap-phone" inputmode="tel" autocomplete="tel" value="${esc(maskPhone(a.phone||''))}" placeholder="(11) 98765-4321"></div></div>
      <div class="grid2"><div class="fld"><label for="ap-email">E-mail</label><input class="inp" id="ap-email" value="${esc(ACC.user.email)}" readonly></div>
      <div class="fld"><label for="ap-bday">Aniversário (opcional)</label><input class="inp" id="ap-bday" type="date" value="${esc(a.birthday||'')}"></div></div>
      <div class="fld"><label for="ap-prefs">Como você gosta do seu corte</label><textarea class="inp" id="ap-prefs" rows="4" maxlength="500" placeholder="Ex.: degradê baixo na 1, topo com 4 cm na tesoura, barba alinhada sem tirar volume.">${esc(a.prefs||'')}</textarea><small style="color:var(--muted)">O barbeiro vê isso antes de começar o atendimento.</small></div>
      <label style="display:flex;gap:10px;align-items:center;color:var(--muted-d)"><input type="checkbox" id="ap-wa" ${a.whatsapp_ok!==false?'checked':''}> Quero receber lembretes e novidades pelo WhatsApp</label>
      <div class="err-msg" id="ap-err"></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-gold" type="submit">Salvar dados</button><button type="button" class="btn btn-ghost" data-act="acc-logout">Sair da conta</button></div></form>`;
  return `<div class="acc-head">
      <div class="acc-avatar">${esc(initials(a.name||ACC.user.email))}</div>
      <div style="min-width:0"><div class="eyebrow" style="margin:0">Área do cliente</div><h2>Olá, ${esc(accFirst())}</h2><p>${esc(ACC.user.email)}</p></div>
      <div class="acc-head-acts"><button class="btn btn-gold" data-act="acc-book">Agendar horário</button><button class="btn btn-ghost btn-sm" data-act="acc-logout">Sair</button></div>
    </div>
    ${incomplete&&ACC.tab!=='dados'?`<div class="acc-banner"><span>Complete seu cadastro com nome e celular para agendar ainda mais rápido.</span><button class="btn btn-gold btn-sm" data-act="acc-tab" data-id="dados">Completar</button></div>`:''}
    <div class="acc-stats">
      <div><span>Próximo horário</span><b>${next?`${fmtShort(dOf(next.starts_at))} · ${tOf(next.starts_at)}`:'—'}</b></div>
      <div><span>Atendimentos</span><b>${done.length}</b></div>
      <div><span>Último corte</span><b>${last?esc(last.service_name):'—'}</b></div>
      ${last?`<div class="acc-again"><button class="btn btn-ghost btn-sm" data-act="acc-repeat" data-id="${last.id}">Repetir último corte</button></div>`:''}
    </div>
    <div class="gal-filter acc-tabs" role="tablist">${tabs.map(([k,l,n])=>`<button type="button" role="tab" data-act="acc-tab" data-id="${k}" aria-pressed="${ACC.tab===k}" aria-selected="${ACC.tab===k}">${l}${n?`<span>${n}</span>`:''}</button>`).join('')}</div>
    <div class="acc-body">${body}</div>`;
}
function accBookingCard(b,future){
  const d=parseYmd(dOf(b.starts_at));
  const pay=b.subscription_id&&b.status!=='cancelado'?'<span class="pill gold">Plano do clube</span>':b.pay_status==='pago'?'<span class="pill ok">Pago</span>':b.status==='cancelado'?'':b.payment==='pix'&&b.pay_status==='aguardando'?'<span class="pill warn">Pix pendente</span>':b.payment==='local'?'<span class="pill neutral">Pagar na barbearia</span>':'';
  const st=b.status==='cancelado'?'<span class="pill neutral">Cancelado</span>':b.status==='concluido'?'<span class="pill ok">Concluído</span>':'';
  const canCancel=future&&String(b.starts_at).slice(0,16)>=nowStamp(60*RULES().cancel_hours);
  return `<article class="acc-item ${b.status==='cancelado'?'off':''}"><div class="acc-date"><b>${pad(d.getDate())}</b><span>${MS[d.getMonth()]}</span></div>
    <div class="acc-info"><h4>${esc(b.service_name)} ${st}${pay}</h4><p>${fmtLong(dOf(b.starts_at))} às ${tOf(b.starts_at)} · com ${esc(b.barber_name||'a equipe')}</p><small>Código ${esc(b.code)} · ${brl(b.price)}</small></div>
    <div class="acc-acts">${future?`${b.payment==='pix'&&b.pay_status==='aguardando'&&b.pix_qr?`<button class="btn btn-gold btn-sm" data-act="acc-pix" data-id="${b.id}">Pagar com Pix</button>`:''}<button class="btn btn-ghost btn-sm" data-act="acc-ics" data-id="${b.id}">Adicionar à agenda</button>${canCancel?`<button class="btn btn-ghost btn-sm" data-act="acc-cancel" data-id="${b.id}">Cancelar</button>`:''}`
      :`${b.service_id&&svcById(b.service_id)?`<button class="btn btn-ghost btn-sm" data-act="acc-repeat" data-id="${b.id}">Repetir</button>`:''}`}</div></article>`;
}
function nowStamp(plusMin=0){const d=new Date(Date.now()+plusMin*60000);return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`}
function accBind(){
  const ph=$('#ap-phone');if(ph)ph.oninput=()=>{ph.value=maskPhone(ph.value)};
  onSubmit('#acc-prof',async()=>{
    const name=$('#ap-name').value.trim(),phone=digits($('#ap-phone').value),err=$('#ap-err');
    if(name.length<3){err.textContent='Informe seu nome completo.';return}
    if(phone&&phone.length<10){err.textContent='Informe o celular com DDD.';return}
    const row={user_id:ACC.user.id,email:ACC.user.email,name,phone,birthday:$('#ap-bday').value||null,prefs:$('#ap-prefs').value.trim(),whatsapp_ok:$('#ap-wa').checked};
    const{error}=await sb.from('client_accounts').upsert(row);
    if(error){err.textContent='Não foi possível salvar: '+error.message;return}
    ACC.data.account={...(ACC.data.account||{}),...row};bk.name=bk.name||name;bk.phone=bk.phone||maskPhone(phone);
    accHeader();ACC.tab='horarios';accRender();toast('Dados salvos');
    if(ACC.pendingPlan)clubJoin(ACC.pendingPlan);
  });
}
function accFind(id){return (ACC.data?.bookings||[]).find(b=>b.id===id)}
function accRepeat(id){
  const b=accFind(id);if(!b)return;location.hash='agendar';stopPoll();bk=freshBk();accPrefill();
  if(svcById(b.service_id)){bk.serviceId=b.service_id;bk.step=2;if(barberById(b.barber_id)){bk.barberId=b.barber_id;bk.step=3}}
  renderWizard();setTimeout(()=>$('#agendar').scrollIntoView({block:'start'}),60);
}
async function accResend(){
  if(Date.now()<ACC.cool)return;ACC.busy=true;accRender();
  const{error}=await sb.auth.signInWithOtp({email:ACC.email,options:{shouldCreateUser:true,emailRedirectTo:siteBase()+'#minha-conta'}});
  ACC.busy=false;ACC.err=error?'Aguarde um minuto antes de pedir outro código.':'';if(!error){ACC.cool=Date.now()+60000;toast('Código reenviado')}accRender();accCoolTick();
}

/* ================= Clube de assinaturas ================= */
// Situação calculada pela data "pago até" (mesma regra do supabase/clube.sql)
function clubState(s){const t=ymd(new Date());if(!s)return null;if(s.status==='cancelada')return'cancelada';if(!s.paid_until)return'pendente';
  if(String(s.paid_until)>=t)return s.auto_renew?'ativa':'encerrando';if(!s.auto_renew)return'cancelada';return String(s.paid_until)>=ymd(addDays(new Date(),-RULES().club_grace_days))?'atrasada':'inadimplente'}
const CLUB_ST={ativa:['Ativa','ok'],atrasada:['Pagamento atrasado','warn'],inadimplente:['Suspensa por atraso','bad'],encerrando:['Cancelada · vale até o fim do mês','neutral'],pendente:['Aguardando pagamento','warn'],cancelada:['Encerrada','neutral']};
const clubPillHTML=st=>{const[l,c]=CLUB_ST[st]||[st,'neutral'];return `<span class="pill ${c}">${l}</span>`};
const clubOk=st=>st==='ativa'||st==='atrasada'||st==='encerrando';
const CHK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';
function joinPt(a){a=a.filter(Boolean);return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' e '+a[a.length-1]}
function planLines(p,cls){
  const L=[`<b>${p.uses_per_month?`${p.uses_per_month} atendimentos por mês`:'Atendimentos ilimitados'}</b>`];
  if((p.service_names||[]).length)L.push(`Inclui ${esc(joinPt(p.service_names))}`);
  if(+p.product_discount)L.push(`<b>${+p.product_discount}% de desconto</b> nos produtos`);
  String(p.perks||'').split('\n').map(x=>x.trim()).filter(Boolean).forEach(x=>L.push(esc(x)));
  return `<ul${cls?` class="${cls}"`:''}>${L.map(x=>`<li>${CHK}<span>${x}</span></li>`).join('')}</ul>`;
}
function planCard(p,mine){
  return `<article class="plan ${p.featured?'featured':''} ${mine?'mine':''}">${mine?'<span class="ribbon">Seu plano</span>':p.featured?'<span class="ribbon">Mais escolhido</span>':''}
    <div><h3>${esc(p.name)}</h3>${p.description?`<p class="pdesc">${esc(p.description)}</p>`:''}</div>
    <div class="pprice"><b class="num">${brl(p.price)}</b><span>por mês</span></div>
    ${planLines(p)}
    ${mine?'<a class="btn btn-ghost" href="#minha-conta" data-act="club-mine">Ver minha assinatura</a>':`<button class="btn ${p.featured?'btn-gold':'btn-ghost'}" data-act="club-join" data-id="${p.id}">Assinar</button>`}</article>`;
}
function renderClub(){
  const has=PLANS.length>0;$('#clube').hidden=!has;$('#nav-club').hidden=!has;if(!has)return;
  const s=ACC.data?.subscription,st=clubState(s),mineId=s&&st!=='cancelada'?s.plan?.id:null;
  $('#plans').innerHTML=PLANS.map(p=>planCard(p,p.id===mineId)).join('');armReveal();
}
// Assinar: pede login e nome/celular antes
async function clubJoin(id){
  if(!PLANS.find(p=>p.id===id))return;
  if(!ACC.user){ACC.pendingPlan=id;location.hash='minha-conta';toast('Entre ou crie sua conta para assinar o clube.');return}
  const a=ACC.data?.account||{};
  if(!a.name||!a.phone){ACC.pendingPlan=id;ACC.tab='dados';location.hash='minha-conta';accRender();toast('Complete seu nome e celular para assinar.');return}
  ACC.pendingPlan=null;
  const{error}=await sb.rpc('club_subscribe',{p_plan:id});
  if(error){toast(error.message);return}
  await accLoad(true);ACC.tab='clube';location.hash='minha-conta';accRender();renderClub();window.scrollTo(0,0);
  toast('Assinatura criada. Agora escolha como pagar a mensalidade.');
}
async function clubToken(){try{return(await sb.auth.getSession()).data.session?.access_token}catch(e){return null}}
async function clubCheckout(){
  try{const data=await callFn('club-billing',{action:'checkout',back_url:siteBase()+'#minha-conta'},await clubToken());
    if(data.url){location.href=data.url;return}
    await accLoad(true);accRender();renderClub();toast('Cartão aprovado (demonstração). Assinatura ativa!');
  }catch(err){toast(err.message)}
}
function clubCancel(){
  const s=ACC.data?.subscription;if(!s)return;const st=clubState(s);
  const txt=st==='pendente'||st==='inadimplente'||st==='atrasada'?'A assinatura será encerrada agora.':`Nada mais será cobrado. Você continua com os benefícios até ${fmtShort(String(s.paid_until))}.`;
  confirmBox('Cancelar assinatura do clube?',txt,'Cancelar assinatura',async()=>{
    try{
      let r='usar_club_billing';
      if(!(s.billing==='automatico'&&s.auto_renew)){const{data,error}=await sb.rpc('club_cancel_mine');if(error)throw error;r=data}
      if(r==='usar_club_billing')await callFn('club-billing',{action:'cancel'},await clubToken());
      await accLoad(true);accRender();renderClub();toast('Assinatura cancelada');
    }catch(err){toast('Não foi possível cancelar: '+(err.message||err))}
  });
}
// O plano do cliente cobre este serviço? (o servidor confere de novo ao agendar)
function clubCovers(serviceId){
  const s=ACC.data?.subscription;if(!s||!clubOk(clubState(s))||!s.plan)return null;
  if(!(s.plan.service_ids||[]).includes(serviceId))return null;
  const lim=s.plan.uses_per_month;if(lim&&s.used>=lim)return null;
  return s;
}
function accClubHTML(){
  const s=ACC.data?.subscription,st=clubState(s);
  if(!s||st==='cancelada'){
    return `${s?`<div class="acc-banner"><span>Sua assinatura do <b>${esc(s.plan?.name||'clube')}</b> foi encerrada. Assine de novo quando quiser.</span></div>`:''}
      <p style="color:var(--muted);margin:0 0 26px">Escolha um plano. Depois de assinar, você paga a mensalidade no cartão (cobrança automática todo mês) ou na barbearia.</p>
      ${PLANS.length?`<div class="plans">${PLANS.map(p=>planCard(p,false)).join('')}</div>`:'<div class="acc-empty"><p>Nenhum plano disponível no momento.</p></div>'}`;
  }
  const p=s.plan||{},lim=p.uses_per_month,until=s.paid_until?fmtLong(String(s.paid_until)):'—';
  const auto=s.billing==='automatico'&&s.auto_renew;
  const payLine=st==='pendente'?'Pague a primeira mensalidade para liberar os benefícios.'
    :st==='atrasada'?`A mensalidade venceu em ${fmtShort(String(s.paid_until))}. Os benefícios continuam por até ${RULES().club_grace_days} dias.`
    :st==='inadimplente'?'Os benefícios estão suspensos até o pagamento da mensalidade.'
    :st==='encerrando'?`Você cancelou. Os benefícios valem até ${fmtShort(String(s.paid_until))}.`
    :auto?`Próxima cobrança automática no cartão em ${fmtShort(ymd(addDays(parseYmd(String(s.paid_until)),1)))}.`:`Renove até ${fmtShort(String(s.paid_until))}, na barbearia ou no cartão.`;
  const needPay=st==='pendente'||st==='atrasada'||st==='inadimplente';
  return `<div class="club-box">
    <div class="acc-card stack" style="gap:14px">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><div class="eyebrow" style="margin:0">Seu plano</div><h3 style="margin:4px 0 0">${esc(p.name||'Clube')}</h3></div>${clubPillHTML(st)}</div>
      <p style="color:var(--muted);margin:0">${payLine}</p>
      <div class="club-kv">
        <div><span>Mensalidade</span><b class="num">${brl(p.price)}</b></div>
        <div><span>Pagamento</span><b>${auto?'Cartão · automático todo mês':'Na barbearia (Pix, cartão ou dinheiro)'}</b></div>
        <div><span>Válido até</span><b>${esc(until)}</b></div>
        ${+p.product_discount?`<div><span>Desconto nos produtos</span><b>${+p.product_discount}%</b></div>`:''}
      </div>
      <div><div style="display:flex;justify-content:space-between;font-size:14px"><span style="color:var(--muted)">Uso neste mês</span><b>${lim?`${s.used} de ${lim}`:`${s.used} · ilimitado`}</b></div>
        ${lim?`<div class="club-meter" role="progressbar" aria-label="Uso do plano no mês" aria-valuemin="0" aria-valuemax="${lim}" aria-valuenow="${s.used}"><i style="width:${Math.min(100,s.used/lim*100)}%"></i></div>`:''}</div>
      <div class="club-acts">
        ${clubOk(st)?'<button class="btn btn-gold" data-act="acc-book">Agendar pelo plano</button>':''}
        ${needPay||(!auto&&st!=='encerrando')?`<button class="btn ${needPay?'btn-gold':'btn-ghost'}" data-act="club-checkout">${needPay?'Pagar no cartão':'Ativar cobrança automática'}</button>`:''}
        ${s.auto_renew||st==='pendente'?'<button class="btn btn-ghost btn-sm" data-act="club-cancel">Cancelar assinatura</button>':''}
      </div>
      ${needPay?'<p style="color:var(--muted);font-size:14px;margin:0">Prefere pagar na barbearia? É só pagar no seu próximo atendimento.</p>':''}
    </div>
    <div class="stack" style="gap:16px">
      <div class="acc-card"><h3 style="font-size:22px">O que está incluído</h3>${planLines(p,'club-inc')}</div>
      <div class="acc-card"><h3 style="font-size:22px">Últimos usos</h3>${(s.uses||[]).length?`<div class="club-kv" style="margin-top:8px">${s.uses.map(u=>`<div><span>${fmtShort(String(u.used_on))}</span><b>${esc(u.service_name)}</b></div>`).join('')}</div>`:'<p style="color:var(--muted);margin:8px 0 0">Os atendimentos feitos pelo plano aparecem aqui.</p>'}</div>
    </div></div>`;
}

/* ================= Loja ================= */
// Sem foto, cada produto ganha uma embalagem desenhada com as cores da casa
const PACK_COLORS=[['#151517','#C9A24A','#F1EEE6'],['#ECE4D3','#8C6A1F','#1B1A17'],['#1E3A31','#D8B86A','#F1EEE6'],['#4A1C20','#D8B86A','#F1EEE6'],['#1C2943','#C9A24A','#F1EEE6'],['#2A2925','#E2C27A','#F1EEE6']];
function hashStr(s){let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)}
function packOf(p){if(p.pack)return p.pack;const n=(p.name+' '+p.category).toLowerCase();return /spray/.test(n)?'spray':/óleo|oleo|minoxidil/.test(n)?'oleo':/shampoo|pó |po |tônico|tonico/.test(n)?'frasco':/balm|bisnaga|gel efeito/.test(n)?'bisnaga':/pomada|lata|cerveja|refrigerante/.test(n)?'lata':'pote'}
function packSVG(p){
  const [bg,gold,ink]=PACK_COLORS[hashStr(p.name)%PACK_COLORS.length];
  const w=String(p.name).toUpperCase().replace(/\s*\d+\s*ML/,'').split(/\s+/).filter(Boolean);
  const l1=w[0]||'',l2=w.slice(1,3).join(' '),uid='pk'+hashStr(p.id||p.name);
  const cap=bg==='#ECE4D3'?'#151517':gold;
  const lbl=y=>`<text x="100" y="${y}" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="600" font-size="7.5" letter-spacing="2.4" fill="${gold}">JOGADOR CARO</text><text x="100" y="${y+19}" text-anchor="middle" font-family="Playfair Display,serif" font-size="${l1.length>8?13:l1.length>5?15:18}" font-weight="700" fill="${ink}">${esc(l1)}</text>${l2?`<text x="100" y="${y+32}" text-anchor="middle" font-family="Barlow Condensed,sans-serif" font-weight="600" font-size="${l2.length>14?7.5:9}" letter-spacing="1.3" fill="${ink}" opacity=".78">${esc(l2)}</text>`:''}`;
  const gl=`url(#${uid})`,body=(d)=>`<path d="${d}" fill="${bg}"/><path d="${d}" fill="${gl}"/>`;
  const shapes={
    pote:`<rect x="46" y="60" width="108" height="26" rx="6" fill="${cap}"/><rect x="46" y="60" width="108" height="26" rx="6" fill="${gl}"/><rect x="46" y="80" width="108" height="5" fill="#000" opacity=".25"/>${body('M42 86h116v94a12 12 0 0 1-12 12H54a12 12 0 0 1-12-12z')}<rect x="42" y="104" width="116" height="62" fill="#fff" opacity=".05"/><line x1="42" y1="104" x2="158" y2="104" stroke="${gold}" stroke-width="1.2"/><line x1="42" y1="166" x2="158" y2="166" stroke="${gold}" stroke-width="1.2"/>${lbl(120)}`,
    lata:`${body('M28 118h144v52a14 14 0 0 1-14 14H42a14 14 0 0 1-14-14z')}<rect x="24" y="100" width="152" height="26" rx="9" fill="${cap}"/><rect x="24" y="100" width="152" height="26" rx="9" fill="${gl}"/><rect x="24" y="121" width="152" height="4" fill="#000" opacity=".3"/>${lbl(140)}`,
    bisnaga:`<rect x="58" y="26" width="84" height="12" rx="2" fill="${cap}"/><path d="M60 30h80M60 34h80" stroke="#000" stroke-opacity=".25"/>${body('M58 38h84l-12 132H70z')}<rect x="80" y="170" width="40" height="24" rx="4" fill="${cap}"/><rect x="80" y="170" width="40" height="24" rx="4" fill="${gl}"/>${lbl(84)}`,
    frasco:`<rect x="80" y="26" width="40" height="28" rx="4" fill="${cap}"/><rect x="80" y="26" width="40" height="28" rx="4" fill="${gl}"/><rect x="88" y="54" width="24" height="10" fill="${bg}"/>${body('M74 64h52c10 0 20 8 20 20v96a12 12 0 0 1-12 12H66a12 12 0 0 1-12-12V84c0-12 10-20 20-20z')}<line x1="54" y1="102" x2="146" y2="102" stroke="${gold}" stroke-width="1.2"/><line x1="54" y1="166" x2="146" y2="166" stroke="${gold}" stroke-width="1.2"/>${lbl(120)}`,
    spray:`<rect x="88" y="16" width="24" height="12" rx="3" fill="#0E0E10"/><rect x="108" y="19" width="12" height="5" rx="2" fill="#0E0E10"/><path d="M70 50c0-14 12-22 30-22s30 8 30 22z" fill="${cap}"/><path d="M70 50c0-14 12-22 30-22s30 8 30 22z" fill="${gl}"/>${body('M66 50h68v132a12 12 0 0 1-12 12H78a12 12 0 0 1-12-12z')}${lbl(104)}`,
    oleo:`<rect x="88" y="16" width="24" height="34" rx="12" fill="#0E0E10"/><rect x="80" y="46" width="40" height="20" rx="3" fill="${cap}"/><rect x="80" y="46" width="40" height="20" rx="3" fill="${gl}"/>${body('M74 66h52c8 0 14 6 14 14v100a12 12 0 0 1-12 12H72a12 12 0 0 1-12-12V80c0-8 6-14 14-14z')}${lbl(108)}`};
  return `<svg viewBox="0 0 200 210" role="img" aria-label="${esc(p.name)}"><defs><linearGradient id="${uid}" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".28" stop-color="#fff" stop-opacity=".13"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".42"/></linearGradient></defs><ellipse cx="100" cy="198" rx="62" ry="7" fill="#000" opacity=".45"/>${shapes[packOf(p)]||shapes.pote}</svg>`;
}
const prodVis=p=>p.image_url?`<img src="${esc(p.image_url)}" alt="${esc(p.name)}" loading="lazy" decoding="async">`:packSVG(p);
const LOJA=()=>PRODUCTS.length>0&&PRODUCTS[0].available!==undefined;
let shopCat='all',BAG={},bagDone=null,bagPickup='balcao';
try{BAG=JSON.parse(localStorage.getItem('jc-bag'))||{}}catch(e){BAG={}}
function bagSave(){try{localStorage.setItem('jc-bag',JSON.stringify(BAG))}catch(e){}}
const prodById=id=>PRODUCTS.find(p=>p.id===id);
const bagCount=()=>Object.values(BAG).reduce((a,b)=>a+b,0);
const bagTotal=()=>Object.entries(BAG).reduce((s,[id,q])=>s+q*Number(prodById(id)?.price||0),0);
function bagClean(){for(const id in BAG){const p=prodById(id);if(!p||!LOJA())delete BAG[id];else BAG[id]=Math.max(1,Math.min(BAG[id],p.available||10))}bagSave()}
function shopFoot(p){
  const q=BAG[p.id]||0,price=`<span class="price num">${brl(p.price)}</span>`;
  if(!LOJA()){const wa=`https://wa.me/55${digits(SETTINGS.whatsapp)}?text=${encodeURIComponent(`Olá! Quero reservar ${p.name} (${brl(p.price)}) para retirar na barbearia.`)}`;return price+(SETTINGS.whatsapp?`<a class="btn btn-ghost btn-sm" href="${wa}" target="_blank" rel="noopener">Reservar</a>`:'')}
  return price+(q?`<div class="qty"><button type="button" data-act="bag-dec" data-id="${p.id}" aria-label="Diminuir ${esc(p.name)}">−</button><span aria-live="polite">${q}</span><button type="button" data-act="bag-inc" data-id="${p.id}" aria-label="Aumentar ${esc(p.name)}">+</button></div>`:`<button class="btn btn-gold btn-sm" data-act="bag-add" data-id="${p.id}">Adicionar</button>`);
}
function renderShop(){
  const has=PRODUCTS.length>0;$('#produtos').hidden=!has;$('#nav-prod').hidden=!has;if(!has)return;
  bagClean();
  const cats=[];PRODUCTS.forEach(p=>{const c=p.category||'Outros';const x=cats.find(k=>k.name===c);if(x)x.n++;else cats.push({name:c,n:1})});
  if(shopCat!=='all'&&!cats.some(c=>c.name===shopCat))shopCat='all';
  $('#shop-filter').hidden=cats.length<2;
  $('#shop-filter').innerHTML=[{name:'all',n:PRODUCTS.length},...cats].map(c=>`<button type="button" data-act="shop-cat" data-id="${esc(c.name)}" aria-pressed="${shopCat===c.name}">${c.name==='all'?'Todos':esc(c.name)}<span>${c.n}</span></button>`).join('');
  const list=PRODUCTS.filter(p=>shopCat==='all'||(p.category||'Outros')===shopCat);
  $('#shop').innerHTML=`<div class="items">${list.map(p=>`<article class="item" data-pid="${p.id}">
    <div class="item-vis">${prodVis(p)}${p.last_units?'<span class="item-tag low">Últimas unidades</span>':p.featured?'<span class="item-tag">Mais vendido</span>':''}</div>
    <div class="item-body"><small>${esc(p.category||'')}</small><h3>${esc(p.name)}</h3>${p.description?`<p>${esc(p.description)}</p>`:''}<div class="item-foot">${shopFoot(p)}</div></div></article>`).join('')}</div>`;
  bagUI();armReveal();
}
function bagUI(changed){
  const n=bagCount(),fab=$('#bag-fab');
  $('#bag-n').textContent=n;fab.hidden=!(n>0)||!LOJA();
  if(changed){const f=$(`.item[data-pid="${changed}"] .item-foot`);const p=prodById(changed);if(f&&p)f.innerHTML=shopFoot(p);fab.classList.remove('bump');void fab.offsetWidth;fab.classList.add('bump')}
  if(!$('#bag').hidden)renderBag();
}
function bagSet(id,q,fromEl){
  const p=prodById(id);if(!p)return;const max=p.available||10;
  if(q>max){toast(`Temos ${max} unidade(s) de ${p.name} disponíveis.`);q=max}
  const added=q>(BAG[id]||0);
  if(q<=0)delete BAG[id];else BAG[id]=q;bagSave();bagUI(id);
  if(added&&fromEl)flyToBag(fromEl);
}
function flyToBag(el){
  if(!MOTION)return;const card=el.closest('.item');const src=card&&$('.item-vis svg, .item-vis img',card);const fab=$('#bag-fab');if(!src||fab.hidden)return;
  const a=src.getBoundingClientRect(),b=fab.getBoundingClientRect();const f=document.createElement('div');f.className='fly';f.innerHTML=src.outerHTML;
  const sz=Math.min(a.width,a.height,120);Object.assign(f.style,{left:a.left+a.width/2-sz/2+'px',top:a.top+a.height/2-sz/2+'px',width:sz+'px',height:sz+'px'});document.body.appendChild(f);
  const dx=b.left+b.width/2-(a.left+a.width/2),dy=b.top+b.height/2-(a.top+a.height/2);
  f.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${dx*.5}px,${dy*.5-80}px) scale(.6)`,opacity:1,offset:.55},{transform:`translate(${dx}px,${dy}px) scale(.15)`,opacity:.2}],{duration:750,easing:'cubic-bezier(.5,0,.6,1)'}).onfinish=()=>f.remove();
}
function openBag(){const w=$('#bag');renderBag();w.hidden=false;document.body.style.overflow='hidden';requestAnimationFrame(()=>requestAnimationFrame(()=>w.classList.add('open')));setTimeout(()=>$('.bag-head button',w)?.focus(),50)}
function closeBag(){const w=$('#bag');if(w.hidden)return;w.classList.remove('open');document.body.style.overflow='';setTimeout(()=>{if(!w.classList.contains('open'))w.hidden=true},MOTION?400:0);if(bagDone){bagDone=null}}
function renderBag(){
  const B=$('#bag-body');
  const BAGI='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>';
  if(bagDone){const o=bagDone,first=esc(o.name.split(' ')[0]);
    const txt=`Olá! Fiz o pedido ${o.code} na loja do site:\n${o.items.map(i=>`• ${i.qty}x ${i.name}`).join('\n')}\nTotal: ${brl(o.total)}\nRetirada: ${o.pickup==='horario'?'no meu próximo horário':'na barbearia'}.`;
    B.innerHTML=`<div class="bag-ok"><span class="ok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span>
      <div><div class="eyebrow" style="margin:0">Pedido recebido</div><h3 style="margin:6px 0 0;font-family:var(--f-display);font-weight:500;font-size:26px">Obrigado, ${first}!</h3></div>
      <div>Código do pedido: <span class="badge-code" style="font-size:22px">${esc(o.code)}</span></div>
      <div>${o.items.map(i=>`<div class="sum-row"><span>${i.qty}x ${esc(i.name)}</span><span>${brl(i.qty*i.price)}</span></div>`).join('')}<div class="bag-sum" style="margin-top:12px"><span>Total</span><b class="num">${brl(o.total)}</b></div></div>
      <p style="color:var(--muted-d);margin:0">Já separamos seus produtos. ${o.pickup==='horario'?'Eles estarão esperando por você no seu próximo atendimento.':`Retire na barbearia${SETTINGS.address?` (${esc(SETTINGS.address)})`:''} em horário de funcionamento.`} O pagamento é feito na retirada, com Pix, cartão ou dinheiro.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">${SETTINGS.whatsapp?`<a class="btn btn-gold btn-sm" href="https://wa.me/55${digits(SETTINGS.whatsapp)}?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Avisar no WhatsApp</a>`:''}<button class="btn btn-ghost btn-sm" data-act="bag-close">Continuar no site</button></div></div>`;return}
  const ids=Object.keys(BAG).filter(id=>prodById(id));
  if(!ids.length){B.innerHTML=`<div class="bag-empty">${BAGI}<p>Sua sacola está vazia.</p><button class="btn btn-gold btn-sm" data-act="bag-shop">Ver produtos</button></div>`;return}
  B.innerHTML=`${ids.map(id=>{const p=prodById(id),q=BAG[id];return `<div class="bag-line"><div class="mini">${prodVis(p)}</div><div><b>${esc(p.name)}</b><small>${brl(p.price)} cada</small><div><button type="button" class="link-btn" data-act="bag-rm" data-id="${id}" style="background:none;border:0;padding:0;color:var(--muted);font-size:13px;text-decoration:underline;cursor:pointer">Remover</button></div></div><div class="r"><strong>${brl(q*p.price)}</strong><div class="qty"><button type="button" data-act="bag-dec" data-id="${id}" aria-label="Diminuir">−</button><span>${q}</span><button type="button" data-act="bag-inc" data-id="${id}" aria-label="Aumentar">+</button></div></div></div>`}).join('')}
    <div class="bag-sum"><span>Total</span><b class="num">${brl(bagTotal())}</b></div>
    <form id="bag-form" class="stack" novalidate>
      <div class="fld"><label>Como prefere retirar?</label><div class="bag-pick">
        <button type="button" class="opt ${bagPickup==='balcao'?'sel':''}" data-act="bag-pick" data-p="balcao" aria-pressed="${bagPickup==='balcao'}"><span class="t">Na barbearia</span><span class="s">Passo para buscar</span></button>
        <button type="button" class="opt ${bagPickup==='horario'?'sel':''}" data-act="bag-pick" data-p="horario" aria-pressed="${bagPickup==='horario'}"><span class="t">No meu horário</span><span class="s">Junto com o atendimento</span></button></div></div>
      <div class="fld"><label for="bg-name">Nome completo</label><input class="inp" id="bg-name" autocomplete="name" value="${esc(bk.name||ACC.data?.account?.name||'')}" placeholder="Como devemos te chamar"></div>
      <div class="fld"><label for="bg-phone">Celular (WhatsApp)</label><input class="inp" id="bg-phone" inputmode="tel" autocomplete="tel" value="${esc(bk.phone||(ACC.data?.account?.phone?maskPhone(ACC.data.account.phone):''))}" placeholder="(11) 98765-4321"></div>
      <div class="fld"><label for="bg-notes">Observação (opcional)</label><input class="inp" id="bg-notes" placeholder="Ex.: retiro sábado de manhã"></div>
      <div class="err-msg" id="bg-err"></div>
      <button class="btn btn-gold" type="submit">Fazer pedido · ${brl(bagTotal())}</button>
      <p style="color:var(--muted);font-size:13px;margin:0">Os produtos ficam reservados para você. Pagamento na retirada: Pix, cartão ou dinheiro.</p>
    </form>`;
  const ph=$('#bg-phone');ph.oninput=()=>{ph.value=maskPhone(ph.value)};
  onSubmit('#bag-form',async()=>{
    const name=$('#bg-name').value.trim(),phone=digits(ph.value),err=$('#bg-err');
    $('#bg-name').classList.toggle('err',name.length<3);ph.classList.toggle('err',phone.length<10);
    if(name.length<3){err.textContent='Informe seu nome completo.';return}
    if(phone.length<10){err.textContent='Informe um celular com DDD.';return}
    err.textContent='';
    const items=Object.entries(BAG).map(([product_id,qty])=>({product_id,qty}));
    const{data,error}=await sb.rpc('place_order',{p_name:name,p_phone:phone,p_items:items,p_pickup:bagPickup,p_notes:$('#bg-notes').value.trim()});
    if(error){err.textContent=/place_order|function/i.test(error.message)?'Pedidos pelo site ainda não estão disponíveis. Fale com a barbearia pelo WhatsApp.':error.message;await refreshProducts();return}
    const o=data&&data[0];bagDone={...o,name,pickup:bagPickup};BAG={};bagSave();
    await refreshProducts();renderBag();bagUI();if(ACC.user)accLoad(true);
  });
}
async function refreshProducts(){const pr=await sb.rpc('public_products');if(!pr.error){PRODUCTS=pr.data||[];renderShop()}}

/* ================= Animações ================= */
const MOTION=!matchMedia('(prefers-reduced-motion: reduce)').matches&&'IntersectionObserver' in window;
if(MOTION)document.documentElement.classList.add('anim');
let revIO=null;
function armReveal(){
  if(!MOTION)return;
  revIO=revIO||new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;const el=e.target;el.classList.add('in');revIO.unobserve(el);
    // Depois de aparecer, devolve as transições normais (hover etc.)
    setTimeout(()=>{el.classList.remove('rv','in');el.style.removeProperty('--d')},1100+parseFloat(el.style.getPropertyValue('--d')||0)*1000)}),{rootMargin:'0px 0px -6% 0px',threshold:.06});
  $$('#site .sec-head, #site .svc, #site .gal-item, #site .pillar, #site .item, #site .booking > .panel, #site .team > *, #site .contact > div, #site .cta-inner, #site .lookup, #site .shop-top, #site .plan').forEach(el=>{
    if(el.dataset.rv)return;el.dataset.rv='1';el.classList.add('rv');
    const sib=[...el.parentElement.children].filter(x=>x.dataset.rv);el.style.setProperty('--d',(Math.min(sib.indexOf(el),7)*.07).toFixed(2)+'s');
    revIO.observe(el)});
}
function renderTicker(){
  const t=$('#ticker');if(!t)return;
  const words=[...SERVICES.map(s=>s.name),'Gel fixador','Pomada matte','Toalha quente','Navalha','Hora marcada'];
  const row=words.map(w=>`<span>${esc(w)}</span>`).join('');t.innerHTML=row+row;
}
(()=>{const bar=$('#progress');if(!bar)return;let q=false;addEventListener('scroll',()=>{if(q)return;q=true;requestAnimationFrame(()=>{q=false;const h=document.documentElement.scrollHeight-innerHeight;bar.style.transform=`scaleX(${h>0?Math.min(1,scrollY/h):0})`})},{passive:true})})();
function minOf(ts,date){const d=dOf(ts);return Math.round((parseYmd(d)-parseYmd(date))/864e5)*1440+toMin(tOf(ts))}
async function loadBusy(date,force){
  if(BUSY[date]&&!force)return;
  const{data,error}=await sb.rpc('busy_slots',{p_date:date});
  if(error)throw error;
  BUSY[date]=data.map(x=>({b:x.barber_id,s:minOf(x.starts_at,date),e:minOf(x.ends_at,date)}));
}
const svcById=id=>SERVICES.find(s=>s.id===id);
const barberById=id=>BARBERS.find(b=>b.id===id);
const hoursOf=ds=>SETTINGS.hours?.[String(parseYmd(ds).getDay())]||null;
function isFree(bid,date,t,dur){return !(BUSY[date]||[]).some(x=>x.b===bid&&t<x.e&&t+dur>x.s)}
function freeBarbers(date,t,dur){return BARBERS.filter(b=>isFree(b.id,date,t,dur))}
function slots(date,barberId,dur){
  const h=hoursOf(date);if(!h)return[];
  const o=toMin(h[0]),c=toMin(h[1]),step=Math.max(10,+SETTINGS.slot_interval||30);
  const now=new Date(),isToday=date===ymd(now),nowM=now.getHours()*60+now.getMinutes();
  const out=[];
  const lim=nowStamp(+RULES().min_advance_min);
  for(let t=o;t+dur<=c;t+=step){const past=`${date}T${fromMin(t)}`<lim;out.push({t,ok:!past&&(barberId==='any'?freeBarbers(date,t,dur).length>0:isFree(barberId,date,t,dur))})}
  return out;
}
async function nextFree(){
  for(let i=0;i<14;i++){const ds=ymd(addDays(new Date(),i));if(!hoursOf(ds))continue;await loadBusy(ds);const s=slots(ds,'any',30).find(x=>x.ok);if(s)return{date:ds,t:s.t,i}}
  return null;
}

/* ================= Início: aberto agora + agendamento rápido ================= */
const fmtH=t=>/:00$/.test(t)?String(+t.slice(0,2))+'h':t.replace(':','h');
function liveStatus(){
  const el=$('#live-status');if(!el||!SETTINGS)return;
  const now=new Date(),h=hoursOf(ymd(now)),m=now.getHours()*60+now.getMinutes();let open=false,txt='';
  if(h&&m>=toMin(h[0])&&m<toMin(h[1])){open=true;txt=`Aberto agora · até ${fmtH(h[1])}`}
  else if(h&&m<toMin(h[0]))txt=`Fechado agora · abre hoje às ${fmtH(h[0])}`;
  else for(let i=1;i<8;i++){const d=addDays(now,i),x=hoursOf(ymd(d));if(x){txt=`Fechado agora · abre ${i===1?'amanhã':WDS[d.getDay()].toLowerCase()} às ${fmtH(x[0])}`;break}}
  el.hidden=!txt;el.className='live '+(open?'on':'off');el.innerHTML=`<i aria-hidden="true"></i>${esc(txt)}`;
}
setInterval(()=>{if(READY&&SETTINGS&&!ADMIN_PAGE)liveStatus()},60000);
let quickSvc=null,quickTok=0;
async function renderQuick(){
  const S=$('#quick-svc'),T=$('#quick-slots');if(!S)return;
  if(!SERVICES.length){$('#quick').hidden=true;return}
  const reg=SERVICES.filter(s=>!s.featured),list=[...reg.slice(0,3),...SERVICES.filter(s=>s.featured).slice(0,1)];
  if(!quickSvc||!svcById(quickSvc))quickSvc=(reg.find(s=>/corte/i.test(s.name))||SERVICES[0]).id;
  S.innerHTML=list.map(s=>`<button type="button" class="qs ${s.id===quickSvc?'sel':''}" data-act="quick-svc" data-id="${s.id}" aria-pressed="${s.id===quickSvc}"><span>${esc(s.name)}</span><b>${brl(s.price)}</b></button>`).join('')+(SERVICES.length>list.length?'<button type="button" class="qs more" data-act="quick-all">Outros serviços</button>':'');
  const tok=++quickTok,svc=svcById(quickSvc),out=[];
  T.classList.add('busy');
  for(let i=0;i<10&&out.length<6;i++){
    const ds=ymd(addDays(new Date(),i));if(!hoursOf(ds))continue;
    try{await loadBusy(ds)}catch(e){break}
    let n=0;for(const x of slots(ds,'any',svc.duration)){if(!x.ok)continue;out.push({ds,t:x.t,i});if(++n>=(out.length<=n?4:3)||out.length>=6)break}
  }
  if(tok!==quickTok)return;
  T.classList.remove('busy');
  const day=o=>o.i===0?'Hoje':o.i===1?'Amanhã':`${WDS[parseYmd(o.ds).getDay()]} ${fmtShort(o.ds)}`;
  T.innerHTML=out.length?out.map(o=>`<button type="button" class="qt" data-act="quick-time" data-d="${o.ds}" data-t="${fromMin(o.t)}" aria-label="${esc(svc.name)}, ${day(o)} às ${fromMin(o.t)}"><small>${day(o)}</small><b>${fromMin(o.t)}</b></button>`).join('')+'<button type="button" class="qt more" data-act="quick-more">Mais horários</button>'
    :'<p class="quick-empty">Sem horários livres nos próximos dias. <a href="#contato">Fale com a barbearia</a>.</p>';
}

/* ================= Toast & Modal ================= */
let toastT;
function toast(msg){const t=$('#toast');t.textContent=msg;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,3200)}
function openModal(html){$('#modal-card').innerHTML=html;$('#modal').hidden=false;const f=$('#modal-card input,#modal-card select,#modal-card button');f&&f.focus()}
function closeModal(){$('#modal').hidden=true;$('#modal-card').innerHTML=''}
$('#modal').addEventListener('click',e=>{if(e.target.id==='modal')closeModal()});
document.addEventListener('keydown',e=>{const lb=$('#lightbox');if(lb){if(e.key==='Escape')closeLightbox();if(e.key==='ArrowRight'||e.key==='ArrowLeft')galStep(e.key==='ArrowRight'?1:-1);return}if(e.key==='Escape'&&!$('#bag').hidden){closeBag();return}if(e.key==='Escape'&&!$('#modal').hidden)closeModal()});
let confirmCb=null;
function confirmBox(title,text,yes,cb){confirmCb=cb;openModal(`<h3>${esc(title)}</h3><p style="color:var(--muted)">${esc(text)}</p><div class="modal-acts"><button class="btn btn-line" data-act="modal-close">Voltar</button><button class="btn btn-dark" data-act="confirm-yes">${esc(yes)}</button></div>`)}
/* Trava contra clique duplo: o formulário fica bloqueado até a operação terminar */
function onSubmit(sel,fn){const f=typeof sel==='string'?$(sel):sel;if(!f)return;f.addEventListener('submit',async e=>{e.preventDefault();if(f.dataset.busy)return;f.dataset.busy='1';const bs=$$('button[type=submit]',f);bs.forEach(b=>b.disabled=true);try{await fn(e)}catch(err){console.error(err);toast('Não foi possível concluir: '+(err.message||err))}finally{delete f.dataset.busy;bs.forEach(b=>{if(b.isConnected)b.disabled=false})}})}
const LOCKS=new Set();
async function once(key,fn){if(LOCKS.has(key))return;LOCKS.add(key);try{return await fn()}finally{LOCKS.delete(key)}}
async function copyText(text,input){try{await navigator.clipboard.writeText(text);toast('Código Pix copiado')}catch(e){if(input){input.focus();input.select()}toast('Selecionado. Use Ctrl+C para copiar')}}

/* ================= Site público ================= */
async function renderPublic(){
  const clock='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  const ordered=[...SERVICES].sort((a,b)=>(b.featured?1:0)-(a.featured?1:0));
  $('#svc-menu').innerHTML=ordered.map(s=>`
    <article class="svc ${s.featured?'featured':''}">
      <div class="svc-top"><h3>${esc(s.name)}</h3><span class="leader" aria-hidden="true"></span><span class="price num">${brl(s.price)}</span></div>
      ${s.description?`<p class="desc">${esc(s.description)}</p>`:''}
      <div class="svc-foot"><span class="dur">${clock}${s.duration} min</span>${s.featured?'<span class="tag">Assinatura da casa</span>':''}<button class="pick" data-act="book-service" data-id="${s.id}">Agendar</button></div>
    </article>`).join('')||'<p style="color:var(--muted)">Nenhum serviço disponível no momento.</p>';
  const solo=SOLO();
  $('#team').classList.toggle('solo',solo);
  $('#team-title').textContent=solo?'Seu barbeiro':'Equipe';
  $('#nav-team').textContent=solo?'Barbeiro':'Equipe';
  $('#team-sub').textContent=solo?`Atendimento exclusivo com ${BARBERS[0].name.split(' ')[0]}, do início ao fim.`:'Profissionais experientes. Agende diretamente com o de sua preferência.';
  $('#team').innerHTML=BARBERS.map(b=>`
    <article class="member">
      <div class="avatar">${esc(initials(b.name))}</div>
      <div><h3>${esc(b.name)}</h3><p style="margin-top:8px">${esc(b.role)}</p></div>
      <button class="btn btn-line btn-sm" data-act="book-barber" data-id="${b.id}">Agendar com ${esc(b.name.split(' ')[0])}</button>
    </article>`).join('');
  renderShop();renderGallery();renderTicker();renderClub();renderVideo();
  liveStatus();renderQuick();
  $('#c-address').textContent=SETTINGS.address;
  $('#c-phone').textContent=maskPhone(SETTINGS.whatsapp);
  $('#c-wa').href=`https://wa.me/55${digits(SETTINGS.whatsapp)}`;
  const td=new Date().getDay();
  const RU=RULES();
  $('#c-hours').innerHTML=[1,2,3,4,5,6,0].map(d=>{const x=SETTINGS.hours?.[String(d)],p=RU.breaks?.[String(d)];return `<tr class="${d===td?'today':''}"><td>${WD[d]}</td><td>${x?`${x[0]} – ${x[1]}${Array.isArray(p)?`<small style="display:block;opacity:.7">pausa ${p[0]} – ${p[1]}</small>`:''}`:'Fechado'}</td></tr>`}).join('');
  // Textos das regras (prazo de cancelamento e parcelamento) seguem as Configurações
  $$('[data-rule="cancel"]').forEach(e=>e.textContent=hTxt(RU.cancel_hours));
  $$('[data-rule="inst-short"]').forEach(e=>e.textContent=instTxt());
  $$('[data-rule="inst-long"]').forEach(e=>e.textContent=+RU.max_installments>1?`No crédito, ${instTxt()}.`:'');
  const ig=$('#c-ig'),igu=String(RU.instagram||'').trim().replace(/^@/,'');
  if(ig){ig.hidden=!igu;if(igu)ig.href=/^https?:/.test(igu)?igu:`https://instagram.com/${encodeURIComponent(igu)}`}
}
if($('#year'))$('#year').textContent=new Date().getFullYear();

/* ================= Agendamento ================= */
const STEPS=['Serviço','Profissional','Data e horário','Seus dados','Pagamento'];
let bk=freshBk(),mp=null,brickCtl=null,pollT=null,busyLoading=false,submitting=false;
function SOLO(){return BARBERS.length===1}
// "Lembrar meus dados neste aparelho": nome, celular e e-mail do último agendamento
const MY_DATA='jc-meus-dados';
function myData(){try{return JSON.parse(localStorage.getItem(MY_DATA)||'null')||{}}catch(e){return{}}}
function freshBk(){const a=(typeof ACC!=='undefined'&&ACC&&ACC.data&&ACC.data.account)||{},m=myData();return{step:1,serviceId:null,barberId:'any',date:null,time:null,name:a.name||m.name||'',phone:a.phone?maskPhone(a.phone):m.phone?maskPhone(m.phone):'',email:(typeof ACC!=='undefined'&&ACC&&ACC.user&&ACC.user.email)||m.email||'',notes:'',payment:'pix',result:null,remember:true}}
// Procura, a partir de um dia, o primeiro dia com horário livre (até 30 dias)
let nextFreeBusy=false;
async function jumpNextFree(from,silent){
  if(nextFreeBusy)return;nextFreeBusy=true;
  const svc=svcById(bk.serviceId);
  try{
    for(let i=1;i<=30;i++){const ds=ymd(addDays(parseYmd(from),i));if(!hoursOf(ds))continue;if(ds>ymd(addDays(new Date(),+RULES().max_days_ahead||60)))break;
      await loadBusy(ds);if(slots(ds,bk.barberId,svc.duration).some(x=>x.ok)){bk.date=ds;bk.time=null;bk.autoDate=false;return}}
    if(!silent)toast('Não há horários livres nos próximos dias. Fale com a barbearia.');
  }catch(e){if(!silent)toast('Não foi possível carregar os horários.')}
  finally{nextFreeBusy=false;bk.autoDate=false;if(bk.step===3&&!bk.result)renderWizard()}
}
function firstOpenDate(){for(let i=0;i<14;i++){const ds=ymd(addDays(new Date(),i));if(hoursOf(ds))return ds}return ymd(new Date())}
function unmountBrick(){if(brickCtl){try{brickCtl.unmount()}catch(e){}brickCtl=null}}
function stopPoll(){clearInterval(pollT);pollT=null}

function renderWizard(){
  unmountBrick();
  if(SOLO()){bk.barberId=BARBERS[0].id;if(bk.step===2)bk.step=3}
  $('#wz-steps').innerHTML=STEPS.map((s,i)=>({s,n:i+1})).filter(x=>!(SOLO()&&x.n===2)).map((x,i)=>{const n=x.n,done=!!bk.result||n<bk.step;return `<li class="${done?'is-done':n===bk.step?'is-cur':''}"><span>${done?'✓':i+1}</span><b>${x.s}</b></li>`}).join('');
  const w=$('#wz');
  if(bk.result){w.innerHTML=resultHTML();renderSummary();tickPix();return}
  if(!READY){w.innerHTML='<div class="wz-body"><div class="empty-note">O agendamento online será liberado assim que a barbearia concluir a configuração.</div></div>';renderSummary();return}
  const svc=svcById(bk.serviceId);
  let body='',canNext=false,nextLabel='Continuar',showNext=true;
  if(bk.step===1){
    body=`<h3>Escolha o serviço</h3><p class="hint">Selecione um serviço para ver os horários disponíveis.</p><div class="opts">${SERVICES.map(s=>`<button class="opt ${bk.serviceId===s.id?'sel':''}" data-act="pick-service" data-id="${s.id}"><span class="t">${esc(s.name)}</span><span class="s">${esc(s.description)}</span><span class="row"><span class="s">${s.duration} min</span><span class="p num">${brl(s.price)}</span></span></button>`).join('')}</div>`;
    canNext=!!svc;
  }else if(bk.step===2){
    body=`<h3>Com quem?</h3><p class="hint">Escolha seu barbeiro ou deixe que a gente indique o primeiro livre.</p><div class="opts">
      <button class="opt ${bk.barberId==='any'?'sel':''}" data-act="pick-barber" data-id="any" style="flex-direction:row;align-items:center;gap:14px"><span class="avatar">★</span><span><span class="t" style="display:block">Sem preferência</span><span class="s">Mais horários disponíveis</span></span></button>
      ${BARBERS.map(b=>`<button class="opt ${bk.barberId===b.id?'sel':''}" data-act="pick-barber" data-id="${b.id}" style="flex-direction:row;align-items:center;gap:14px"><span class="avatar">${esc(initials(b.name))}</span><span style="min-width:0"><span class="t" style="display:block">${esc(b.name)}</span><span class="s">${esc(b.role)}</span></span></button>`).join('')}</div>`;
    canNext=true;
  }else if(bk.step===3){
    if(!bk.date){bk.date=firstOpenDate();bk.autoDate=true}
    const days=[...Array(Math.max(1,Math.min(+RULES().max_days_ahead,30)))].map((_,i)=>addDays(new Date(),i));
    let slotHTML;
    if(!hoursOf(bk.date))slotHTML=`<div class="empty-note">Fechado neste dia.<div style="margin-top:12px"><button type="button" class="btn btn-line btn-sm" data-act="wz-next-free">Ver o próximo dia com vaga</button></div></div>`;
    else if(!BUSY[bk.date]){slotHTML='<p class="loading">Carregando horários</p>';if(!busyLoading){busyLoading=true;loadBusy(bk.date).catch(()=>toast('Não foi possível carregar os horários.')).finally(()=>{busyLoading=false;if(bk.step===3&&!bk.result)renderWizard()})}}
    else{
      const ss=slots(bk.date,bk.barberId,svc.duration);
      // Entrou no passo e o primeiro dia já não tem vaga (ex.: fim do dia): pula sozinho para o próximo dia livre
      if(bk.autoDate&&!ss.some(x=>x.ok)){slotHTML='<p class="loading">Procurando o próximo dia com vaga</p>';setTimeout(()=>jumpNextFree(bk.date,true),0)}
      else slotHTML=ss.some(x=>x.ok)?[['Manhã',0,720],['Tarde',720,1080],['Noite',1080,1440]].map(([l,a,b])=>{const g=ss.filter(x=>x.t>=a&&x.t<b);return g.length?`<div class="slot-group"><div class="lbl">${l}</div><div class="slots">${g.map(x=>`<button class="slot ${bk.time===fromMin(x.t)?'sel':''}" data-act="pick-time" data-t="${fromMin(x.t)}" ${x.ok?'':'disabled'}>${fromMin(x.t)}</button>`).join('')}</div></div>`:''}).join(''):`<div class="empty-note">Sem horários livres neste dia.<div style="margin-top:12px"><button type="button" class="btn btn-line btn-sm" data-act="wz-next-free">Ver o próximo dia com vaga</button></div></div>`;
    }
    body=`<h3>Quando?</h3><p class="hint">${esc(svc.name)} · ${svc.duration} min${bk.barberId!=='any'?' · com '+esc(barberById(bk.barberId)?.name||''):''}</p>
      <div class="dates">${days.map(d=>{const ds=ymd(d);return `<button class="date ${bk.date===ds?'sel':''}" data-act="pick-date" data-d="${ds}" ${hoursOf(ds)?'':'disabled'}><div class="wd">${i0(ds)}</div><div class="dd num">${pad(d.getDate())}</div><div class="mm">${MS[d.getMonth()]}</div></button>`}).join('')}</div>${slotHTML}`;
    canNext=!!bk.time;
  }else if(bk.step===4){
    body=`<h3>Seus dados</h3><p class="hint">Usamos seu celular e e-mail para confirmar o horário e para você consultar suas reservas.</p>
      <div class="stack">
        <div class="fld"><label for="f-name">Nome completo</label><input class="inp" id="f-name" value="${esc(bk.name)}" autocomplete="name" placeholder="Como devemos te chamar"></div>
        <div class="grid2">
          <div class="fld"><label for="f-phone">Celular (WhatsApp)</label><input class="inp" id="f-phone" inputmode="tel" value="${esc(bk.phone)}" autocomplete="tel" placeholder="(11) 98765-4321"></div>
          <div class="fld"><label for="f-email">E-mail</label><input class="inp" id="f-email" type="email" value="${esc(bk.email)}" autocomplete="email" placeholder="voce@email.com"></div>
        </div>
        <div class="fld"><label for="f-notes">Observações (opcional)</label><textarea class="inp" id="f-notes" rows="3" placeholder="Ex.: quero manter o comprimento em cima">${esc(bk.notes)}</textarea></div>
        ${typeof ACC!=='undefined'&&ACC.user?'':`<label class="remember"><input type="checkbox" id="f-remember" ${bk.remember!==false?'checked':''}><span>Lembrar meus dados neste aparelho <small>Na próxima vez, nome, celular e e-mail já vêm preenchidos. Desmarque em computador compartilhado.</small></span></label>`}
        <div class="err-msg" id="f-err"></div>
      </div>`;
    canNext=true;
  }else if(bk.step===5){
    const inst=instMax(svc.price);
    const cov=clubCovers(svc.id);
    if(cov&&!bk.payPicked)bk.payment='plano';
    if(!cov&&bk.payment==='plano')bk.payment='pix';
    body=`<h3>Pagamento</h3><p class="hint">Escolha a forma de pagamento. O horário fica garantido assim que o pagamento é confirmado.</p>
      ${cov?`<div class="pay" style="margin-bottom:12px;grid-template-columns:minmax(0,1fr)"><button class="opt ${bk.payment==='plano'?'sel':''}" data-act="pick-pay" data-p="plano" aria-pressed="${bk.payment==='plano'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg><span><span class="t" style="display:block">Usar meu plano</span><span class="s">${esc(cov.plan.name)} · ${cov.plan.uses_per_month?`${cov.used} de ${cov.plan.uses_per_month} usados no mês`:'ilimitado'}</span></span><span class="tag">Sem custo</span></button></div>`:''}
      <div class="pay">
        <button class="opt ${bk.payment==='pix'?'sel':''}" data-act="pick-pay" data-p="pix" aria-pressed="${bk.payment==='pix'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M8 12h8M12 8v8"/></svg><span><span class="t" style="display:block">Pix</span><span class="s">Aprovação imediata</span></span><span class="tag">Mais rápido</span></button>
        <button class="opt ${bk.payment==='card'?'sel':''}" data-act="pick-pay" data-p="card" aria-pressed="${bk.payment==='card'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M2.5 10h19M6 15h4"/></svg><span><span class="t" style="display:block">Cartão</span><span class="s">Crédito ou débito${inst>1?` · até ${inst}x sem juros`:''}</span></span></button>
      </div>
      ${bk.payment==='plano'
        ?`<div class="pay-box"><h4>Incluído no seu plano</h4><ol class="pay-steps"><li><span>Nada a pagar agora: o atendimento conta como um dos usos do <b>${esc(cov.plan.name)}</b>.</span></li><li><span>Clique em <b>Confirmar pelo plano</b> e o horário fica reservado na hora.</span></li></ol><div class="pay-total"><span>Total a pagar</span><b class="num">${brl(0)}</b></div></div>`
        :bk.payment==='card'
        ?`<div class="pay-box"><h4>Dados do cartão</h4><div id="card-brick"><p class="loading">Carregando pagamento seguro</p></div><div class="brands" aria-label="Bandeiras aceitas"><span>VISA</span><span>MASTERCARD</span><span>ELO</span><span>AMEX</span><span>HIPERCARD</span></div></div>`
        :`<div class="pay-box"><h4>Como pagar com Pix</h4><ol class="pay-steps"><li><span>Clique em <b>Gerar Pix e confirmar</b>.</span></li><li><span>No app do seu banco, escaneie o QR Code ou use o <b>Pix copia e cola</b>.</span></li><li><span>A confirmação aparece aqui na hora e chega no seu e-mail.</span></li></ol><div class="pay-total"><span>Total a pagar</span><b class="num">${brl(svc.price)}</b></div></div>`}
      <div class="secure"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg><span>Pagamento processado com segurança pelo Mercado Pago. Os dados do cartão não ficam com a barbearia.</span></div>
      <div class="err-msg" id="f-err" style="margin-top:10px"></div>`;
    canNext=!submitting;nextLabel=bk.payment==='plano'?(submitting?'Confirmando…':'Confirmar pelo plano'):submitting?'Gerando Pix…':'Gerar Pix e confirmar';showNext=bk.payment==='pix'||bk.payment==='plano';
  }
  w.innerHTML=`<div class="wz-body">${body}</div><div class="wz-foot"><button class="btn btn-ghost" data-act="wz-back" ${bk.step===1||submitting?'disabled':''}>Voltar</button>${showNext?`<button class="btn btn-gold" data-act="wz-next" ${canNext?'':'disabled'}>${nextLabel}</button>`:''}</div>`;
  bindStep();renderSummary();
  if(bk.step===5&&bk.payment==='card')mountBrick();
}
function i0(ds){const t=ymd(new Date());return ds===t?'Hoje':WDS[parseYmd(ds).getDay()]}
function bindStep(){
  const n=$('#f-name'),p=$('#f-phone'),em=$('#f-email'),o=$('#f-notes');
  if(n)n.oninput=()=>bk.name=n.value;
  if(p)p.oninput=()=>{p.value=maskPhone(p.value);bk.phone=p.value};
  if(em)em.oninput=()=>bk.email=em.value;
  if(o)o.oninput=()=>bk.notes=o.value;
  const rm=$('#f-remember');if(rm)rm.onchange=()=>{bk.remember=rm.checked;if(!rm.checked)try{localStorage.removeItem(MY_DATA)}catch(e){}};
}
function setErr(m){const e=$('#f-err');if(e)e.textContent=m||''}
function validateStep(){
  if(bk.step!==4)return true;
  const bad=[['#f-name',bk.name.trim().length<3],['#f-phone',digits(bk.phone).length<10],['#f-email',!isEmail(bk.email)]];
  bad.forEach(([s,b])=>$(s).classList.toggle('err',b));
  if(bad[0][1]){setErr('Informe seu nome completo.');return false}
  if(bad[1][1]){setErr('Informe um celular com DDD, por exemplo (11) 98765-4321.');return false}
  if(bad[2][1]){setErr('Informe um e-mail válido. Ele é usado para o recibo e para consultar seus horários.');return false}
  return true;
}
function bookingBody(extra){return{service_id:bk.serviceId,barber_id:bk.barberId,date:bk.date,time:bk.time,name:bk.name.trim(),phone:digits(bk.phone),email:bk.email.trim(),notes:bk.notes.trim(),payment:bk.payment,...extra}}
function cardBrand(n){return /^(4011|4312|4389|4514|4576|5041|5066|5067|509|6277|6362|6363|650|6516|6550)/.test(n)?'elo':/^(606282|3841)/.test(n)?'hipercard':/^3[47]/.test(n)?'amex':/^(5|2[2-7])/.test(n)?'master':/^4/.test(n)?'visa':''}
function demoCard(svc){
  const box=$('#card-brick');if(!box)return;const max=instMax(svc.price);
  box.innerHTML=`<form class="cardf" id="demo-card" novalidate>
    <div class="fld"><label for="cc-num">Número do cartão</label><div class="num-wrap"><input class="inp" id="cc-num" inputmode="numeric" autocomplete="cc-number" placeholder="0000 0000 0000 0000" maxlength="23"><b id="cc-brand"></b></div></div>
    <div class="fld"><label for="cc-name">Nome impresso no cartão</label><input class="inp" id="cc-name" autocomplete="cc-name" placeholder="Como está no cartão" style="text-transform:uppercase"></div>
    <div class="row3">
      <div class="fld"><label for="cc-exp">Validade</label><input class="inp" id="cc-exp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/AA" maxlength="5"></div>
      <div class="fld"><label for="cc-cvv">CVV</label><input class="inp" id="cc-cvv" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"></div>
      <div class="fld"><label for="cc-inst">Parcelas</label><select class="inp" id="cc-inst">${[...Array(max)].map((_,i)=>`<option value="${i+1}">${i+1}x de ${brl(Number(svc.price)/(i+1))}${i?' sem juros':''}</option>`).join('')}</select></div>
    </div>
    <p class="demo-tip">Demonstração: use qualquer número de cartão. Um número terminado em 0002 simula um cartão recusado.</p>
    <button class="btn btn-gold" type="submit" style="justify-self:start">Pagar ${brl(svc.price)} e confirmar</button>
  </form>`;
  const num=$('#cc-num'),exp=$('#cc-exp'),cvv=$('#cc-cvv');
  num.oninput=()=>{const d=digits(num.value).slice(0,19);num.value=d.replace(/(\d{4})(?=\d)/g,'$1 ');$('#cc-brand').textContent=(BRAND[cardBrand(d)]||'')};
  exp.oninput=()=>{const d=digits(exp.value).slice(0,4);exp.value=d.length>2?d.slice(0,2)+'/'+d.slice(2):d};
  cvv.oninput=()=>{cvv.value=digits(cvv.value).slice(0,4)};
  onSubmit('#demo-card',async()=>{
    const n=digits(num.value),name=$('#cc-name').value.trim(),e=digits(exp.value),c=cvv.value;
    const mm=+e.slice(0,2),yy=2000+ +e.slice(2),now=new Date();
    const bad=[['#cc-num',n.length<13],['#cc-name',name.length<3],['#cc-exp',e.length!==4||mm<1||mm>12||yy<now.getFullYear()||(yy===now.getFullYear()&&mm<now.getMonth()+1)],['#cc-cvv',c.length<3]];
    bad.forEach(([q,b])=>$(q).classList.toggle('err',b));
    const first=bad.find(x=>x[1]);
    if(first){setErr({'#cc-num':'Confira o número do cartão.','#cc-name':'Informe o nome impresso no cartão.','#cc-exp':'Confira a validade (MM/AA).','#cc-cvv':'Informe o código de segurança (CVV).'}[first[0]]);return}
    setErr('');submitting=true;
    try{const data=await callFn('create-booking',bookingBody({card:{number:n,brand:cardBrand(n),installments:+$('#cc-inst').value}}));submitting=false;done(data)}
    catch(err){submitting=false;if(err.code==='slot_taken')return onSlotTaken(err.message);setErr(err.message);toast(err.message)}
  });
}
function onSlotTaken(msg){toast(msg);bk.time=null;bk.step=3;delete BUSY[bk.date];renderWizard()}
async function submitPix(){
  submitting=true;renderWizard();
  try{const data=await callFn('create-booking',bookingBody());submitting=false;done(data)}
  catch(err){submitting=false;if(err.code==='slot_taken')return onSlotTaken(err.message);renderWizard();setErr(err.message)}
}
async function submitPlan(){
  submitting=true;renderWizard();
  try{const data=await callFn('create-booking',bookingBody(),await clubToken());submitting=false;done(data)}
  catch(err){submitting=false;if(err.code==='slot_taken')return onSlotTaken(err.message);renderWizard();setErr(err.message)}
}
async function mountBrick(){
  const svc=svcById(bk.serviceId);
  if(DEMO)return demoCard(svc);
  if(!window.MercadoPago||!CFG.MP_PUBLIC_KEY||/COLE-AQUI/.test(CFG.MP_PUBLIC_KEY)){$('#card-brick').innerHTML='<div class="empty-note">Pagamento com cartão indisponível no momento. Use o Pix.</div>';return}
  try{
    mp=mp||new MercadoPago(CFG.MP_PUBLIC_KEY,{locale:'pt-BR'});
    const ctl=await mp.bricks().create('cardPayment','card-brick',{
      initialization:{amount:Number(svc.price),payer:{email:bk.email.trim()}},
      customization:{paymentMethods:{maxInstallments:instMax(svc.price)},visual:{style:{theme:'default',customVariables:{baseColor:'#374151',formBackgroundColor:'#FFFFFF'}}}},
      callbacks:{
        onReady(){},
        onError(e){console.error(e)},
        onSubmit:(fd)=>new Promise((resolve,reject)=>{
          setErr('');
          callFn('create-booking',bookingBody({card:fd})).then(data=>{resolve();done(data)})
          .catch(err=>{reject();if(err.code==='slot_taken')return onSlotTaken(err.message);setErr(err.message);toast(err.message)});
        })
      }});
    if(bk.step===5&&bk.payment==='card'&&$('#card-brick'))brickCtl=ctl;else{try{ctl.unmount()}catch(e){}}
  }catch(e){console.error(e);const c=$('#card-brick');if(c)c.innerHTML='<div class="empty-note">Não foi possível carregar o pagamento com cartão. Use o Pix ou recarregue a página.</div>'}
}
function done(data){
  try{if(bk.remember!==false&&!(typeof ACC!=='undefined'&&ACC.user))localStorage.setItem(MY_DATA,JSON.stringify({name:bk.name.trim(),phone:digits(bk.phone),email:bk.email.trim()}))}catch(e){}
  bk.result=data;bk.date=dOf(data.starts_at);bk.time=tOf(data.starts_at);delete BUSY[bk.date];
  renderWizard();$('#agendar').scrollIntoView({block:'start'});
  if(data.payment==='pix'&&data.pay_status==='aguardando')startPoll();
  renderPublic();if(ACC.user)accLoad(true);
}
function startPoll(){
  stopPoll();const started=Date.now();
  pollT=setInterval(async()=>{
    if(!bk.result||Date.now()-started>35*60000)return stopPoll();
    const{data}=await sb.rpc('booking_status',{p_id:bk.result.id,p_code:bk.result.code});
    const s=data&&data[0];if(!s)return;
    if(s.pay_status!==bk.result.pay_status||s.status!==bk.result.status){bk.result.pay_status=s.pay_status;bk.result.status=s.status;renderWizard();if(s.pay_status==='pago')toast('Pix recebido! Horário confirmado.')}
    if(s.pay_status!=='aguardando')stopPoll();
  },4000);
}
function renderSummary(){
  const svc=svcById(bk.serviceId),r=bk.result;
  const barber=r?r.barber_name:bk.barberId==='any'?'Sem preferência':barberById(bk.barberId)?.name;
  const rows=[['Serviço',r?r.service_name:svc?svc.name:'—'],['Duração',svc?svc.duration+' min':'—'],['Barbeiro',barber||'—'],['Data',bk.date&&(bk.step>=3||r)?fmtLong(bk.date):'—'],['Horário',bk.time||'—'],['Pagamento',bk.step>=5||r?((r?r.payment:bk.payment)==='plano'?'Plano do clube':(r?r.payment:bk.payment)==='pix'?'Pix':'Cartão'+(r&&r.installments>1?` · ${r.installments}x`:'')):'—']];
  const viaPlan=(r?r.payment:bk.step>=5&&bk.payment)==='plano';
  $('#wz-sum').innerHTML=`<h4>Resumo da reserva</h4>${rows.map(([k,v])=>`<div class="sum-row"><span>${k}</span><span>${esc(v)}</span></div>`).join('')}<div class="sum-total"><span>Total</span><b class="num">${brl(viaPlan?0:r?r.price:svc?svc.price:0)}</b></div><p class="sum-note">Cancelamento gratuito ${hTxt(RULES().cancel_hours)}, em “Meus horários”.</p>`;
}
function waLink(r){return `https://wa.me/55${digits(SETTINGS.whatsapp)}?text=${encodeURIComponent(`Olá! Agendei ${r.service_name} em ${fmtShort(dOf(r.starts_at))} às ${tOf(r.starts_at)} com ${r.barber_name}. Código: ${r.code}`)}`}
let pixT=null;
function tickPix(){
  clearInterval(pixT);if(!$('#pix-timer'))return;
  const f=()=>{const t=$('#pix-timer');if(!t){clearInterval(pixT);return}
    const ms=new Date(t.dataset.exp)-Date.now();if(!(ms>0)){t.textContent='00:00';clearInterval(pixT);return}
    t.textContent=pad(Math.floor(ms/60000))+':'+pad(Math.floor(ms/1000)%60);t.classList.toggle('low',ms<5*60000)};
  f();pixT=setInterval(f,1000);
}
function resultHTML(){
  const r=bk.result,when=`${fmtLong(dOf(r.starts_at))} às ${tOf(r.starts_at)}`,first=esc(bk.name.trim().split(' ')[0]);
  const actions=`<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn btn-ghost btn-sm" href="${waLink(r)}" target="_blank" rel="noopener">Avisar no WhatsApp</a><button class="btn btn-ghost btn-sm" data-act="wz-new">Novo agendamento</button></div>`;
  const codeLine=`<div>Código da reserva: <span class="badge-code">${esc(r.code)}</span></div>`;
  const cardTxt=`${esc(BRAND[r.card_brand]||r.card_brand||'Cartão')}${r.card_last4?' final '+esc(r.card_last4):''}${r.installments>1?` · ${r.installments}x de ${brl(Number(r.price)/r.installments)}`:''}`;
  if(r.payment==='plano')return `<div class="wz-body"><div class="stack">
    <div class="receipt">
      <div class="receipt-h"><span class="ok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><div><div class="eyebrow" style="margin:0">Pelo seu plano do clube</div><h3 style="margin:2px 0 0">Horário confirmado, ${first}!</h3></div></div>
      <div class="receipt-b">${[['Serviço',esc(r.service_name)],['Barbeiro',esc(r.barber_name)],['Data e horário',when],['Pagamento','Incluído no plano'],['Código',`<b style="letter-spacing:.08em">${esc(r.code)}</b>`]].map(([k,v])=>`<div class="sum-row"><span>${k}</span><span>${v}</span></div>`).join('')}</div>
    </div>
    <p style="color:var(--muted-d);margin:0">Enviamos a confirmação para ${esc(bk.email)}. Se cancelar ${hTxt(RULES().cancel_hours)}, o uso volta para o plano.</p>
    ${actions}</div></div>`;
  if(r.pay_status==='pago')return `<div class="wz-body"><div class="stack">
    <div class="receipt">
      <div class="receipt-h"><span class="ok"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><div><div class="eyebrow" style="margin:0">Pagamento aprovado</div><h3 style="margin:2px 0 0">Horário confirmado, ${first}!</h3></div></div>
      <div class="receipt-b">${[['Serviço',esc(r.service_name)],['Barbeiro',esc(r.barber_name)],['Data e horário',when],['Pagamento',r.payment==='card'?cardTxt:'Pix'],['Valor pago',`<b style="color:var(--gold)">${brl(r.price)}</b>`],['Código',`<b style="letter-spacing:.08em">${esc(r.code)}</b>`]].map(([k,v])=>`<div class="sum-row"><span>${k}</span><span>${v}</span></div>`).join('')}</div>
    </div>
    <p style="color:var(--muted-d);margin:0">Enviamos o comprovante para ${esc(bk.email)}. Para cancelar, use “Meus horários” com o código da reserva (${hTxt(RULES().cancel_hours)}).</p>
    ${actions}</div></div>`;
  if(r.pay_status==='expirado'||r.status==='cancelado')return `<div class="wz-body"><div class="stack"><div class="eyebrow">Reserva não concluída</div><h3 style="margin:0">O Pix expirou</h3><p style="color:var(--muted-d)">O pagamento não foi feito em 30 minutos e o horário foi liberado. Faça um novo agendamento quando quiser.</p><div><button class="btn btn-gold" data-act="wz-new">Agendar de novo</button></div></div></div>`;
  if(r.pay_status==='recusado')return `<div class="wz-body"><div class="stack"><div class="eyebrow">Pagamento não aprovado</div><h3 style="margin:0">O cartão foi recusado</h3><p style="color:var(--muted-d)">Nenhum valor foi cobrado e o horário foi liberado. Tente de novo com outro cartão ou pague com Pix.</p><div><button class="btn btn-gold" data-act="wz-new">Tentar de novo</button></div></div></div>`;
  if(r.payment==='card')return `<div class="wz-body"><div class="stack"><div class="eyebrow">Pagamento em análise</div><h3 style="margin:0">Horário reservado</h3><p style="color:var(--muted-d)">${esc(r.service_name)} com ${esc(r.barber_name)}, ${when}. O Mercado Pago está analisando o pagamento; você recebe a confirmação por e-mail em alguns minutos.</p>${codeLine}${actions}</div></div>`;
  return `<div class="wz-body"><div class="result">
    <div class="stack" style="gap:10px;align-items:center"><div class="qr">${r.pix_qr_base64?`<img alt="QR Code Pix" src="data:image/png;base64,${r.pix_qr_base64}">`:''}</div><b class="num" style="font-family:var(--f-display);font-size:26px;color:var(--gold)">${brl(r.price)}</b></div>
    <div class="stack" style="min-width:0">
      <div class="eyebrow">Horário reservado · aguardando Pix</div>
      <h3 style="margin:0">Falta só o Pix, ${first}</h3>
      <ol class="pay-steps"><li><span>Abra o app do seu banco e escolha <b>Pix</b>.</span></li><li><span>Escaneie o QR Code ou cole o código abaixo.</span></li><li><span>Confirme o valor de <b>${brl(r.price)}</b>. Esta tela atualiza sozinha.</span></li></ol>
      <div class="fld"><label for="pix-code">Pix copia e cola</label><div class="code-box"><input class="inp" id="pix-code" readonly value="${esc(r.pix_qr||'')}"><button class="btn btn-gold btn-sm" data-act="copy-pix">Copiar</button></div></div>
      <div class="status-big"><span class="dot"></span><span>Aguardando pagamento</span>${r.pix_expires_at?`<span class="timer" id="pix-timer" data-exp="${esc(r.pix_expires_at)}" title="Tempo para pagar">30:00</span>`:''}</div>
      ${codeLine}
      <p style="color:var(--muted-d);font-size:14px;margin:0">${esc(r.service_name)} com ${esc(r.barber_name)} · ${when}</p>
      ${actions}
    </div></div></div>`;
}

/* ================= Meus horários ================= */
let lookup=null,myList=[];
function statusPill(b){if(b.status==='cancelado')return'<span class="pill bad">Cancelado</span>';if(b.status==='concluido')return'<span class="pill neutral">Concluído</span>';return'<span class="pill ok">Confirmado</span>'}
function payPill(b){
  const m=b.payment==='pix'?'Pix':b.payment==='card'?'Cartão':'Balcão';
  return({pago:`<span class="pill gold">${m} · pago</span>`,aguardando:b.status==='cancelado'?'':`<span class="pill warn">${b.payment==='local'?'A receber':'Pix pendente'}</span>`,processando:'<span class="pill warn">Em análise</span>',recusado:'<span class="pill bad">Recusado</span>',expirado:'<span class="pill neutral">Pix expirado</span>',estornado:'<span class="pill neutral">Estornado</span>'})[b.pay_status]||'';
}
async function loadMyList(){
  const el=$('#my-list');el.innerHTML='<p class="loading" style="color:var(--muted)">Buscando</p>';
  const{data,error}=await sb.rpc('my_bookings',{p_phone:lookup.phone,p_email:lookup.email});
  if(error){el.innerHTML='<div class="empty-note">Não foi possível buscar agora. Tente de novo.</div>';return}
  myList=data;renderMyList();
}
function renderMyList(){
  const el=$('#my-list');
  if(!myList.length){el.innerHTML='<div class="empty-note" style="border-color:var(--line);color:var(--muted)">Nenhum agendamento com esse celular e e-mail. Confira os dados ou faça sua reserva em <a href="#agendar">Agendamento</a>.</div>';return}
  const nowKey=ymd(new Date())+'T'+fromMin(new Date().getHours()*60+new Date().getMinutes());
  el.innerHTML=myList.map(b=>{const d=parseYmd(dOf(b.starts_at));const future=String(b.starts_at).slice(0,16)>nowKey&&b.status==='confirmado';return `
    <div class="my-item">
      <div class="when"><b class="num">${pad(d.getDate())}</b><small>${MS[d.getMonth()]} · ${tOf(b.starts_at)}</small></div>
      <div class="what"><b>${esc(b.service_name)}</b><div>${esc(b.barber_name||'')} · ${brl(b.price)} · cód. ${esc(b.code)}</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px">${statusPill(b)}${payPill(b)}</div></div>
      <div class="acts">${future&&b.payment==='pix'&&b.pay_status==='aguardando'&&b.pix_qr?`<button class="btn btn-dark btn-sm" data-act="mb-pix" data-id="${b.id}">Pagar com Pix</button>`:''}${future?`<button class="btn btn-line btn-sm" data-act="mb-cancel" data-id="${b.id}">Cancelar</button>`:''}</div>
    </div>`}).join('');
}
if($('#lookup-form'))$('#lookup-form').addEventListener('submit',e=>{e.preventDefault();if(!READY)return toast('Sistema em configuração.');const phone=digits($('#lookup-phone').value),email=$('#lookup-email').value.trim();if(phone.length<10)return toast('Digite o celular com DDD');if(!isEmail(email))return toast('Digite o e-mail usado no agendamento');lookup={phone,email};loadMyList()});
if($('#lookup-phone'))$('#lookup-phone').addEventListener('input',e=>e.target.value=maskPhone(e.target.value));

/* ================= ADMIN ================= */
let ADM_CLUB={club:false,plans:[],subs:[],uses:[]};
let admTab='atendimento',admUser=null,ADM={services:[],barbers:[],settings:null,bookings:[],products:[],sales:[],expenses:[],blocks:[],clients:[],gestao:false},agFilter={date:null,status:'todos',barber:'todos'},rtChannel=null;
const admBarber=id=>ADM.barbers.find(b=>b.id===id);
async function admLoad(){
  const now=new Date(),mFrom=ymd(new Date(now.getFullYear(),now.getMonth()-2,1)),d62=ymd(addDays(now,-62)),from=(mFrom<d62?mFrom:d62)+'T00:00:00';
  const [s,b,st,bk_]=await Promise.all([
    sb.from('services').select('*').order('sort').order('price'),
    sb.from('barbers').select('*').order('sort'),
    sb.from('settings').select('*').eq('id',1).single(),
    sb.from('bookings').select('*').gte('starts_at',from).order('starts_at').limit(8000)]);
  const err=s.error||b.error||st.error||bk_.error;if(err)throw err;
  // Módulo de gestão (gestao.sql). Se ainda não foi instalado, o resto do painel continua funcionando.
  const [pr,sl,ex,bl,cs]=await Promise.all([
    sb.from('products').select('*').order('name'),
    sb.from('sales').select('*').gte('day',mFrom).order('created_at',{ascending:false}).limit(5000),
    sb.from('expenses').select('*').gte('day',mFrom).order('day',{ascending:false}),
    sb.from('blocks').select('*').gte('ends_at',ymd(addDays(now,-1))+'T00:00:00').order('starts_at'),
    sb.from('client_stats').select('*').order('spent',{ascending:false}).limit(3000)]);
  const gestao=!(pr.error||sl.error||ex.error||bl.error||cs.error);
  // Contatos para os avisos automáticos (melhorias.sql), numa tabela que só o admin lê.
  const [bc,ns]=await Promise.all([sb.from('barber_contacts').select('*'),sb.from('notify_settings').select('*').eq('id',1).maybeSingle()]);
  const notif=!(bc.error||ns.error);
  if(notif){const m={};(bc.data||[]).forEach(c=>m[c.barber_id]=c);b.data.forEach(x=>{x.whatsapp=m[x.id]?.whatsapp||'';x.email=m[x.id]?.email||''})}
  // Recursos avançados (recursos.sql): fila, portfólio, WhatsApp e contas a pagar
  const t0=new Date();t0.setHours(0,0,0,0);
  const [qu,ga,bs,wm,pe]=await Promise.all([
    sb.from('queue').select('*').gte('created_at',t0.toISOString()).order('created_at'),
    sb.from('gallery').select('*').order('sort'),
    sb.from('bot_settings').select('*').eq('id',1).maybeSingle(),
    sb.from('wa_messages').select('*').order('created_at',{ascending:false}).limit(200),
    sb.from('expenses').select('*').eq('status','pendente').order('day').limit(1000)]);
  const recursos=!(qu.error||ga.error||bs.error);
  // Atendimento (atendimento.sql): chegou / em atendimento / faltou
  const at=await sb.from('bookings').select('arrived_at,started_at,no_show').limit(1);
  // Loja online (loja.sql): pedidos feitos pelo site
  const od=await sb.from('orders').select('*').order('created_at',{ascending:false}).limit(400);
  const loja=!od.error;
  const ca=await sb.from('client_accounts').select('*');
  // Clube de assinaturas (clube.sql)
  const [cp,cs2,cu]=await Promise.all([sb.from('plans').select('*').order('sort').order('price'),sb.from('subscriptions').select('*').order('created_at',{ascending:false}).limit(3000),
    sb.from('subscription_uses').select('*').gte('used_on',ymd(new Date(now.getFullYear(),now.getMonth()-2,1))).order('used_on',{ascending:false}).limit(5000)]);
  const club=!(cp.error||cs2.error||cu.error);
  ADM_CLUB={club,plans:club?cp.data:[],subs:club?cs2.data:[],uses:club?cu.data:[]};
  ADM={...ADM_CLUB,accounts:ca.error?[]:(ca.data||[]),atend:!at.error,loja,orders:loja?od.data:[],services:s.data,barbers:b.data,settings:st.data,bookings:bk_.data,gestao,notif,ownerEmail:notif?(ns.data?.owner_email||''):'',
    products:gestao?pr.data:[],sales:gestao?sl.data:[],expenses:gestao?ex.data:[],blocks:gestao?bl.data:[],clients:gestao?cs.data:[],
    recursos,queue:recursos?qu.data:[],gallery:recursos?ga.data:[],bot:recursos?bs.data:null,waMsgs:recursos&&!wm.error?wm.data:[],pendExp:gestao&&!pe.error?pe.data:[]};
}
let liveT=null;
function liveReload(){clearTimeout(liveT);liveT=setTimeout(async()=>{try{await admLoad();if(!ADMIN_PAGE)return;const a=document.activeElement;if(a&&a.closest&&a.closest('#adm-main')&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;renderAdmin()}catch(e){}},350)}
function admSubscribe(){
  if(rtChannel)return;
  rtChannel=sb.channel('admin-live')
    .on('postgres_changes',{event:'*',schema:'public',table:'bookings'},p=>{
      if(p.eventType==='INSERT'&&p.new?.payment&&p.new.payment!=='local')toast(`Novo agendamento: ${p.new.client_name} · ${tOf(p.new.starts_at)}`);
      if(p.eventType==='INSERT'&&p.new?.source==='whatsapp')toast(`Agendamento pelo WhatsApp: ${p.new.client_name} · ${tOf(p.new.starts_at)}`);
      if(p.eventType==='UPDATE'&&p.new?.pay_status==='pago'&&p.old?.pay_status!=='pago')toast(`Pagamento recebido: ${p.new.client_name}`);
      liveReload()})
    .on('postgres_changes',{event:'*',schema:'public',table:'queue'},p=>{if(p.eventType==='INSERT'){toast(`Novo cliente na fila: ${p.new?.name||''}`);beep()}liveReload()})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'subscriptions'},p=>{toast(`Nova assinatura do clube: ${p.new?.client_name||''}`);liveReload()})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'orders'},p=>{toast(`Novo pedido da loja: ${p.new?.client_name||''} · ${brl(p.new?.total||0)}`);beep();liveReload()})
    .on('postgres_changes',{event:'INSERT',schema:'public',table:'wa_messages'},()=>{if(admTab==='whatsapp')liveReload()})
    .subscribe();
  // Atualiza o "há X min" da fila e serve de reserva se o tempo real cair
  setInterval(()=>{if(ADMIN_PAGE&&admUser&&(admTab==='agenda'||admTab==='atendimento')&&$('#modal').hidden)liveReload()},60000);
}
async function admCheck(){
  const{data:{session}}=await sb.auth.getSession();
  if(!session){admUser=null;return false}
  const{data}=await sb.rpc('is_admin');
  admUser=data?session.user:null;return !!data;
}
async function enterAdmin(){
  const A=$('#admin');
  if(!READY){A.innerHTML=`<div class="login"><div class="login-card"><div class="crest">${crest()}</div><h2>Configuração pendente</h2><p class="sub">Preencha o arquivo config.js com as chaves do Supabase e do Mercado Pago. O passo a passo está no LEIA-ME.</p><button class="btn btn-line" data-act="go-site">Voltar ao site</button></div></div>`;return}
  if(recovering)return renderNewPassword();
  A.innerHTML='<div class="login"><p class="loading" style="color:#fff">Carregando</p></div>';
  if(await needMfa())return renderMfaLogin();
  if(await admCheck()){try{await admLoad();admSubscribe();idleWatch();renderAdmin()}catch(e){A.innerHTML=`<div class="login"><div class="login-card"><h2>Erro</h2><p class="sub">${esc(e.message)}</p><button class="btn btn-dark" data-act="adm-logout">Sair</button></div></div>`}}
  else renderLogin();
}
let loginTries=0,loginLockUntil=0,recovering=false;
const LOGIN_KEY='jc-admin-email';
function loginShell(inner){return `<div class="login"><div class="login-shell">
  <aside class="login-art"><div class="crest">${crest()}</div>
    <div><div class="eyebrow" style="color:var(--gold)"><span class="rule"></span>Área da equipe</div><h2 style="margin-top:16px">Painel da<br><em>barbearia</em></h2></div>
    <ul><li>Agenda e pagamentos ao vivo</li><li>Caixa, estoque e financeiro</li><li>Clientes, folgas e comissões</li></ul>
    <p class="note">Acesso restrito à equipe da Barbearia Jogador Caro.</p></aside>${inner}</div></div>`}
/* ---------- Senha forte, bloqueio progressivo e verificação em duas etapas ---------- */
const WEAK=['jogador123','jogadorcaro','barbearia','barbearia123','12345678','123456789','1234567890','senha123','senha1234','password','qwerty123','admin123','abc12345'];
function pwRules(pw,email){
  const low=String(pw).toLowerCase(),user=String(email||'').split('@')[0].toLowerCase();
  return [
    ['Pelo menos 10 caracteres',pw.length>=10],
    ['Letra maiúscula e minúscula',/[a-z]/.test(pw)&&/[A-Z]/.test(pw)],
    ['Pelo menos um número',/\d/.test(pw)],
    ['Símbolo (ex.: ! @ # $)',/[^A-Za-z0-9]/.test(pw)],
    ['Não é uma senha comum',!!pw&&!WEAK.some(w=>low.includes(w))&&!(user.length>=4&&low.includes(user))],
  ];
}
// Obrigatórias: tamanho, maiúscula/minúscula, número e não ser comum. Símbolo só deixa mais forte.
const pwOk=(pw,email)=>{const r=pwRules(pw,email);return r[0][1]&&r[1][1]&&r[2][1]&&r[4][1]};
function pwFieldHTML(id,label){
  return `<div class="fld"><label for="${id}">${label}</label><div class="pass-wrap"><input class="inp" type="password" id="${id}" autocomplete="new-password"><button type="button" class="pass-toggle" data-act="pass-toggle" aria-controls="${id}" aria-pressed="false">Mostrar</button></div>
    <div class="pw-meter" aria-hidden="true"><i id="${id}-bar"></i></div><ul class="pw-rules" id="${id}-rules" aria-live="polite"></ul></div>
    <div class="fld"><label for="${id}-2">Repita a nova senha</label><input class="inp" type="password" id="${id}-2" autocomplete="new-password"><small id="${id}-match" style="font-size:13px"></small></div>`;
}
function bindPw(id,email){
  const a=$('#'+id),b=$('#'+id+'-2');if(!a)return;
  const upd=()=>{const r=pwRules(a.value,email),n=r.filter(x=>x[1]).length;
    $('#'+id+'-rules').innerHTML=r.map(([t,ok])=>`<li class="${ok?'ok':''}">${t}</li>`).join('');
    const bar=$('#'+id+'-bar'),pct=a.value?Math.max(10,n*20):0;bar.style.width=pct+'%';bar.style.background=!a.value?'transparent':pwOk(a.value,email)?(n===5?'#3FAE6E':'#C9A24A'):'#D0573E';
    const m=$('#'+id+'-match');m.textContent=b.value?(b.value===a.value?'✓ As senhas são iguais':'As senhas ainda não são iguais'):'';m.style.color=b.value===a.value?'#3FAE6E':'var(--muted)'};
  a.addEventListener('input',upd);b.addEventListener('input',upd);upd();
}
function pwError(pw,pw2,email){
  if(!pwOk(pw,email)){const miss=pwRules(pw,email).filter((x,i)=>i!==3&&!x[1]).map(x=>x[0].toLowerCase());return 'A senha precisa de: '+miss.join(', ')+'.'}
  if(pw!==pw2)return 'As duas senhas não são iguais.';
  return '';
}
// Bloqueio progressivo: guardado no aparelho, não zera ao recarregar a página
const LOCKK='jc-login-lock';
function lockGet(){try{return JSON.parse(localStorage.getItem(LOCKK))||{fails:0,until:0}}catch(e){return{fails:0,until:0}}}
function lockSet(v){try{localStorage.setItem(LOCKK,JSON.stringify(v))}catch(e){}}
function lockFail(){const l=lockGet();l.fails++;if(l.fails>=5){const step=Math.min(l.fails-4,6);l.until=Date.now()+30000*Math.pow(2,step-1)}lockSet(l);return l}
function capsWatch(inp,box){const f=e=>{if(e.getModifierState)box.classList.toggle('on',e.getModifierState('CapsLock'))};inp.addEventListener('keydown',f);inp.addEventListener('keyup',f)}
async function needMfa(){
  try{const{data}=await sb.auth.mfa.getAuthenticatorAssuranceLevel();return !!data&&data.nextLevel==='aal2'&&data.currentLevel!=='aal2'}catch(e){return false}
}
function renderMfaLogin(){
  $('#admin').innerHTML=loginShell(`<form class="login-card" id="mfa-form" novalidate>
    <div><h2>Verificação em duas etapas</h2><p class="sub" style="margin-top:8px">Abra o aplicativo autenticador no seu celular e digite o código de 6 números da <b>Jogador Caro</b>.</p></div>
    ${DEMO?'<div class="demo-cred">Demonstração: o código é <b>123456</b>.</div>':''}
    <div class="fld"><label for="mfa-code">Código do aplicativo</label><input class="inp mfa-code" id="mfa-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></div>
    <div class="err-msg" id="mfa-err" role="alert"></div>
    <button class="btn btn-gold" type="submit" id="mfa-btn">Confirmar</button>
    <button class="btn btn-line" type="button" data-act="adm-logout">Entrar com outra conta</button>
  </form>`);
  const c=$('#mfa-code');c.oninput=()=>{c.value=digits(c.value).slice(0,6);if(c.value.length===6)$('#mfa-form').requestSubmit()};
  onSubmit('#mfa-form',async()=>{
    const code=digits(c.value),err=$('#mfa-err');if(code.length!==6){err.textContent='Digite os 6 números.';return}
    if(Date.now()<lockGet().until){err.textContent=`Muitas tentativas. Aguarde ${Math.ceil((lockGet().until-Date.now())/1000)} segundos.`;return}
    const{data:f}=await sb.auth.mfa.listFactors();const fac=(f?.totp||[])[0];
    if(!fac){err.textContent='Nenhum aplicativo cadastrado. Entre de novo.';return}
    const{error}=await sb.auth.mfa.challengeAndVerify({factorId:fac.id,code});
    if(error){lockFail();c.value='';c.focus();err.textContent='Código incorreto. Confira se o horário do celular está certo e tente de novo.';return}
    lockSet({fails:0,until:0});
    if(!(await admCheck())){await sb.auth.signOut();renderLogin('Este usuário não tem acesso de administrador.');return}
    enterAdmin();
  });
  setTimeout(()=>c.focus(),50);
}
// Sair sozinho depois de um tempo sem uso (escolhido em Segurança, vale para este aparelho)
const IDLEK='jc-admin-idle';let idleLast=Date.now(),idleT=null;
const idleMin=()=>{try{return +localStorage.getItem(IDLEK)||0}catch(e){return 0}};
['pointerdown','keydown','scroll','touchstart'].forEach(ev=>addEventListener(ev,()=>{idleLast=Date.now()},{passive:true,capture:true}));
function idleWatch(){clearInterval(idleT);idleT=setInterval(async()=>{const m=idleMin();if(!m||!admUser||!ADMIN_PAGE)return;
  if(Date.now()-idleLast>m*60000){admUser=null;await sb.auth.signOut();closeModal();renderLogin(`Você saiu automaticamente depois de ${m} minutos sem uso.`)}},20000)}
let lastLogin=null;
function renderLogin(msg){
  let saved='';try{saved=localStorage.getItem(LOGIN_KEY)||''}catch(e){}
  $('#admin').innerHTML=loginShell(`<form class="login-card" id="login-form" novalidate>
    <div><h2>Entrar</h2><p class="sub" style="margin-top:8px">Use o e-mail e a senha de administrador.</p></div>
    ${DEMO?`<div class="demo-cred">Demonstração: e-mail <b>${esc(window.JC_DEMO.creds.email)}</b> e senha <b>${esc(window.JC_DEMO.creds.password)}</b>. <button type="button" class="link-btn" data-act="demo-fill">Preencher</button></div>`:''}
    <div class="fld"><label for="adm-email">E-mail</label><input class="inp" type="email" id="adm-email" autocomplete="username" required value="${esc(saved)}"></div>
    <div class="fld"><label for="adm-pass">Senha</label><div class="pass-wrap"><input class="inp" type="password" id="adm-pass" autocomplete="current-password" required><button type="button" class="pass-toggle" data-act="pass-toggle" aria-controls="adm-pass" aria-pressed="false">Mostrar</button></div><div class="caps" id="adm-caps">Caps Lock está ligado.</div></div>
    <div class="login-row"><label style="display:flex;gap:8px;align-items:center;cursor:pointer"><input type="checkbox" id="adm-remember" ${saved?'checked':''}> Lembrar meu e-mail</label><button type="button" class="link-btn" data-act="forgot">Esqueci minha senha</button></div>
    <div class="err-msg" id="login-err" role="alert">${esc(msg||'')}</div>
    <button class="btn btn-gold" type="submit" id="login-btn">Entrar no painel</button>
    <button class="btn btn-line" type="button" data-act="go-site">Voltar ao site</button>
  </form>`);
  const err=m=>$('#login-err').textContent=m;
  capsWatch($('#adm-pass'),$('#adm-caps'));
  // Contagem regressiva enquanto estiver bloqueado
  const btn=$('#login-btn');
  const tick=()=>{if(!btn.isConnected)return clearInterval(lt);const left=Math.ceil((lockGet().until-Date.now())/1000);
    if(left>0){btn.disabled=true;btn.textContent=`Aguarde ${left}s`}else if(btn.textContent.startsWith('Aguarde')){btn.disabled=false;btn.textContent='Entrar no painel';err('')}};
  const lt=setInterval(tick,1000);tick();
  onSubmit('#login-form',async e=>{
    const em=$('#adm-email').value.trim(),pw=$('#adm-pass').value;
    const lk=lockGet();if(Date.now()<lk.until)return err(`Muitas tentativas erradas. Por segurança, aguarde ${Math.ceil((lk.until-Date.now())/1000)} segundos.`);
    if(!isEmail(em))return err('Digite um e-mail válido.');
    if(!pw)return err('Digite a senha.');
    btn.disabled=true;btn.textContent='Entrando…';err('');
    const{data,error}=await sb.auth.signInWithPassword({email:em,password:pw});
    if(error){
      const l=lockFail();
      btn.disabled=false;btn.textContent='Entrar no painel';$('#adm-pass').value='';$('#adm-pass').focus();
      if(/confirm/i.test(error.message))return err('Confirme o e-mail antes de entrar.');
      if(/rate|too many/i.test(error.message))return err('Muitas tentativas. O servidor bloqueou por alguns minutos.');
      tick();
      return err(l.until>Date.now()?`E-mail ou senha incorretos. Por segurança, o login foi bloqueado por ${Math.round((l.until-Date.now())/1000)} segundos.`:`E-mail ou senha incorretos.${l.fails>=3?` Restam ${5-l.fails} tentativa(s) antes de um bloqueio temporário.`:''}`);
    }
    lockSet({fails:0,until:0});
    lastLogin=data?.user?.last_sign_in_at||null;
    try{$('#adm-remember').checked?localStorage.setItem(LOGIN_KEY,em):localStorage.removeItem(LOGIN_KEY)}catch(_){}
    if(await needMfa())return renderMfaLogin();
    if(!(await admCheck())){await sb.auth.signOut();renderLogin('Este usuário não tem acesso de administrador.');return}
    enterAdmin();
    if(lastLogin){const d=new Date(lastLogin);setTimeout(()=>toast(`Bem-vindo! Seu acesso anterior foi em ${pad(d.getDate())}/${pad(d.getMonth()+1)} às ${pad(d.getHours())}:${pad(d.getMinutes())}.`),900)}
  });
  setTimeout(()=>{const f=$('#adm-email');if(f)(f.value?$('#adm-pass'):f).focus()},50);
}
function renderForgot(){
  const pre=$('#adm-email')?.value||'';
  $('#admin').innerHTML=loginShell(`<form class="login-card" id="forgot-form" novalidate>
    <div><h2>Esqueci a senha</h2><p class="sub" style="margin-top:8px">Digite o e-mail de administrador. Enviamos um link para você criar uma senha nova.</p></div>
    <div class="fld"><label for="fg-email">E-mail</label><input class="inp" type="email" id="fg-email" autocomplete="username" value="${esc(pre)}"></div>
    <div class="err-msg" id="fg-err" role="alert"></div><div class="ok-msg" id="fg-ok" role="status"></div>
    <button class="btn btn-gold" type="submit" id="fg-btn">Enviar link</button>
    <button class="btn btn-line" type="button" data-act="back-login">Voltar ao login</button>
  </form>`);
  onSubmit('#forgot-form',async e=>{$('#fg-err').textContent='';$('#fg-ok').textContent='';
    const em=$('#fg-email').value.trim();if(!isEmail(em))return $('#fg-err').textContent='Digite um e-mail válido.';
    const btn=$('#fg-btn');btn.disabled=true;btn.textContent='Enviando…';
    const{error}=await sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+location.pathname+location.search});
    btn.disabled=false;btn.textContent='Enviar link';
    if(error&&/rate|second|segundo/i.test(error.message))return $('#fg-err').textContent='Aguarde um minuto antes de pedir outro link.';
    $('#fg-ok').textContent='Pronto. Se esse e-mail for de um administrador, o link chega em alguns minutos. Confira também a caixa de spam.';
  });
  setTimeout(()=>$('#fg-email')?.focus(),50);
}
function renderNewPassword(){
  $('#admin').innerHTML=loginShell(`<form class="login-card" id="np-form" novalidate>
    <div><h2>Criar senha</h2><p class="sub" style="margin-top:8px">Escolha uma senha forte. Ela protege a agenda, o caixa e os dados dos clientes.</p></div>
    ${pwFieldHTML('np-1','Nova senha')}
    <div class="err-msg" id="np-err" role="alert"></div>
    <button class="btn btn-gold" type="submit">Salvar e entrar</button>
  </form>`);
  let npEmail='';sb.auth.getSession().then(r=>{npEmail=r.data.session?.user?.email||'';bindPw('np-1',npEmail)});
  onSubmit('#np-form',async e=>{const a=$('#np-1').value,b=$('#np-1-2').value,er=$('#np-err');
    const m=pwError(a,b,npEmail);if(m)return er.textContent=m;
    const{error}=await sb.auth.updateUser({password:a});
    if(error)return er.textContent=/different/i.test(error.message)?'A senha nova precisa ser diferente da anterior.':'Não foi possível salvar: '+error.message;
    recovering=false;lockSet({fails:0,until:0});toast('Senha alterada');enterAdmin();
  });
  setTimeout(()=>$('#np-1')?.focus(),50);
}
// Link "esqueci minha senha" do e-mail: o Supabase volta para o site e avisa com PASSWORD_RECOVERY
if(sb&&sb.auth.onAuthStateChange)sb.auth.onAuthStateChange(ev=>{if(ev==='PASSWORD_RECOVERY'&&ADMIN_PAGE){recovering=true;enterAdmin()}});
const bkDate=b=>dOf(b.starts_at),bkTime=b=>tOf(b.starts_at);
function renderAdmin(){
  if(!admUser)return renderLogin();
  const keepScroll=$('#dg')?$('#dg').scrollTop:null;
  const today=ymd(new Date());
  const pend=ADM.bookings.filter(b=>bkDate(b)===today&&b.status==='confirmado').length;
  const low=ADM.products.filter(p=>p.active&&+p.stock<=+p.min_stock).length;
  const qn=ADM.queue.filter(x=>x.status==='aguardando').length;
  const late=ADM.pendExp.filter(e=>String(e.day)<today).length;
  const novos=(ADM.orders||[]).filter(o=>o.status==='novo').length;
  const atw=ADM.bookings.filter(b=>bkDate(b)===today&&b.status==='confirmado'&&b.arrived_at&&!b.started_at).length;
  const clubLate=(ADM.subs||[]).filter(x=>['atrasada','inadimplente'].includes(clubState(x))).length;
  const tabs=[['atendimento','Atendimento',atw,qn],['painel','Painel'],['graficos','Gráficos'],['agenda','Agenda',pend],['caixa','Caixa'],['pedidos','Pedidos da loja',novos],['clientes','Clientes'],['clube','Clube',clubLate],['estoque','Estoque',low],['financeiro','Financeiro',late],['bloqueios','Folgas e bloqueios'],['servicos','Serviços'],['portfolio','Portfólio'],['equipe','Equipe'],['divulgacao','Link e QR Code'],['whatsapp','WhatsApp'],['config','Configurações'],['seguranca','Segurança']];
  $('#admin').innerHTML=`<div class="adm">
    <aside class="side">
      <div class="brand"><span data-crest>${crest()}</span><span><b>JOGADOR CARO</b><small>PAINEL</small></span></div>
      <nav>${tabs.map(([k,l,c,q])=>`<button class="${admTab===k?'on':''}" data-act="adm-tab" data-tab="${k}">${l}<span style="display:flex;gap:4px">${c?`<span class="count">${c}</span>`:''}${q?`<span class="count" title="Aguardando na fila" style="background:var(--gold);color:var(--ink)">${q} fila</span>`:''}</span></button>`).join('')}</nav>
      <div class="bottom"><button data-act="go-site">Ver site</button><button data-act="adm-logout">Sair</button></div>
    </aside>
    <main class="main" id="adm-main"></main>
  </div>`;
  const M=$('#adm-main');
  const head=(t,extra='')=>`<div class="main-head"><div><div class="eyebrow">Barbearia Jogador Caro</div><h1 style="margin-top:6px">${t}</h1></div>${extra}</div>`;
  if(admTab==='painel')M.innerHTML=head('Painel',`<span class="date-now">${fmtLong(today)}</span>`)+dashHTML();
  if(admTab==='agenda'){M.innerHTML=head('Agenda',`<div style="display:flex;gap:8px;flex-wrap:wrap">${ADM.recursos?'<button class="btn btn-line btn-sm" data-act="walkin-new" data-k="encaixe">Encaixe</button>':''}<button class="btn btn-dark btn-sm" data-act="walkin-new">Novo agendamento</button></div>`)+agendaHTML();bindAgenda();if(keepScroll!=null&&$('#dg'))$('#dg').scrollTop=keepScroll}
  if(admTab==='servicos')M.innerHTML=head('Serviços e valores',`<button class="btn btn-dark btn-sm" data-act="svc-new">Novo serviço</button>`)+servicesHTML();
  if(admTab==='equipe')M.innerHTML=head('Equipe',`<button class="btn btn-dark btn-sm" data-act="bar-new">Novo profissional</button>`)+barbersHTML();
  if(admTab==='config'){M.innerHTML=head('Configurações')+configHTML();bindConfig()}
  if(admTab==='divulgacao'){M.innerHTML=head('Link e QR Code')+divulgacaoHTML();bindDivulgacao()}
  const R=['portfolio','whatsapp'];
  if(R.includes(admTab)&&!ADM.recursos){M.innerHTML=head(admTab==='portfolio'?'Portfólio':'WhatsApp')+`<div class="card stack"><p>Esta área usa os recursos avançados do banco de dados, que ainda não foram instalados.</p><p style="color:var(--muted)">No Supabase, abra o <b>SQL Editor</b>, cole o arquivo <b>supabase/recursos.sql</b> inteiro e clique em <b>Run</b>. Depois recarregue esta página. O passo a passo está no LEIA-ME.</p></div>`;return}
  if(admTab==='graficos'){M.innerHTML=head('Gráficos',`<button class="btn btn-line btn-sm" data-act="gr-reload">Atualizar</button>`)+'<div id="gr-root"></div>';grRender();return}
  if(admTab==='seguranca'){M.innerHTML=head('Segurança da conta')+'<div id="sec-root"><p class="loading">Carregando</p></div>';secRender();return}
  if(admTab==='atendimento'){M.innerHTML=head('Atendimento',`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span class="date-now">${fmtLong(today)} · <b id="at-clock">${new Date().toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</b></span><button class="btn btn-line btn-sm" data-act="walkin-new" data-k="encaixe">Encaixe</button><button class="btn btn-dark btn-sm" data-act="walkin-new">Novo agendamento</button></div>`)+atendHTML();bindAtend();return}
  if(admTab==='pedidos'){M.innerHTML=head('Pedidos da loja')+(ADM.loja?pedidosHTML():`<div class="card stack"><p>Os pedidos pelo site usam a loja online do banco de dados, que ainda não foi instalada.</p><p style="color:var(--muted)">No Supabase, abra o <b>SQL Editor</b>, cole o arquivo <b>supabase/loja.sql</b> inteiro e clique em <b>Run</b>. Depois recarregue esta página. O passo a passo está no LEIA-ME.</p></div>`);return}
  if(admTab==='portfolio'){M.innerHTML=head('Portfólio',`<button class="btn btn-dark btn-sm" data-act="gal-add">Enviar fotos</button>`)+portfolioHTML();bindPortfolio()}
  if(admTab==='whatsapp'){M.innerHTML=head('WhatsApp')+whatsappHTML();bindWhatsapp()}
  const G=['caixa','clientes','estoque','financeiro','bloqueios'];
  if(G.includes(admTab)&&!ADM.gestao){M.innerHTML=head('Módulo de gestão')+`<div class="card stack"><p>Esta área usa o módulo de gestão do banco de dados, que ainda não foi instalado.</p><p style="color:var(--muted)">No Supabase, abra o <b>SQL Editor</b>, cole o arquivo <b>supabase/gestao.sql</b> inteiro e clique em <b>Run</b>. Depois recarregue esta página. O passo a passo está no LEIA-ME.</p></div>`;return}
  if(admTab==='caixa'){M.innerHTML=head('Caixa',`<span class="date-now">${fmtLong(ymd(new Date()))}</span>`)+caixaHTML();bindCaixa()}
  if(admTab==='clube'){M.innerHTML=head('Clube de assinaturas',ADM.club?`<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-line btn-sm" data-act="plan-new">Novo plano</button><button class="btn btn-dark btn-sm" data-act="sub-new">Novo assinante</button></div>`:'')+(ADM.club?clubAdmHTML():`<div class="card stack"><p>O clube de assinaturas usa tabelas do banco de dados que ainda não foram instaladas.</p><p style="color:var(--muted)">No Supabase, abra o <b>SQL Editor</b>, cole o arquivo <b>supabase/clube.sql</b> inteiro e clique em <b>Run</b>. Depois recarregue esta página. O passo a passo está no LEIA-ME.</p></div>`);if(ADM.club)bindClubAdm();return}
  if(admTab==='clientes'){M.innerHTML=head('Clientes',`<button class="btn btn-dark btn-sm" data-act="cli-new">Novo cliente</button>`)+clientesHTML();bindClientes()}
  if(admTab==='estoque')M.innerHTML=head('Estoque',`<button class="btn btn-dark btn-sm" data-act="prod-new">Novo produto</button>`)+estoqueHTML();
  if(admTab==='financeiro'){M.innerHTML=head('Financeiro',`<button class="btn btn-dark btn-sm" data-act="exp-new">Lançar despesa</button>`)+finHTML();bindFin()}
  if(admTab==='bloqueios')M.innerHTML=head('Folgas e bloqueios',`<button class="btn btn-dark btn-sm" data-act="blk-new">Novo bloqueio</button>`)+blocksHTML();
}
function dashHTML(){
  const now=new Date(),today=ymd(now),mk=today.slice(0,7);
  const live=ADM.bookings.filter(b=>b.status!=='cancelado');
  const tday=live.filter(b=>bkDate(b)===today);
  const paid=ADM.bookings.filter(b=>b.pay_status==='pago');
  const revToday=paid.filter(b=>bkDate(b)===today).reduce((s,b)=>s+Number(b.price),0);
  const month=paid.filter(b=>bkDate(b).startsWith(mk));
  const revMonth=month.reduce((s,b)=>s+Number(b.price),0);
  const pend=live.filter(b=>b.pay_status==='aguardando'&&b.payment==='pix');
  const ticket=month.length?revMonth/month.length:0;
  const days=[...Array(7)].map((_,i)=>ymd(addDays(now,i-6)));
  const vals=days.map(d=>paid.filter(b=>bkDate(b)===d).reduce((s,b)=>s+Number(b.price),0));
  const max=Math.max(...vals,1);
  const top={};month.forEach(b=>top[b.service_name]=(top[b.service_name]||0)+1);
  const topArr=Object.entries(top).sort((a,b)=>b[1]-a[1]).slice(0,5),topMax=topArr[0]?.[1]||1;
  const by=m=>month.filter(b=>b.payment===m).reduce((s,b)=>s+Number(b.price),0);
  const methods=[['Pix',by('pix'),'var(--gold)'],['Cartão',by('card'),'var(--ink)'],['Balcão',by('local'),'var(--muted)']];
  return `<div class="kpis">
    <div class="kpi hl"><div class="k">Faturamento do mês</div><div class="v">${brl(revMonth)}</div><div class="s">${month.length} atendimentos pagos</div></div>
    <div class="kpi"><div class="k">Hoje</div><div class="v">${tday.length}</div><div class="s">agendamentos · ${brl(revToday)} recebidos</div></div>
    <div class="kpi"><div class="k">Ticket médio</div><div class="v">${brl(ticket)}</div><div class="s">no mês</div></div>
    <div class="kpi"><div class="k">Pix aguardando</div><div class="v" style="color:${pend.length?'var(--warn)':'inherit'}">${pend.length}</div><div class="s">${brl(pend.reduce((s,b)=>s+Number(b.price),0))} a receber</div></div>
  </div>
  <div class="cards2">
    <div class="card"><div class="card-h"><h3>Recebido nos últimos 7 dias</h3><span class="pill neutral">R$</span></div>
      <div class="bars">${vals.map((v,i)=>`<div class="bar ${days[i]===today?'today':''}"><small>${v?Math.round(v):''}</small><i style="height:${v/max*100}%"></i></div>`).join('')}</div>
      <div class="bar-l">${days.map(d=>`<span>${d===today?'Hoje':WDS[parseYmd(d).getDay()]}</span>`).join('')}</div>
    </div>
    <div class="card"><div class="card-h"><h3>Atendimentos de hoje</h3><button class="btn btn-line btn-sm" data-act="adm-tab" data-tab="agenda">Ver agenda</button></div>
      <div class="tl">${tday.map(b=>`<div class="tl-row"><span class="t">${bkTime(b)}</span><span class="w"><b>${esc(b.client_name)}</b><span>${esc(b.service_name)} · ${esc(admBarber(b.barber_id)?.name.split(' ')[0]||'')}</span></span><span>${b.status==='concluido'?'<span class="pill neutral">Concluído</span>':payPill(b)}</span></div>`).join('')||'<p style="color:var(--muted)">Nenhum agendamento para hoje.</p>'}</div>
    </div>
    <div class="card"><div class="card-h"><h3>Serviços mais vendidos no mês</h3></div>
      ${topArr.map(([n,c])=>`<div class="hbar"><span>${esc(n)}</span><b class="num">${c}</b><div class="track"><i style="width:${c/topMax*100}%"></i></div></div>`).join('')||'<p style="color:var(--muted)">Ainda sem atendimentos pagos neste mês.</p>'}
    </div>
    <div class="card"><div class="card-h"><h3>Recebido por forma de pagamento</h3></div>
      ${methods.map(([l,v,c])=>`<div class="hbar"><span>${l}</span><b class="num">${brl(v)}</b><div class="track"><i style="width:${revMonth?v/revMonth*100:0}%;background:${c}"></i></div></div>`).join('')}
    </div>
  </div>`;
}
/* ---------- Agenda: dia por profissional, lista, encaixes, retornos e fila ---------- */
let agView='dia';
const PXM=1.5; // pixels por minuto na grade do dia
const admHours=ds=>ADM.settings?.hours?.[String(parseYmd(ds).getDay())]||null;
const KIND={normal:'',encaixe:'<span class="pill gold">Encaixe</span>',retorno:'<span class="pill ok">Retorno</span>'};
const SRC={whatsapp:'<span class="pill neutral">WhatsApp</span>',fila:'<span class="pill neutral">Fila</span>'};
function kindPills(b){return (KIND[b.kind]||'')+(SRC[b.source]||'')}
function presencePill(b){
  if(b.status!=='confirmado'||b.pay_status==='pago'||!ADM.recursos)return'';
  return b.confirmed_at?'<span class="pill ok">Presença confirmada</span>':(b.reminded_at?'<span class="pill warn">Não confirmou</span>':'');
}
function agendaHTML(){
  if(agFilter.date===null)agFilter.date=ymd(new Date());
  if(agView==='dia'&&!agFilter.date)agFilter.date=ymd(new Date());
  const bars=ADM.barbers.filter(b=>b.active);
  return `<div class="toolbar" style="align-items:center">
    <div class="seg" role="group" aria-label="Visualização"><button class="${agView==='dia'?'on':''}" data-act="ag-view" data-v="dia">Dia por profissional</button><button class="${agView==='lista'?'on':''}" data-act="ag-view" data-v="lista">Lista</button></div>
    <div class="datenav"><button class="btn btn-line btn-sm" data-act="ag-day" data-d="-1" aria-label="Dia anterior">‹</button><input class="inp" type="date" id="ag-date" value="${agFilter.date||''}" aria-label="Data" style="width:auto;padding:8px 10px"><button class="btn btn-line btn-sm" data-act="ag-day" data-d="1" aria-label="Próximo dia">›</button><button class="btn btn-line btn-sm" data-act="ag-today">Hoje</button></div>
    ${bars.length>1?`<select class="inp" id="ag-barber" aria-label="Profissional" style="width:auto;padding:8px 10px"><option value="todos">Todos os profissionais</option>${bars.map(b=>`<option value="${b.id}" ${agFilter.barber===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}</select>`:''}
    ${agView==='lista'?`<select class="inp" id="ag-status" aria-label="Situação" style="width:auto;padding:8px 10px">${[['todos','Todas as situações'],['confirmado','Confirmados'],['concluido','Concluídos'],['cancelado','Cancelados'],['pix','Pagamento pendente'],['naoconf','Sem confirmação de presença'],['retorno','Retornos'],['encaixe','Encaixes'],['estornar','Cancelados a estornar']].map(([v,l])=>`<option value="${v}" ${agFilter.status===v?'selected':''}>${l}</option>`).join('')}</select><button class="btn btn-line btn-sm" data-act="ag-upcoming">Todos os próximos</button>`:''}
  </div>
  <div class="ag-layout">${agView==='dia'?dayGridHTML():agListHTML()}${queueColHTML()}</div>
  <p style="color:var(--muted);font-size:13px;margin-top:10px">Trava contra clique duplo: os botões ficam bloqueados até cada operação terminar, e o banco de dados recusa dois clientes no mesmo horário do mesmo profissional (exceto encaixes, que são decisão sua). A agenda atualiza sozinha.</p>`;
}
function dayGridHTML(){
  const date=agFilter.date,today=ymd(new Date());
  const bars=ADM.barbers.filter(b=>b.active&&(agFilter.barber==='todos'||b.id===agFilter.barber));
  if(!bars.length)return '<div class="card">Cadastre um profissional em Equipe.</div>';
  const h=admHours(date);
  const dayBk=ADM.bookings.filter(b=>bkDate(b)===date&&b.status!=='cancelado');
  const mins=dayBk.flatMap(b=>[toMin(bkTime(b)),toMin(bkTime(b))+Number(b.duration)]);
  const o=h?toMin(h[0]):480,c=h?toMin(h[1]):1200;
  const start=Math.floor(Math.min(o,...mins)/60)*60,end=Math.min(1440,Math.ceil(Math.max(c,...mins)/60)*60);
  const H=(end-start)*PXM,step=Math.max(10,+ADM.settings.slot_interval||30);
  const cols=`56px repeat(${bars.length},minmax(170px,1fr))`;
  const hrs=[];for(let t=start;t<=end;t+=60)hrs.push(t);
  const blocks=ADM.blocks.filter(k=>dOf(k.starts_at)<=date&&dOf(k.ends_at)>=date);
  const blkPos=k=>{const s=dOf(k.starts_at)<date?0:toMin(tOf(k.starts_at)),e=dOf(k.ends_at)>date?1440:toMin(tOf(k.ends_at));return[Math.max(s,start),Math.min(e,end)]};
  const nowM=new Date().getHours()*60+new Date().getMinutes();
  const col=b=>{
    const mine=dayBk.filter(x=>x.barber_id===b.id).sort((x,y)=>x.starts_at<y.starts_at?-1:1);
    const slotsH=h?[...Array(Math.max(0,Math.floor((c-o)/step)))].map((_,i)=>o+i*step).map(t=>`<button class="dg-slot" style="top:${(t-start)*PXM}px;height:${step*PXM}px" data-act="ag-new" data-b="${b.id}" data-t="${fromMin(t)}" aria-label="Agendar ${fromMin(t)} com ${esc(b.name)}"></button>`).join(''):'';
    const blk=blocks.filter(k=>!k.barber_id||k.barber_id===b.id).map(k=>{const[s,e]=blkPos(k);return e>s?`<div class="dg-blk" style="top:${(s-start)*PXM}px;height:${(e-s)*PXM}px">${esc(k.reason||'Bloqueado')}</div>`:''}).join('');
    const ev=mine.map(x=>{const s=toMin(bkTime(x)),d=Number(x.duration)||30;return `<button class="dg-ev k-${x.kind||'normal'} ${x.status==='concluido'?'done':''} ${x.pay_status!=='pago'&&x.status!=='concluido'?'pend':''}" style="top:${(s-start)*PXM+1}px;height:${Math.max(d*PXM-2,24)}px" data-act="bk-open" data-id="${x.id}" title="${esc(x.client_name)} · ${esc(x.service_name)}"><b>${bkTime(x)} · ${esc(x.client_name)}</b><span>${esc(x.service_name)}${x.kind==='encaixe'?' · encaixe':x.kind==='retorno'?' · retorno':''}</span></button>`}).join('');
    return `<div class="dg-col" style="--hh:${60*PXM}px;height:${H}px">${slotsH}${blk}${ev}</div>`;
  };
  const tot=b=>{const m=dayBk.filter(x=>x.barber_id===b.id);return `${m.length} · ${brl(sum(m,x=>x.price))}`};
  return `<div><div class="dg" id="dg">
    <div class="dg-head" style="grid-template-columns:${cols}"><div></div>${bars.map(b=>`<div><span>${esc(b.name)}</span><small>${tot(b)}</small></div>`).join('')}</div>
    <div class="dg-body" style="grid-template-columns:${cols}">
      <div class="dg-times" style="height:${H}px">${hrs.map(t=>`<span style="top:${(t-start)*PXM}px">${fromMin(t)}</span>`).join('')}</div>
      ${bars.map(col).join('')}
      ${date===today&&nowM>=start&&nowM<=end?`<div class="dg-now" style="top:${(nowM-start)*PXM}px;grid-column:2/-1"></div>`:''}
    </div></div>
    <div class="legend"><span><i style="background:var(--ink)"></i>Agendado</span><span><i style="background:#3B2F12;border:1px solid var(--gold)"></i>Encaixe</span><span><i style="background:#14322A"></i>Retorno</span><span><i style="background:#E9E6DE;border:1px solid var(--line)"></i>Concluído</span><span><i style="background:var(--warn);border-radius:50%"></i>Pagamento pendente</span>${h?'':'<span><b>Barbearia fechada neste dia.</b></span>'}</div>
    <p style="color:var(--muted);font-size:13px;margin-top:6px">Clique num horário vazio para agendar, ou num cliente para ver detalhes, concluir, cobrar ou marcar retorno.</p></div>`;
}
function agListHTML(){
  const today=ymd(new Date());
  let list=ADM.bookings.filter(b=>agFilter.date?bkDate(b)===agFilter.date:bkDate(b)>=today);
  if(agFilter.status==='pix')list=list.filter(b=>b.pay_status==='aguardando'&&b.status!=='cancelado');
  else if(agFilter.status==='estornar')list=list.filter(b=>b.status==='cancelado'&&b.pay_status==='pago'&&b.mp_payment_id);
  else if(agFilter.status==='retorno'||agFilter.status==='encaixe')list=list.filter(b=>b.kind===agFilter.status);
  else if(agFilter.status==='naoconf')list=list.filter(b=>b.status==='confirmado'&&b.pay_status!=='pago'&&!b.confirmed_at);
  else if(agFilter.status!=='todos')list=list.filter(b=>b.status===agFilter.status);
  if(agFilter.barber!=='todos')list=list.filter(b=>b.barber_id===agFilter.barber);
  const total=list.filter(b=>b.status!=='cancelado').reduce((s,b)=>s+Number(b.price),0);
  const payLabel=b=>b.payment==='pix'?'Pix':b.payment==='local'?'Balcão':`${esc(BRAND[b.card_brand]||b.card_brand||'Cartão')}${b.card_last4?' •'+esc(b.card_last4):''}${b.installments>1?' '+b.installments+'x':''}`;
  return `<div style="min-width:0"><p style="color:var(--muted);margin-bottom:8px">${list.length} agendamento(s) · <b style="color:var(--text)">${brl(total)}</b></p>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Quando</th><th>Cliente</th><th>Serviço</th><th>Profissional</th><th class="r">Valor</th><th>Pagamento</th><th>Situação</th><th class="r">Ações</th></tr></thead><tbody>
  ${list.map(b=>`<tr class="${b.status==='cancelado'?'cancel':''}">
    <td><b class="num">${bkTime(b)}</b><small>${fmtShort(bkDate(b))} · ${WDS[parseYmd(bkDate(b)).getDay()]}</small></td>
    <td><b>${esc(b.client_name)}</b><small>${maskPhone(b.phone)}${b.notes?' · '+esc(b.notes):''}</small></td>
    <td>${esc(b.service_name)} ${kindPills(b)}<small>${b.duration} min · ${esc(b.code)}</small></td>
    <td>${esc(admBarber(b.barber_id)?.name||'—')}</td>
    <td class="r num"><b>${brl(b.price)}</b></td>
    <td>${payLabel(b)}<small>${payPill(b)||'—'}</small></td>
    <td>${statusPill(b)} ${presencePill(b)}</td>
    <td><div class="acts">
      <button class="btn btn-line btn-sm" data-act="bk-open" data-id="${b.id}">Detalhes</button>
      ${b.status!=='cancelado'&&b.pay_status==='aguardando'?`<button class="btn btn-line btn-sm" data-act="bk-paid" data-id="${b.id}">Recebido</button>`:''}
      ${b.status==='confirmado'?`<button class="btn btn-dark btn-sm" data-act="bk-done" data-id="${b.id}">Concluir</button>`:''}
      ${b.status==='cancelado'&&b.pay_status==='pago'&&b.mp_payment_id?`<button class="btn btn-dark btn-sm" data-act="bk-refund" data-id="${b.id}">Estornar</button>`:''}
    </div></td></tr>`).join('')||`<tr><td colspan="8" style="text-align:center;color:var(--muted);padding:40px">Nenhum agendamento com esses filtros.</td></tr>`}
  </tbody></table></div></div>`;
}
function queueColHTML(){
  if(!ADM.recursos)return `<aside class="qcol"><div class="qcol-h"><h3>Fila de espera</h3></div><div class="qitem"><small style="color:var(--muted)">Instale o arquivo <b>supabase/recursos.sql</b> para ativar a fila de autoatendimento.</small></div></aside>`;
  const q=ADM.queue.filter(x=>x.status==='aguardando'||x.status==='chamado').sort((a,b)=>a.created_at<b.created_at?-1:1);
  const waitMin=x=>Math.max(0,Math.round((Date.now()-new Date(x.created_at))/60000));
  return `<aside class="qcol" aria-label="Fila de espera">
    <div class="qcol-h"><h3>Fila de espera</h3><span class="pill ${q.length?'gold':'neutral'}">${q.length} ${q.length===1?'cliente':'clientes'}</span></div>
    ${q.map((x,i)=>`<div class="qitem ${x.status==='chamado'?'called':''}">
      <div class="top"><span class="n">${i+1}</span><div class="who"><b>${esc(x.name)}</b><small>${esc(x.service_name)} · há ${waitMin(x)} min${x.barber_id?' · prefere '+esc(admBarber(x.barber_id)?.name||''):''}</small>${x.status==='chamado'?`<div><span class="pill gold">Chamado às ${new Date(x.called_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</span></div>`:''}</div></div>
      <div class="acts"><button class="btn btn-dark btn-sm" data-act="qu-call" data-id="${x.id}">${x.status==='chamado'?'Chamar de novo':'Chamar'}</button><button class="btn btn-line btn-sm" data-act="qu-serve" data-id="${x.id}">Atender</button><button class="btn btn-line btn-sm" data-act="qu-remove" data-id="${x.id}" aria-label="Remover ${esc(x.name)} da fila">Remover</button></div>
    </div>`).join('')||'<div class="qitem"><small style="color:var(--muted)">Ninguém aguardando. Os clientes entram na fila escaneando o QR Code da entrada; você recebe um aviso aqui.</small></div>'}
    <div class="qitem" style="background:var(--paper-2)"><button class="btn btn-line btn-sm" data-act="adm-tab" data-tab="divulgacao">QR Code da entrada</button></div>
  </aside>`;
}
function bindAgenda(){
  $('#ag-date').onchange=e=>{agFilter.date=e.target.value||(agView==='dia'?ymd(new Date()):'');renderAdmin()};
  if($('#ag-status'))$('#ag-status').onchange=e=>{agFilter.status=e.target.value;renderAdmin()};
  if($('#ag-barber'))$('#ag-barber').onchange=e=>{agFilter.barber=e.target.value;renderAdmin()};
  // Rola a grade até o horário atual (ou abertura)
  const dg=$('#dg');if(dg&&!dg.dataset.scrolled){const n=$('.dg-now',dg);if(n)dg.scrollTop=Math.max(0,parseFloat(n.style.top)-120);dg.dataset.scrolled='1'}
}
// Só envia colunas novas se o recursos.sql estiver instalado
function xb(row){if(ADM.recursos)return row;const{kind,source,parent_id,confirmed_at,...rest}=row;return rest}
async function admUpdate(id,patch,okMsg){
  return once('bk-'+id,async()=>{
    const{error}=await sb.from('bookings').update(patch).eq('id',id);
    if(error){toast('Não foi possível salvar: '+error.message);return}
    await admLoad();renderAdmin();toast(okMsg);
  });
}
async function admRefund(id){
  return once('rf-'+id,async()=>{
    const{data:{session}}=await sb.auth.getSession();
    try{await callFn('mp-refund',{booking_id:id},session?.access_token);await admLoad();renderAdmin();toast('Estorno solicitado ao Mercado Pago')}
    catch(e){toast(e.message)}
  });
}
// Lacunas livres de um profissional num dia (para encaixes)
function gapsFor(barberId,date,minLen=10){
  const h=admHours(date);if(!h)return[];
  const o=toMin(h[0]),c=toMin(h[1]);
  const busy=ADM.bookings.filter(b=>b.barber_id===barberId&&bkDate(b)===date&&b.status!=='cancelado').map(b=>[toMin(bkTime(b)),toMin(bkTime(b))+Number(b.duration)])
    .concat(ADM.blocks.filter(k=>(!k.barber_id||k.barber_id===barberId)&&dOf(k.starts_at)<=date&&dOf(k.ends_at)>=date).map(k=>[dOf(k.starts_at)<date?0:toMin(tOf(k.starts_at)),dOf(k.ends_at)>date?1440:toMin(tOf(k.ends_at))]))
    .sort((a,b)=>a[0]-b[0]);
  const now=new Date(),nowM=date===ymd(now)?now.getHours()*60+now.getMinutes():-1;
  const out=[];let t=Math.max(o,Math.ceil((nowM+1)/5)*5);
  for(const[s,e]of busy){if(s-t>=minLen)out.push([t,s]);t=Math.max(t,e)}
  if(c-t>=minLen)out.push([t,c]);
  return out;
}
function bookingForm(opt={}){
  const parent=opt.parent?ADM.bookings.find(b=>b.id===opt.parent):null;
  const kind=opt.kind||(parent?'retorno':'normal');
  const svcs=ADM.services.filter(s=>s.active),bars=ADM.barbers.filter(b=>b.active);
  const date=opt.date||(parent?ymd(addDays(new Date(),15)):agFilter.date||ymd(new Date()));
  const svcId=parent?.service_id&&svcs.some(s=>s.id===parent.service_id)?parent.service_id:svcs[0]?.id;
  openModal(`<h3>${kind==='retorno'?'Agendar retorno':kind==='encaixe'?'Encaixe':'Novo agendamento'}</h3><form id="wk-form" class="stack">
    ${ADM.recursos?`<div class="fld"><label>Tipo</label><div class="seg" role="group">${[['normal','Agendamento'],['encaixe','Encaixe'],['retorno','Retorno']].map(([k,l])=>`<button type="button" class="${kind===k?'on':''}" data-kind="${k}">${l}</button>`).join('')}</div></div>`:''}
    <p id="wk-help" style="color:var(--muted);font-size:13px;margin-top:-4px"></p>
    <div class="grid2"><div class="fld"><label for="wk-svc">Serviço</label><select class="inp" id="wk-svc">${svcs.map(s=>`<option value="${s.id}" ${s.id===svcId?'selected':''}>${esc(s.name)} · ${brl(s.price)} · ${s.duration} min</option>`).join('')}</select></div>
    <div class="fld"><label for="wk-bar">Profissional</label><select class="inp" id="wk-bar">${bars.map(b=>`<option value="${b.id}" ${(opt.barber_id||parent?.barber_id)===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}</select></div></div>
    <div class="grid2"><div class="fld"><label for="wk-date">Data</label><input class="inp" type="date" id="wk-date" value="${date}" required></div><div class="fld"><label for="wk-time">Horário</label><input class="inp" type="time" id="wk-time" required step="300" value="${opt.time||''}"></div></div>
    <div id="wk-gaps"></div>
    <div class="grid2"><div class="fld"><label for="wk-name">Cliente</label><input class="inp" id="wk-name" required value="${esc(parent?.client_name||opt.name||'')}"></div><div class="fld"><label for="wk-phone">Celular</label><input class="inp" id="wk-phone" inputmode="tel" value="${esc(maskPhone(parent?.phone||opt.phone||''))}"></div></div>
    <div class="grid2"><div class="fld"><label for="wk-price">Valor (R$)</label><input class="inp" id="wk-price" type="number" min="0" step="0.01"></div><div class="fld" style="justify-content:flex-end"><label style="display:flex;gap:8px;align-items:center;text-transform:none;letter-spacing:0;font-family:var(--f-body);font-size:15px;color:var(--text)"><input type="checkbox" id="wk-paid"> Já pago no balcão</label></div></div>
    <div class="err-msg" id="wk-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Salvar</button></div></form>`);
  let k=kind;
  const svc=()=>ADM.services.find(x=>x.id===$('#wk-svc').value);
  const setPrice=()=>{$('#wk-price').value=k==='retorno'?'0':(svc()?Number(svc().price).toFixed(2):'')};
  const help={normal:'Horário comum. O sistema não deixa marcar em cima de outro cliente.',encaixe:'Encaixe: cliente atendido num intervalo livre ou junto de outro atendimento, por decisão sua. Intervalos livres do dia aparecem abaixo.',retorno:'Retorno: volta do cliente para ajuste ou manutenção, com data própria. Valor padrão R$ 0,00 (altere se cobrar).'};
  const gaps=()=>{const el=$('#wk-gaps');if(!el)return;const g=gapsFor($('#wk-bar').value,$('#wk-date').value);
    el.innerHTML=g.length?`<div class="fld"><label>${k==='encaixe'?'Intervalos livres para encaixe':'Intervalos livres neste dia'}</label><div style="display:flex;gap:6px;flex-wrap:wrap">${g.slice(0,12).map(([a,b])=>`<button type="button" class="btn btn-line btn-sm" data-gap="${fromMin(a)}">${fromMin(a)}–${fromMin(b)} · ${b-a} min</button>`).join('')}</div></div>`:'<p style="color:var(--muted);font-size:13px">Sem intervalos livres neste dia para este profissional.</p>';
    $$('[data-gap]',el).forEach(b=>b.onclick=()=>{$('#wk-time').value=b.dataset.gap})};
  const sync=()=>{$('#wk-help').textContent=help[k];$$('[data-kind]').forEach(b=>b.classList.toggle('on',b.dataset.kind===k));setPrice();gaps()};
  $$('[data-kind]').forEach(b=>b.onclick=()=>{k=b.dataset.kind;sync()});
  $('#wk-svc').onchange=setPrice;$('#wk-bar').onchange=gaps;$('#wk-date').onchange=gaps;
  $('#wk-phone').oninput=e=>e.target.value=maskPhone(e.target.value);
  sync();
  onSubmit('#wk-form',async()=>{
    const s=svc();const date=$('#wk-date').value,time=$('#wk-time').value,name=$('#wk-name').value.trim(),price=parseFloat($('#wk-price').value);
    if(!s||!date||!time||name.length<2){$('#wk-err').textContent='Preencha serviço, data, horário e nome do cliente.';return}
    if(!(price>=0)){$('#wk-err').textContent='Informe o valor (pode ser 0).';return}
    const st=`${date}T${time}:00`;const en=new Date(new Date(st+'Z').getTime()+s.duration*60000).toISOString().slice(0,19);
    const bar=$('#wk-bar').value;
    const clash=ADM.bookings.filter(b=>b.barber_id===bar&&b.status!=='cancelado'&&b.starts_at<en&&b.ends_at>st);
    if(clash.length&&k!=='encaixe'){$('#wk-err').textContent=`${admBarber(bar)?.name||'O profissional'} já tem ${clash[0].client_name} às ${bkTime(clash[0])}. Escolha outro horário ou marque como Encaixe.`;return}
    const row=xb({code:genCode(),service_id:s.id,service_name:s.name,price,duration:s.duration,barber_id:bar,starts_at:st,ends_at:en,client_name:name,phone:digits($('#wk-phone').value),payment:'local',pay_status:($('#wk-paid').checked||price===0)?'pago':'aguardando',status:'confirmado',kind:k,source:opt.source||'balcao',parent_id:k==='retorno'&&parent?parent.id:null});
    const{data,error}=await sb.from('bookings').insert(row).select().single();
    if(error){$('#wk-err').textContent=error.code==='23P01'?'Esse profissional já tem cliente nesse horário. Use “Encaixe” para atender mesmo assim.':'Não foi possível salvar: '+error.message;return}
    if(opt.queueId)await sb.from('queue').update({status:'concluido',booking_id:data.id}).eq('id',opt.queueId);
    closeModal();agFilter.date=date;await admLoad();renderAdmin();toast(k==='retorno'?`Retorno marcado para ${fmtShort(date)} às ${time}`:k==='encaixe'?'Encaixe registrado':'Agendamento criado');
  });
}
function bkDetail(id){
  const b=ADM.bookings.find(x=>x.id===id);if(!b)return;
  const par=b.parent_id&&ADM.bookings.find(x=>x.id===b.parent_id);
  const rets=ADM.bookings.filter(x=>x.parent_id===b.id&&x.status!=='cancelado');
  const wa=`https://wa.me/55${esc(b.phone)}?text=${encodeURIComponent(`Olá, ${b.client_name.split(' ')[0]}! Aqui é da Barbearia Jogador Caro. Seu horário: ${b.service_name} em ${fmtShort(bkDate(b))} às ${bkTime(b)}.`)}`;
  openModal(`<h3>${esc(b.client_name)}</h3>
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin:-6px 0 14px">${statusPill(b)}${payPill(b)}${kindPills(b)}${presencePill(b)}</div>
    ${[['Serviço',`${esc(b.service_name)} · ${b.duration} min`],['Quando',`${fmtLong(bkDate(b))} às ${bkTime(b)}`],['Profissional',esc(admBarber(b.barber_id)?.name||'—')],['Valor',brl(b.price)],['Celular',b.phone?esc(maskPhone(b.phone)):'—'],['Código',esc(b.code)],...(b.notes?[['Observações',esc(b.notes)]]:[]),...(par?[['Retorno de',`${esc(par.service_name)} em ${fmtShort(bkDate(par))}`]]:[]),...(rets.length?[['Retorno marcado',rets.map(r=>`${fmtShort(bkDate(r))} às ${bkTime(r)}`).join(', ')]]:[])].map(([k,v])=>`<div class="sum-row" style="border-color:var(--line)"><span style="color:var(--muted)">${k}</span><span>${v}</span></div>`).join('')}
    <div class="modal-acts" style="justify-content:flex-start">
      ${b.status==='confirmado'?`<button class="btn btn-dark btn-sm" data-act="bk-done" data-id="${b.id}">Concluir</button>`:''}
      ${b.status!=='cancelado'&&b.pay_status==='aguardando'?`<button class="btn btn-line btn-sm" data-act="bk-paid" data-id="${b.id}">Pagamento recebido</button><button class="btn btn-line btn-sm" data-act="bk-tocx" data-id="${b.id}">Cobrar no caixa</button>`:''}
      ${b.status==='confirmado'&&b.pay_status!=='pago'&&!b.confirmed_at&&ADM.recursos?`<button class="btn btn-line btn-sm" data-act="bk-confirm" data-id="${b.id}">Cliente confirmou</button>`:''}
      ${b.status!=='cancelado'&&ADM.recursos?`<button class="btn btn-line btn-sm" data-act="bk-return" data-id="${b.id}">Agendar retorno</button>`:''}
      <a class="btn btn-line btn-sm" href="${wa}" target="_blank" rel="noopener">WhatsApp</a>
      ${b.status==='confirmado'?`<button class="btn btn-line btn-sm" data-act="bk-cancel" data-id="${b.id}">Cancelar</button>`:''}
      ${b.status==='cancelado'&&b.pay_status==='pago'&&b.mp_payment_id?`<button class="btn btn-dark btn-sm" data-act="bk-refund" data-id="${b.id}">Estornar</button>`:''}
      <button class="btn btn-line btn-sm" data-act="modal-close" style="margin-left:auto">Fechar</button>
    </div>`);
}
// Fila: chamar, atender, remover
async function quCall(id){
  return once('qc-'+id,async()=>{
    const{data:{session}}=await sb.auth.getSession();
    try{const r=await callFn('queue-call',{id},session?.access_token);await admLoad();renderAdmin();toast(r.whatsapp==='ok'?'Cliente chamado e avisado no WhatsApp':r.whatsapp==='simulado'?'Cliente chamado (aviso simulado na demonstração)':'Cliente chamado. A tela dele mostra “É a sua vez”.')}
    catch(e){toast(e.message)}
  });
}
function quServe(id){
  const q=ADM.queue.find(x=>x.id===id);if(!q)return;
  const now=new Date(),t=fromMin(Math.floor((now.getHours()*60+now.getMinutes())/5)*5);
  const bar=q.barber_id||ADM.barbers.find(b=>b.active&&!ADM.bookings.some(x=>x.barber_id===b.id&&x.status==='confirmado'&&bkDate(x)===ymd(now)&&toMin(bkTime(x))<=toMin(t)&&toMin(bkTime(x))+Number(x.duration)>toMin(t)))?.id;
  bookingForm({kind:'encaixe',date:ymd(now),time:t,barber_id:bar,name:q.name,phone:q.phone,source:'fila',queueId:q.id});
  if(q.service_id&&$('#wk-svc'))$('#wk-svc').value=q.service_id,$('#wk-svc').onchange();
}
function servicesHTML(){
  return `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Serviço</th><th>Duração</th><th class="r">Valor</th><th>No site</th><th class="r">Ações</th></tr></thead><tbody>
  ${ADM.services.map(s=>`<tr><td><b>${esc(s.name)}</b>${s.featured?' <span class="pill gold">Assinatura</span>':''}<small>${esc(s.description)}</small></td><td class="num">${s.duration} min</td><td class="r num"><b>${brl(s.price)}</b></td>
  <td><button class="switch ${s.active?'on':''}" data-act="svc-toggle" data-id="${s.id}" aria-label="${s.active?'Ocultar do site':'Mostrar no site'}" aria-pressed="${s.active}"></button></td>
  <td><div class="acts"><button class="btn btn-line btn-sm" data-act="svc-edit" data-id="${s.id}">Editar</button><button class="btn btn-line btn-sm" data-act="svc-del" data-id="${s.id}">Excluir</button></div></td></tr>`).join('')||'<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:40px">Cadastre seu primeiro serviço.</td></tr>'}
  </tbody></table></div>`;
}
function svcForm(s){
  s=s||{name:'',description:'',price:'',duration:30,featured:false,sort:ADM.services.length+1};
  openModal(`<h3>${s.id?'Editar serviço':'Novo serviço'}</h3><form id="svc-form" class="stack">
    <div class="fld"><label for="sv-name">Nome</label><input class="inp" id="sv-name" required value="${esc(s.name)}"></div>
    <div class="fld"><label for="sv-desc">Descrição</label><input class="inp" id="sv-desc" value="${esc(s.description)}"></div>
    <div class="grid2"><div class="fld"><label for="sv-price">Valor (R$)</label><input class="inp" id="sv-price" type="number" min="0" step="0.01" required value="${s.price}"></div>
    <div class="fld"><label for="sv-dur">Duração</label><select class="inp" id="sv-dur">${[15,20,30,40,45,60,75,90,120,150,180].map(m=>`<option value="${m}" ${+s.duration===m?'selected':''}>${m} min</option>`).join('')}</select></div></div>
    <div class="fld"><label for="sv-sort">Ordem na tabela</label><input class="inp" id="sv-sort" type="number" value="${s.sort??0}"></div>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="sv-feat" ${s.featured?'checked':''}> Destacar como serviço assinatura</label>
    <div class="err-msg" id="sv-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Salvar</button></div></form>`);
  onSubmit('#svc-form',async e=>{
    const name=$('#sv-name').value.trim(),price=parseFloat($('#sv-price').value);
    if(!name||!(price>=0)){$('#sv-err').textContent='Preencha nome e valor.';return}
    const data={name,description:$('#sv-desc').value.trim(),price,duration:+$('#sv-dur').value,featured:$('#sv-feat').checked,sort:+$('#sv-sort').value||0};
    const{error}=s.id?await sb.from('services').update(data).eq('id',s.id):await sb.from('services').insert(data);
    if(error){$('#sv-err').textContent='Não foi possível salvar: '+error.message;return}
    closeModal();await refreshAll();toast('Serviço salvo');
  });
}
function barbersHTML(){
  const mk=ymd(new Date()).slice(0,7);
  return `<div class="tbl-wrap"><table class="tbl" style="min-width:760px"><thead><tr><th>Barbeiro</th><th>Especialidade</th><th>Avisos de agendamento</th><th class="r">Comissão</th><th class="r">Atend. no mês</th><th>Ativo</th><th class="r">Ações</th></tr></thead><tbody>
  ${ADM.barbers.map(b=>{const c=ADM.bookings.filter(x=>x.barber_id===b.id&&bkDate(x).startsWith(mk)&&x.status!=='cancelado').length;return `<tr><td><div style="display:flex;align-items:center;gap:12px"><span class="avatar" style="width:40px;height:40px;font-size:16px">${esc(initials(b.name))}</span><b>${esc(b.name)}</b></div></td><td>${esc(b.role)}</td>
  <td>${b.whatsapp||b.email?`${b.whatsapp?esc(maskPhone(b.whatsapp)):''}<small>${esc(b.email||'')}</small>`:'<span class="pill warn">Sem contato</span>'}</td>
  <td class="r num">${+(b.commission_service??0)}% serv.<small>${+(b.commission_product??0)}% prod.</small></td><td class="r num">${c}</td>
  <td><button class="switch ${b.active?'on':''}" data-act="bar-toggle" data-id="${b.id}" aria-label="Ativar ou pausar" aria-pressed="${b.active}"></button></td>
  <td><div class="acts"><button class="btn btn-line btn-sm" data-act="bar-edit" data-id="${b.id}">Editar</button><button class="btn btn-line btn-sm" data-act="bar-del" data-id="${b.id}">Excluir</button></div></td></tr>`}).join('')}
  </tbody></table></div>`;
}
function barForm(b){
  b=b||{name:'',role:'',sort:ADM.barbers.length+1,commission_service:40,commission_product:10,email:'',whatsapp:''};
  const notif=ADM.notif;
  openModal(`<h3>${b.id?'Editar barbeiro':'Novo barbeiro'}</h3><form id="bar-form" class="stack">
    <div class="fld"><label for="br-name">Nome</label><input class="inp" id="br-name" required value="${esc(b.name)}"></div>
    <div class="fld"><label for="br-role">Especialidade</label><input class="inp" id="br-role" value="${esc(b.role)}" placeholder="Ex.: degradê e navalha"></div>
    ${notif?`<div class="grid2"><div class="fld"><label for="br-wa">WhatsApp do barbeiro</label><input class="inp" id="br-wa" inputmode="tel" value="${esc(maskPhone(b.whatsapp||''))}" placeholder="(11) 98765-4321"></div><div class="fld"><label for="br-email">E-mail do barbeiro</label><input class="inp" id="br-email" type="email" value="${esc(b.email||'')}"></div></div>
    <p style="color:var(--muted);font-size:13px;margin-top:-6px">Cada agendamento pago chega automaticamente nesse WhatsApp e e-mail.</p>`:''}
    ${ADM.gestao?`<div class="grid2"><div class="fld"><label for="br-cs">Comissão em serviços (%)</label><input class="inp" id="br-cs" type="number" min="0" max="100" step="0.5" value="${+(b.commission_service??40)}"></div><div class="fld"><label for="br-cp">Comissão em produtos (%)</label><input class="inp" id="br-cp" type="number" min="0" max="100" step="0.5" value="${+(b.commission_product??10)}"></div></div>`:''}
    <div class="err-msg" id="br-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Salvar</button></div></form>`);
  if($('#br-wa'))$('#br-wa').oninput=e=>e.target.value=maskPhone(e.target.value);
  onSubmit('#bar-form',async e=>{const name=$('#br-name').value.trim();if(!name)return;const data={name,role:$('#br-role').value.trim()};
    let contact=null;
    if(notif){const wa=digits($('#br-wa').value),em=$('#br-email').value.trim();if(wa&&(wa.length<10||wa.length>11)){$('#br-err').textContent='WhatsApp com DDD, por exemplo (11) 98765-4321.';return}if(em&&!isEmail(em)){$('#br-err').textContent='E-mail inválido.';return}contact={whatsapp:wa,email:em.toLowerCase()}}
    if(ADM.gestao){const cs=+$('#br-cs').value,cp=+$('#br-cp').value;if(!(cs>=0&&cs<=100&&cp>=0&&cp<=100)){$('#br-err').textContent='Comissões entre 0 e 100%.';return}data.commission_service=cs;data.commission_product=cp}
    const r=b.id?await sb.from('barbers').update(data).eq('id',b.id).select().single():await sb.from('barbers').insert({...data,sort:b.sort}).select().single();
    if(r.error){$('#br-err').textContent='Não foi possível salvar: '+r.error.message;return}
    if(contact){const{error:ce}=await sb.from('barber_contacts').upsert({barber_id:r.data.id,...contact});if(ce){$('#br-err').textContent='Barbeiro salvo, mas o contato não: '+ce.message;return}}
    closeModal();await refreshAll();toast('Barbeiro salvo')});
}
/* ---------- Configurações: duas partes (barbearia/administrador × o que o cliente vê) ---------- */
let cfgView='barbearia';
const cfgHasRules=()=>ADM.settings&&'cancel_hours' in ADM.settings;
function configHTML(){
  const st=ADM.settings,R=RULES();
  const seg=`<div class="toolbar"><div class="seg" role="group" aria-label="Parte das configurações"><button type="button" class="${cfgView==='barbearia'?'on':''}" data-act="cfg-view" data-v="barbearia">Barbearia e administrador</button><button type="button" class="${cfgView==='cliente'?'on':''}" data-act="cfg-view" data-v="cliente">Para o cliente</button></div></div>`;
  const opt=(list,cur,fmt)=>list.map(v=>`<option value="${v}" ${+cur===+v?'selected':''}>${fmt(v)}</option>`).join('');
  if(cfgView==='barbearia'){
    const adminUrl=siteBase()+'admin.html';
    return seg+`<p class="cfg-intro">Dados internos da barbearia e da sua conta. Nada aqui muda as regras de agendamento.</p>
    <form id="cfg-form"><div class="set-grid">
      <div class="card stack"><div class="card-h" style="margin:0"><h3>Contato da barbearia</h3></div>
        <div class="fld"><label for="cf-wa">WhatsApp</label><input class="inp" id="cf-wa" inputmode="tel" value="${esc(maskPhone(st.whatsapp))}"><small class="hint-s">Aparece no site e nos botões “Falar no WhatsApp”.</small></div>
        <div class="fld"><label for="cf-addr">Endereço</label><input class="inp" id="cf-addr" value="${esc(st.address)}"></div>
        ${cfgHasRules()?`<div class="fld"><label for="cf-ig">Instagram</label><input class="inp" id="cf-ig" value="${esc(st.instagram||'')}" placeholder="@jogadorcaro"><small class="hint-s">Opcional. Vira um botão no rodapé do site.</small></div>`:''}
      </div>
      <div class="card stack"><div class="card-h" style="margin:0"><h3>Avisos para a equipe</h3></div>
        ${ADM.notif?`<div class="fld"><label for="cf-nmail">E-mail do dono</label><input class="inp" id="cf-nmail" type="email" value="${esc(ADM.ownerEmail)}" placeholder="Opcional"><small class="hint-s">Recebe uma cópia de cada agendamento pago.</small></div>`:'<p class="hint-s">Os avisos por e-mail ficam disponíveis depois de rodar o <b>melhorias.sql</b>.</p>'}
        <p class="hint-s">O WhatsApp e o e-mail de cada barbeiro ficam em <button type="button" class="lnk-d" data-act="adm-tab" data-tab="equipe">Equipe</button>. Os pagamentos Pix e cartão caem direto na sua conta Mercado Pago.</p>
      </div>
      <div class="card stack"><div class="card-h" style="margin:0"><h3>Sua conta de administrador</h3></div>
        <p style="margin:0">Conectado como <b>${esc(admUser?.email||'')}</b></p>
        <p class="hint-s" style="margin:0">A senha, a verificação em duas etapas e a saída automática ficam em <b>Segurança</b>.</p>
        <div><button type="button" class="btn btn-line btn-sm" data-act="adm-tab" data-tab="seguranca">Abrir Segurança</button></div>
      </div>
      <div class="card stack"><div class="card-h" style="margin:0"><h3>Endereços</h3></div>
        <div class="fld"><label for="cf-admurl">Painel da equipe (salve nos favoritos)</label><div style="display:flex;gap:6px"><input class="inp" id="cf-admurl" readonly value="${esc(adminUrl)}"><button type="button" class="btn btn-line btn-sm" data-act="copy-link" data-for="cf-admurl">Copiar</button></div></div>
        <p class="hint-s" style="margin:0">O site do cliente não mostra mais o acesso da equipe. Entre sempre por este endereço.</p>
        <div><button type="button" class="btn btn-line btn-sm" data-act="go-site">Abrir o site do cliente</button></div>
      </div>
    </div>
    <div class="cfg-save"><button class="btn btn-dark" type="submit">Salvar</button></div></form>`;
  }
  const has=cfgHasRules();
  const dayRow=d=>{const h=st.hours[String(d)],p=(R.breaks||{})[String(d)];return `<div class="hrow ${h?'':'closed'}" data-day="${d}">
      <label class="hday"><input type="checkbox" id="cf-open-${d}" ${h?'checked':''}> ${WD[d]}</label>
      <span class="hpair"><input class="inp" type="time" id="cf-o-${d}" value="${h?h[0]:'09:00'}" aria-label="${WD[d]}: abre"><span>às</span><input class="inp" type="time" id="cf-c-${d}" value="${h?h[1]:'18:00'}" aria-label="${WD[d]}: fecha"></span>
      ${has?`<label class="hbrk"><input type="checkbox" id="cf-b-${d}" ${Array.isArray(p)?'checked':''}> Pausa</label>
      <span class="hpair hbrk-t"><input class="inp" type="time" id="cf-bs-${d}" value="${Array.isArray(p)?p[0]:'12:00'}" aria-label="${WD[d]}: início da pausa"><span>às</span><input class="inp" type="time" id="cf-be-${d}" value="${Array.isArray(p)?p[1]:'13:00'}" aria-label="${WD[d]}: fim da pausa"></span>`:''}
    </div>`};
  return seg+`<p class="cfg-intro">Regras que o cliente vê no site, no agendamento e no WhatsApp.</p>
  ${has?'':`<div class="notice"><span>Para ajustar pausa de almoço, antecedência, prazo de cancelamento, parcelamento e carência do clube, rode o arquivo <b>supabase/configuracoes.sql</b> no SQL Editor do Supabase. Até lá, valem os valores padrão.</span></div>`}
  <form id="cfg-form"><div class="set-grid">
    <div class="card stack cfg-wide"><div class="card-h" style="margin:0"><h3>Horário de funcionamento</h3><button type="button" class="btn btn-line btn-sm" data-act="cfg-copy-day">Copiar segunda para os outros dias</button></div>
      <div class="hours-ed2">${[1,2,3,4,5,6,0].map(dayRow).join('')}</div>
      ${has?'<p class="hint-s" style="margin:0">A pausa (almoço) some da agenda online e do robô do WhatsApp. No painel, você ainda consegue encaixar alguém nesse horário.</p>':''}
    </div>
    <div class="card stack"><div class="card-h" style="margin:0"><h3>Agendamento online</h3></div>
      <div class="fld"><label for="cf-int">Intervalo entre horários</label><select class="inp" id="cf-int">${opt([10,15,20,30,45,60],st.slot_interval,v=>v+' min')}</select><small class="hint-s">De quanto em quanto tempo aparecem os horários livres.</small></div>
      ${has?`<div class="fld"><label for="cf-adv">Antecedência mínima</label><select class="inp" id="cf-adv">${opt([0,10,30,60,120,240,720,1440],R.min_advance_min,v=>v==0?'Sem mínimo':v<60?v+' minutos':v<1440?(v/60)+' hora'+(v>60?'s':''):'1 dia')}</select></div>
      <div class="fld"><label for="cf-days">Agendar até quantos dias à frente</label><select class="inp" id="cf-days">${opt([7,14,21,30,45,60,90,120,180],R.max_days_ahead,v=>v+' dias')}</select></div>`:''}
    </div>
    ${has?`<div class="card stack"><div class="card-h" style="margin:0"><h3>Cancelamento e pagamento</h3></div>
      <div class="fld"><label for="cf-cancel">Cliente pode cancelar online</label><select class="inp" id="cf-cancel">${opt([0,1,2,3,4,6,12,24,48],R.cancel_hours,v=>hTxt(v))}</select></div>
      <div class="grid2"><div class="fld"><label for="cf-inst">Parcelas no crédito</label><select class="inp" id="cf-inst">${opt([1,2,3,4,5,6,10,12],R.max_installments,v=>v==1?'Só à vista':'Até '+v+'x')}</select></div>
      <div class="fld"><label for="cf-instmin">Parcelar a partir de (R$)</label><input class="inp" id="cf-instmin" type="number" min="0" step="1" value="${+R.installment_min}"></div></div>
      ${ADM.club?`<div class="fld"><label for="cf-grace">Clube: tolerância depois do vencimento</label><select class="inp" id="cf-grace">${opt([0,3,5,7,10,15],R.club_grace_days,v=>v==0?'Nenhuma (suspende no dia seguinte)':v+' dias')}</select><small class="hint-s">Durante a tolerância, o assinante atrasado continua usando o plano.</small></div>`:''}
    </div>`:''}
    <div class="card stack cfg-preview"><div class="card-h" style="margin:0"><h3>Como o cliente vê</h3></div><div id="cfg-prev"></div></div>
  </div>
  <div class="cfg-save"><button class="btn btn-dark" type="submit">Salvar regras</button></div></form>`;
}
// Lê o formulário "Para o cliente" (sem salvar), para a prévia e para salvar
function cfgReadClient(){
  const has=cfgHasRules(),hours={},breaks={};
  for(const d of [0,1,2,3,4,5,6]){
    if(!$('#cf-open-'+d).checked){hours[d]=null;continue}
    const o=$('#cf-o-'+d).value,c=$('#cf-c-'+d).value;
    if(!o||!c||toMin(c)<=toMin(o))return{err:`${WD[d]}: o fechamento precisa ser depois da abertura.`};
    hours[d]=[o,c];
    if(has&&$('#cf-b-'+d).checked){const bs=$('#cf-bs-'+d).value,be=$('#cf-be-'+d).value;
      if(!bs||!be||toMin(be)<=toMin(bs))return{err:`${WD[d]}: o fim da pausa precisa ser depois do início.`};
      if(toMin(bs)<toMin(o)||toMin(be)>toMin(c))return{err:`${WD[d]}: a pausa precisa ficar dentro do horário de funcionamento.`};
      breaks[d]=[bs,be]}
  }
  const patch={hours,slot_interval:+$('#cf-int').value};
  if(has){Object.assign(patch,{breaks,min_advance_min:+$('#cf-adv').value,max_days_ahead:+$('#cf-days').value,cancel_hours:+$('#cf-cancel').value,max_installments:+$('#cf-inst').value,installment_min:Math.max(0,+$('#cf-instmin').value||0)});
    if($('#cf-grace'))patch.club_grace_days=+$('#cf-grace').value}
  return{patch};
}
function cfgPreview(){
  const box=$('#cfg-prev');if(!box)return;const r=cfgReadClient();
  if(r.err){box.innerHTML=`<p class="hint-s" style="color:var(--bad);margin:0">${esc(r.err)}</p>`;return}
  const p={...RULES(),...r.patch},adv=+p.min_advance_min;
  const open=[1,2,3,4,5,6,0].filter(d=>p.hours[d]),closed=[1,2,3,4,5,6,0].filter(d=>!p.hours[d]);
  const lines=[
    `Horários a cada <b>${p.slot_interval} min</b>${adv?`, com pelo menos <b>${adv<60?adv+' minutos':adv<1440?(adv/60)+(adv>60?' horas':' hora'):'1 dia'}</b> de antecedência`:''}, até <b>${p.max_days_ahead} dias</b> à frente.`,
    closed.length?`Fechado: ${closed.map(d=>WD[d].toLowerCase()).join(', ')}.`:'Aberto todos os dias.',
    Object.keys(p.breaks||{}).length?`Pausa: ${Object.entries(p.breaks).map(([d,b])=>`${WDS[d]} ${b[0]}–${b[1]}`).join(' · ')}.`:'Sem pausa no meio do dia.',
    `Cancelamento grátis ${hTxt(p.cancel_hours)}.`,
    +p.max_installments>1?`Cartão em até <b>${p.max_installments}x</b> sem juros a partir de ${brl(p.installment_min)}.`:'Cartão só à vista.',
    ADM.club?`Clube: ${+p.club_grace_days?`${p.club_grace_days} dias de tolerância`:'sem tolerância'} depois do vencimento.`:''].filter(Boolean);
  box.innerHTML=`<ul class="cfg-list">${lines.map(l=>`<li>${l}</li>`).join('')}</ul>`;
}
function bindConfig(){
  const wa=$('#cf-wa');
  if(cfgView==='barbearia'){
    wa.oninput=e=>e.target.value=maskPhone(e.target.value);
    onSubmit('#cfg-form',async()=>{
      const patch={whatsapp:digits(wa.value),address:$('#cf-addr').value.trim()};
      if(patch.whatsapp&&patch.whatsapp.length<10)return toast('WhatsApp: informe o número com DDD');
      if($('#cf-ig'))patch.instagram=$('#cf-ig').value.trim().replace(/^https?:\/\/(www\.)?instagram\.com\//,'@').replace(/\/$/,'');
      const nm=$('#cf-nmail')?$('#cf-nmail').value.trim():null;
      if(nm&&!isEmail(nm))return toast('E-mail do dono inválido');
      const{error}=await sb.from('settings').update(patch).eq('id',1);
      if(error)return toast('Não foi possível salvar: '+error.message);
      if(nm!==null){const{error:ne}=await sb.from('notify_settings').upsert({id:1,owner_email:nm.toLowerCase()});if(ne)return toast('Salvo, mas o e-mail do dono não: '+ne.message)}
      await refreshAll();toast('Dados da barbearia salvos');
    });
    return;
  }
  const sync=()=>{[0,1,2,3,4,5,6].forEach(d=>{const on=$('#cf-open-'+d).checked;$('#cf-o-'+d).disabled=!on;$('#cf-c-'+d).disabled=!on;$(`.hrow[data-day="${d}"]`).classList.toggle('closed',!on);
    const b=$('#cf-b-'+d);if(b){b.disabled=!on;$('#cf-bs-'+d).disabled=!on||!b.checked;$('#cf-be-'+d).disabled=!on||!b.checked}});cfgPreview()};
  $('#cfg-form').addEventListener('input',sync);$('#cfg-form').addEventListener('change',sync);sync();
  onSubmit('#cfg-form',async()=>{
    const r=cfgReadClient();if(r.err)return toast(r.err);
    const{error}=await sb.from('settings').update(r.patch).eq('id',1);
    if(error)return toast('Não foi possível salvar: '+error.message);
    await refreshAll();toast('Regras salvas. O site já mostra os novos valores.');
  });
}
/* ================= GESTÃO ================= */
const METHODS={dinheiro:'Dinheiro',pix:'Pix',debito:'Débito',credito:'Crédito'};
const EXP_CATS=['Aluguel','Energia/Água','Internet','Produtos/Estoque','Comissões','Salários','Marketing','Materiais','Impostos','Outros'];
const sum=(a,f)=>a.reduce((s,x)=>s+(Number(f(x))||0),0);
const fmtTs=ts=>`${fmtShort(dOf(ts))} ${tOf(ts)}`;
const monthName=mk=>{const[y,m]=mk.split('-').map(Number);return new Date(y,m-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'})};

/* ---------- Clube de assinaturas (painel) ---------- */
let clubView='assinantes',clubF='todos',clubQ='';
const planById=id=>(ADM.plans||[]).find(p=>p.id===id);
const subById=id=>(ADM.subs||[]).find(x=>x.id===id);
// Assinatura em aberto de um celular
const subByPhone=ph=>{ph=digits(ph);return ph.length>=10?(ADM.subs||[]).find(x=>x.phone===ph&&x.status!=='cancelada'):null};
function subUsed(x,day){const mk=String(day||ymd(new Date())).slice(0,7);
  return (ADM.uses||[]).filter(u=>u.subscription_id===x.id&&String(u.used_on).startsWith(mk)).length
    +ADM.bookings.filter(b=>b.subscription_id===x.id&&b.status==='confirmado'&&bkDate(b).startsWith(mk)&&!(ADM.uses||[]).some(u=>u.booking_id===b.id)).length}
function clubAdmHTML(){
  const t=ymd(new Date()),mk=t.slice(0,7),in7=ymd(addDays(new Date(),7));
  const S=ADM.subs.map(x=>({...x,st:clubState(x),plan:planById(x.plan_id)||{name:'Plano removido',price:0}}));
  const live=S.filter(x=>clubOk(x.st)),late=S.filter(x=>x.st==='atrasada'||x.st==='inadimplente');
  const mrr=sum(S.filter(x=>x.auto_renew&&(x.st==='ativa'||x.st==='atrasada')),x=>x.plan.price);
  const recv=sum(ADM.sales.filter(x=>x.status==='ok'&&String(x.day).startsWith(mk)),x=>sum((x.items||[]).filter(i=>i.kind==='plano'),i=>i.qty*i.price));
  const renew=S.filter(x=>x.st==='ativa'&&String(x.paid_until)<=in7);
  const cancM=S.filter(x=>x.canceled_at&&String(x.canceled_at).slice(0,7)===mk).length;
  const kpis=`<div class="kpis">
    <div class="kpi hl"><div class="k">Assinantes ativos</div><div class="v">${live.length}</div><div class="s">${S.filter(x=>x.st==='pendente').length} aguardando o 1º pagamento</div></div>
    <div class="kpi"><div class="k">Receita recorrente</div><div class="v">${brl(mrr)}</div><div class="s">por mês · recebido em ${MS[new Date().getMonth()]}: ${brl(recv)}</div></div>
    <div class="kpi"><div class="k">Em atraso</div><div class="v" style="color:${late.length?'var(--warn)':'inherit'}">${late.length}</div><div class="s">${brl(sum(late,x=>x.plan.price))} a receber</div></div>
    <div class="kpi"><div class="k">Renovam em 7 dias</div><div class="v">${renew.length}</div><div class="s">${cancM} cancelamento(s) no mês</div></div>
  </div>`;
  const seg=`<div class="toolbar"><div class="seg" role="group" aria-label="Seção do clube"><button class="${clubView==='assinantes'?'on':''}" data-act="club-view" data-v="assinantes">Assinantes</button><button class="${clubView==='planos'?'on':''}" data-act="club-view" data-v="planos">Planos (${ADM.plans.length})</button></div>`;
  if(clubView==='planos')return kpis+seg+`</div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Plano</th><th class="r">Mensalidade</th><th>Inclui</th><th class="r">Assinantes</th><th>No site</th><th></th></tr></thead><tbody>
    ${ADM.plans.map(p=>`<tr><td><b>${esc(p.name)}</b>${p.featured?' <span class="pill gold">Destaque</span>':''}<small>${esc(p.description||'')}</small></td><td class="r num"><b>${brl(p.price)}</b></td>
      <td>${p.uses_per_month?`${p.uses_per_month} por mês`:'Ilimitado'}<small>${esc(joinPt(ADM.services.filter(x=>(p.service_ids||[]).includes(x.id)).map(x=>x.name)))||'Nenhum serviço'}${+p.product_discount?` · ${+p.product_discount}% em produtos`:''}</small></td>
      <td class="r num">${S.filter(x=>x.plan_id===p.id&&x.st!=='cancelada').length}</td><td>${p.active?'<span class="pill ok">Visível</span>':'<span class="pill neutral">Oculto</span>'}</td>
      <td><div class="acts"><button class="btn btn-line btn-sm" data-act="plan-edit" data-id="${p.id}">Editar</button></div></td></tr>`).join('')||'<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:24px">Nenhum plano. Clique em Novo plano.</td></tr>'}
    </tbody></table></div>`;
  const q=clubQ.trim().toLowerCase(),qd=digits(clubQ);
  const F={todos:x=>x.st!=='cancelada',em_dia:x=>x.st==='ativa'||x.st==='encerrando',atraso:x=>x.st==='atrasada'||x.st==='inadimplente',pendentes:x=>x.st==='pendente',cancelados:x=>x.st==='cancelada'};
  const ord={inadimplente:0,atrasada:1,pendente:2,ativa:3,encerrando:4,cancelada:5};
  const list=S.filter(F[clubF]||F.todos).filter(x=>!q||x.client_name.toLowerCase().includes(q)||(qd.length>=3&&x.phone.includes(qd))||String(x.email).toLowerCase().includes(q))
    .sort((a,b)=>(ord[a.st]-ord[b.st])||String(a.paid_until||'').localeCompare(String(b.paid_until||'')));
  return kpis+seg+`<div class="fld" style="flex:1;min-width:200px"><label for="club-q">Buscar</label><input class="inp" id="club-q" value="${esc(clubQ)}" placeholder="Nome, celular ou e-mail"></div>
    <div class="fld"><label for="club-f">Mostrar</label><select class="inp" id="club-f">${[['todos','Todos os atuais'],['em_dia','Em dia'],['atraso','Em atraso'],['pendentes','Aguardando pagamento'],['cancelados','Cancelados']].map(([k,l])=>`<option value="${k}" ${clubF===k?'selected':''}>${l}</option>`).join('')}</select></div></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Assinante</th><th>Plano</th><th>Situação</th><th>Pago até</th><th class="r">Uso no mês</th><th></th></tr></thead><tbody>
    ${list.map(x=>{const u=subUsed(x),lim=x.plan.uses_per_month;return `<tr><td><b>${esc(x.client_name)}</b><small>${esc(maskPhone(x.phone))}${x.email?' · '+esc(x.email):''}</small></td>
      <td>${esc(x.plan.name)}<small>${brl(x.plan.price)}/mês · ${x.billing==='automatico'&&x.auto_renew?'cartão automático':'paga na barbearia'}</small></td>
      <td>${clubPillHTML(x.st)}</td><td class="num">${x.paid_until?fmtShort(String(x.paid_until))+'<small>'+String(x.paid_until).slice(0,4)+'</small>':'—'}</td>
      <td class="r num">${lim?`${u}/${lim}`:u}</td>
      <td><div class="acts">${x.st!=='cancelada'?`<button class="btn btn-${x.st==='ativa'||x.st==='encerrando'?'line':'dark'} btn-sm" data-act="sub-pay" data-id="${x.id}">Receber</button>`:''}<button class="btn btn-line btn-sm" data-act="sub-edit" data-id="${x.id}">Detalhes</button><a class="btn btn-line btn-sm" href="https://wa.me/55${esc(x.phone)}?text=${encodeURIComponent(clubWaMsg(x))}" target="_blank" rel="noopener">WhatsApp</a></div></td></tr>`}).join('')||'<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:24px">Nenhum assinante neste filtro.</td></tr>'}
    </tbody></table></div>`;
}
function clubWaMsg(x){const f=String(x.client_name).split(' ')[0];
  if(x.st==='atrasada'||x.st==='inadimplente')return `Olá, ${f}! A mensalidade do ${x.plan.name} venceu em ${fmtShort(String(x.paid_until))}. Você pode pagar no cartão pela sua conta no site ou aqui na barbearia. Qualquer dúvida, é só chamar!`;
  if(x.st==='pendente')return `Olá, ${f}! Falta só o pagamento da primeira mensalidade do ${x.plan.name} para liberar seus benefícios. Pode ser no cartão pela sua conta no site ou aqui na barbearia.`;
  return `Olá, ${f}! Aqui é da Barbearia Jogador Caro.`}
function bindClubAdm(){
  const q=$('#club-q');if(q)q.oninput=e=>{clubQ=e.target.value;const pos=e.target.selectionStart;renderAdmin();const n=$('#club-q');n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}};
  const f=$('#club-f');if(f)f.onchange=e=>{clubF=e.target.value;renderAdmin()};
}
function planForm(p){
  p=p||{name:'',description:'',price:'',service_ids:[],uses_per_month:4,product_discount:10,perks:'',active:true,featured:false,sort:ADM.plans.length+1};
  const n=S=>S.filter(x=>x.plan_id===p.id&&x.status!=='cancelada').length;
  openModal(`<h3>${p.id?'Editar plano':'Novo plano'}</h3><form id="plan-form" class="stack">
    <div class="fld"><label for="pl-name">Nome</label><input class="inp" id="pl-name" required value="${esc(p.name)}" placeholder="Ex.: Clube Corte"></div>
    <div class="fld"><label for="pl-desc">Frase curta</label><input class="inp" id="pl-desc" value="${esc(p.description)}" placeholder="Ex.: Para quem mantém o corte sempre em dia."></div>
    <div class="grid2"><div class="fld"><label for="pl-price">Mensalidade (R$)</label><input class="inp" id="pl-price" type="number" min="1" step="0.01" required value="${p.price}"></div>
    <div class="fld"><label for="pl-uses">Atendimentos por mês</label><input class="inp" id="pl-uses" type="number" min="1" max="60" value="${p.uses_per_month??''}" placeholder="Vazio = ilimitado"></div></div>
    <fieldset class="fld" style="border:0;padding:0;margin:0"><legend style="font-weight:600;margin-bottom:6px">Serviços incluídos</legend><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:6px">${ADM.services.filter(x=>x.active||(p.service_ids||[]).includes(x.id)).map(x=>`<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" name="pl-svc" value="${x.id}" ${(p.service_ids||[]).includes(x.id)?'checked':''}> ${esc(x.name)}</label>`).join('')}</div></fieldset>
    <div class="grid2"><div class="fld"><label for="pl-disc">Desconto nos produtos (%)</label><input class="inp" id="pl-disc" type="number" min="0" max="50" step="1" value="${+p.product_discount||0}"></div>
    <div class="fld"><label for="pl-sort">Ordem no site</label><input class="inp" id="pl-sort" type="number" value="${p.sort??0}"></div></div>
    <div class="fld"><label for="pl-perks">Outros benefícios (um por linha)</label><textarea class="inp" id="pl-perks" rows="3" placeholder="Bebida por conta da casa&#10;Prioridade na fila de espera">${esc(p.perks||'')}</textarea></div>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pl-active" ${p.active?'checked':''}> Mostrar no site e aceitar novas assinaturas</label>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pl-feat" ${p.featured?'checked':''}> Destacar como “Mais escolhido”</label>
    ${p.id&&n(ADM.subs)?`<p style="color:var(--muted);font-size:14px;margin:0">${n(ADM.subs)} assinante(s) neste plano. Mudar o valor vale para as próximas mensalidades pagas na barbearia; quem paga no cartão automático continua com o valor antigo até assinar de novo.</p>`:''}
    <div class="err-msg" id="pl-err" style="color:var(--bad)"></div>
    <div class="modal-acts">${p.id&&!ADM.subs.some(x=>x.plan_id===p.id)?`<button type="button" class="btn btn-line" data-act="plan-del" data-id="${p.id}" style="margin-right:auto">Excluir</button>`:''}<button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Salvar</button></div></form>`);
  onSubmit('#plan-form',async()=>{
    const name=$('#pl-name').value.trim(),price=parseFloat($('#pl-price').value),uses=$('#pl-uses').value.trim(),disc=parseFloat($('#pl-disc').value)||0;
    const svc=$$('input[name=pl-svc]:checked').map(i=>i.value);
    if(!name||!(price>0)){$('#pl-err').textContent='Preencha nome e mensalidade.';return}
    if(!svc.length){$('#pl-err').textContent='Marque pelo menos um serviço incluído.';return}
    if(uses&&!(+uses>=1&&+uses<=60)){$('#pl-err').textContent='Atendimentos por mês: de 1 a 60, ou vazio para ilimitado.';return}
    if(disc<0||disc>50){$('#pl-err').textContent='O desconto vai de 0 a 50%.';return}
    const data={name,description:$('#pl-desc').value.trim(),price,service_ids:svc,uses_per_month:uses?+uses:null,product_discount:disc,perks:$('#pl-perks').value.trim(),active:$('#pl-active').checked,featured:$('#pl-feat').checked,sort:+$('#pl-sort').value||0};
    const{error}=p.id?await sb.from('plans').update(data).eq('id',p.id):await sb.from('plans').insert(data);
    if(error){$('#pl-err').textContent='Não foi possível salvar: '+error.message;return}
    closeModal();await refreshAll();toast('Plano salvo');
  });
}
function subNewForm(){
  if(!ADM.plans.some(p=>p.active))return toast('Cadastre um plano antes.');
  openModal(`<h3>Novo assinante</h3><form id="sub-form" class="stack">
    <div class="grid2"><div class="fld"><label for="sb-phone">Celular</label><input class="inp" id="sb-phone" inputmode="tel" required placeholder="(11) 98765-4321"></div>
    <div class="fld"><label for="sb-name">Nome</label><input class="inp" id="sb-name" required></div></div>
    <div class="fld"><label for="sb-email">E-mail (o mesmo da conta no site, para ver o plano lá)</label><input class="inp" id="sb-email" type="email"></div>
    <div class="fld"><label for="sb-plan">Plano</label><select class="inp" id="sb-plan">${ADM.plans.filter(p=>p.active).map(p=>`<option value="${p.id}">${esc(p.name)} · ${brl(p.price)}/mês</option>`).join('')}</select></div>
    <div class="grid2"><div class="fld"><label for="sb-method">Primeira mensalidade</label><select class="inp" id="sb-method"><option value="">Ainda não pagou</option>${Object.entries(METHODS).map(([k,l])=>`<option value="${k}">Paga agora · ${l}</option>`).join('')}</select></div>
    <div class="fld"><label for="sb-months">Meses pagos</label><select class="inp" id="sb-months">${[1,2,3,6,12].map(m=>`<option value="${m}">${m}</option>`).join('')}</select></div></div>
    <div class="err-msg" id="sb-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Cadastrar</button></div></form>`);
  const ph=$('#sb-phone');ph.oninput=()=>{ph.value=maskPhone(ph.value);const c=ADM.clients.find(x=>x.phone===digits(ph.value));if(c){if(!$('#sb-name').value)$('#sb-name').value=c.name||'';if(!$('#sb-email').value)$('#sb-email').value=c.email||''}};
  onSubmit('#sub-form',async()=>{
    const phone=digits(ph.value),name=$('#sb-name').value.trim(),email=$('#sb-email').value.trim().toLowerCase(),plan_id=$('#sb-plan').value,m=$('#sb-method').value;
    if(phone.length<10){$('#sb-err').textContent='Informe o celular com DDD.';return}
    if(name.length<3){$('#sb-err').textContent='Informe o nome do cliente.';return}
    if(email&&!isEmail(email)){$('#sb-err').textContent='E-mail inválido.';return}
    if(subByPhone(phone)){$('#sb-err').textContent='Este celular já tem uma assinatura em aberto.';return}
    const acc=email&&(ADM.accounts||[]).find(a=>String(a.email).toLowerCase()===email);
    const{data,error}=await sb.from('subscriptions').insert({plan_id,client_name:name,phone,email,user_id:acc?acc.user_id:null}).select().single();
    if(error){$('#sb-err').textContent=/duplicate|23505|subscriptions_open_phone/i.test(error.message+error.code)?'Este celular já tem uma assinatura em aberto.':'Não foi possível cadastrar: '+error.message;return}
    if(m){const r=await sb.rpc('club_pay',{p_sub:data.id,p_method:m,p_months:+$('#sb-months').value,p_amount:null});if(r.error)toast('Assinante cadastrado, mas o pagamento não foi registrado: '+r.error.message)}
    closeModal();await refreshAll();toast(m?'Assinante cadastrado e mensalidade registrada':'Assinante cadastrado');
  });
}
function subPayForm(id){
  const x=subById(id);if(!x)return;const p=planById(x.plan_id)||{price:0,name:''},st=clubState(x);
  const t=ymd(new Date()),base=x.paid_until&&String(x.paid_until)>=t?ymd(addDays(parseYmd(String(x.paid_until)),1)):t;
  const until=m=>{const d=parseYmd(base);const y=new Date(d.getFullYear(),d.getMonth()+m,1);y.setDate(Math.min(d.getDate(),new Date(y.getFullYear(),y.getMonth()+1,0).getDate()));return fmtShort(ymd(addDays(y,-1)))+'/'+ymd(addDays(y,-1)).slice(2,4)};
  openModal(`<h3>Receber mensalidade</h3><p style="color:var(--muted);margin-top:-4px">${esc(x.client_name)} · ${esc(p.name)} · ${clubPillHTML(st)}</p><form id="pay-form" class="stack">
    <div class="grid2"><div class="fld"><label for="py-months">Meses</label><select class="inp" id="py-months">${[1,2,3,6,12].map(m=>`<option value="${m}">${m} ${m>1?'meses':'mês'}</option>`).join('')}</select></div>
    <div class="fld"><label for="py-amount">Valor (R$)</label><input class="inp" id="py-amount" type="number" min="0" step="0.01" value="${p.price}"></div></div>
    <div class="fld"><label>Forma de pagamento</label><div style="display:flex;gap:6px;flex-wrap:wrap">${Object.entries(METHODS).map(([k,l],i)=>`<label class="btn btn-line btn-sm" style="gap:6px"><input type="radio" name="py-m" value="${k}" ${i===1?'checked':''}> ${l}</label>`).join('')}</div></div>
    <p style="margin:0" id="py-until">Válido até <b>${until(1)}</b>. O valor entra no Caixa de hoje.</p>
    <div class="err-msg" id="py-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Registrar pagamento</button></div></form>`);
  $('#py-months').onchange=e=>{const m=+e.target.value;$('#py-amount').value=(p.price*m).toFixed(2);$('#py-until').innerHTML=`Válido até <b>${until(m)}</b>. O valor entra no Caixa de hoje.`};
  onSubmit('#pay-form',async()=>{
    const amount=parseFloat($('#py-amount').value);if(!(amount>=0)){$('#py-err').textContent='Informe o valor.';return}
    const{error}=await sb.rpc('club_pay',{p_sub:x.id,p_method:$('input[name=py-m]:checked').value,p_months:+$('#py-months').value,p_amount:amount});
    if(error){$('#py-err').textContent='Não foi possível registrar: '+error.message;return}
    closeModal();await refreshAll();toast(`Mensalidade registrada · ${brl(amount)}`);
  });
}
function subDetail(id){
  const x=subById(id);if(!x)return;const p=planById(x.plan_id)||{name:'—',price:0},st=clubState(x);
  const uses=(ADM.uses||[]).filter(u=>u.subscription_id===x.id).slice(0,10);
  const pays=ADM.sales.filter(sl=>sl.status==='ok'&&(sl.items||[]).some(i=>i.kind==='plano'&&i.ref_id===x.id)).slice(0,8);
  const auto=x.billing==='automatico'&&x.auto_renew;
  openModal(`<h3>${esc(x.client_name)}</h3><p style="color:var(--muted);margin-top:-4px">${esc(maskPhone(x.phone))}${x.email?' · '+esc(x.email):''}</p>
    <div class="stack" style="gap:6px">
      ${[['Plano',`${esc(p.name)} · ${brl(p.price)}/mês`],['Situação',clubPillHTML(st)],['Pago até',x.paid_until?fmtLong(String(x.paid_until)):'—'],['Cobrança',auto?'Cartão · automático (Mercado Pago)':'Na barbearia'],['Assinante desde',fmtShort(String(x.started_on))+'/'+String(x.started_on).slice(2,4)],['Uso no mês',p.uses_per_month?`${subUsed(x)} de ${p.uses_per_month}`:`${subUsed(x)} · ilimitado`]].map(([k,v])=>`<div class="sum-row" style="border-color:var(--line)"><span style="color:var(--muted)">${k}</span><span>${v}</span></div>`).join('')}
    </div>
    ${x.status!=='cancelada'?`<div class="fld" style="margin-top:14px"><label for="sd-plan">Trocar de plano</label><div style="display:flex;gap:6px"><select class="inp" id="sd-plan">${ADM.plans.filter(q=>q.active||q.id===x.plan_id).map(q=>`<option value="${q.id}" ${q.id===x.plan_id?'selected':''}>${esc(q.name)} · ${brl(q.price)}</option>`).join('')}</select><button class="btn btn-line btn-sm" data-act="sub-plan" data-id="${x.id}">Trocar</button></div></div>`:''}
    <h4 style="margin:16px 0 6px">Mensalidades</h4>${pays.length?pays.map(sl=>`<div class="sum-row" style="border-color:var(--line)"><span>${fmtShort(String(sl.day))}/${String(sl.day).slice(2,4)} · ${METHODS[sl.method]||sl.method}</span><b class="num">${brl(sl.total)}</b></div>`).join(''):'<p style="color:var(--muted);margin:0">Nenhuma nos últimos meses.</p>'}
    <h4 style="margin:16px 0 6px">Usos recentes</h4>${uses.length?uses.map(u=>`<div class="sum-row" style="border-color:var(--line)"><span>${fmtShort(String(u.used_on))}</span><span>${esc(u.service_name)}</span></div>`).join(''):'<p style="color:var(--muted);margin:0">Nenhum uso registrado.</p>'}
    <div class="modal-acts" style="flex-wrap:wrap">
      ${x.status!=='cancelada'?`<button class="btn btn-line" data-act="sub-cancel" data-id="${x.id}" style="margin-right:auto">${x.auto_renew&&x.paid_until&&String(x.paid_until)>=ymd(new Date())?'Cancelar renovação':'Encerrar assinatura'}</button>`:`<button class="btn btn-line" data-act="sub-reopen" data-id="${x.id}" style="margin-right:auto">Reativar</button>`}
      <button class="btn btn-line" data-act="modal-close">Fechar</button>${x.status!=='cancelada'?`<button class="btn btn-dark" data-act="sub-pay" data-id="${x.id}">Receber mensalidade</button>`:''}</div>`);
}
async function subCancel(id){
  const x=subById(id);if(!x)return;const valid=x.paid_until&&String(x.paid_until)>=ymd(new Date());
  const now=!(x.auto_renew&&valid);
  confirmBox(now?'Encerrar assinatura?':'Cancelar renovação?',now?`${x.client_name} perde os benefícios agora.`:`Nada mais será cobrado. ${x.client_name} continua com os benefícios até ${fmtShort(String(x.paid_until))}.`,now?'Encerrar':'Cancelar renovação',()=>once('sc-'+id,async()=>{
    try{
      if(x.billing==='automatico'&&x.mp_preapproval_id&&x.auto_renew)await callFn('club-billing',{action:'cancel',subscription_id:x.id,now},(await sb.auth.getSession()).data.session?.access_token);
      else{const{error}=await sb.from('subscriptions').update({auto_renew:false,canceled_at:new Date().toISOString(),updated_at:new Date().toISOString(),...(now?{status:'cancelada'}:{})}).eq('id',x.id);if(error)throw error}
      await refreshAll();toast(now?'Assinatura encerrada':'Renovação cancelada');
    }catch(err){toast('Não foi possível: '+(err.message||err))}
  }));
}

/* ---------- Caixa ---------- */
let cx=freshCx();
function freshCx(day){return{items:[],booking_id:'',barber_id:'',client_name:'',phone:'',discount:'',method:'pix',notes:'',day:day||ymd(new Date())}}
const cxSub=()=>sum(cx.items,i=>i.qty*(i.club?0:i.price));
// Desconto do plano nos produtos (só com benefícios em dia)
function cxClubDisc(){const cs=ADM.club&&subByPhone(cx.phone);if(!cs||!clubOk(clubState(cs)))return 0;const p=planById(cs.plan_id);const pct=+p?.product_discount||0;
  return Math.round(sum(cx.items.filter(i=>i.kind==='product'),i=>i.qty*i.price)*pct)/100}
// Serviço da comanda marcado "pelo plano": confere o limite do mês antes
function cxClubToggle(k){const it=cx.items[k];if(!it)return;if(it.club){it.club=false;return renderAdmin()}
  const cs=subByPhone(cx.phone),p=cs&&planById(cs.plan_id);if(!cs||!p)return;
  const marked=cx.items.filter(i=>i.club).reduce((n,i)=>n+i.qty,0),already=it.booking&&ADM.bookings.some(b=>b.id===cx.booking_id&&b.subscription_id===cs.id)?1:0;
  if(p.uses_per_month&&subUsed(cs)-already+marked+it.qty>p.uses_per_month)return toast(`O plano já usou ${subUsed(cs)} de ${p.uses_per_month} atendimentos neste mês`);
  it.club=true;renderAdmin()}
function caixaHTML(){
  const today=ymd(new Date());
  const open=ADM.bookings.filter(b=>bkDate(b)===today&&b.status==='confirmado'&&b.pay_status!=='pago').sort((a,b)=>a.starts_at<b.starts_at?-1:1);
  const pulled=ADM.bookings.find(b=>b.id===cx.booking_id);
  const sub=cxSub(),disc=Math.min(Math.max(+cx.discount||0,0)+cxClubDisc(),sub),total=sub-disc;
  const prods=ADM.products.filter(p=>p.active);
  const cs=ADM.club?subByPhone(cx.phone):null,cst=cs&&clubState(cs),cplan=cs&&planById(cs.plan_id);
  const day=ADM.sales.filter(s=>String(s.day)===cx.day);
  const ok=day.filter(s=>s.status==='ok');
  const online=ADM.bookings.filter(b=>bkDate(b)===cx.day&&b.pay_status==='pago'&&(b.payment==='pix'||b.payment==='card'));
  return `<div class="cards2" style="align-items:start">
  <div class="card stack">
    <div class="card-h" style="margin:0"><h3>Nova comanda</h3>${cx.items.length?'<button class="btn btn-line btn-sm" data-act="cx-clear">Limpar</button>':''}</div>
    ${cx.order_id?(()=>{const o=ADM.orders.find(x=>x.id===cx.order_id);return o?`<div class="notice" style="margin:0"><span>Pedido da loja <b>${esc(o.code)}</b> · ${esc(o.client_name)}. Ao fechar, o pedido vira entregue.</span><button class="btn btn-line btn-sm" data-act="cx-unorder">Desvincular</button></div>`:''})():''}
    ${pulled?`<div class="notice" style="margin:0"><span>Atendimento da agenda: <b>${esc(pulled.client_name)}</b> · ${esc(pulled.service_name)} às ${bkTime(pulled)}</span><button class="btn btn-line btn-sm" data-act="cx-unpull">Desvincular</button></div>`
      :open.length?`<div class="fld"><label>Puxar atendimento de hoje</label><div style="display:flex;gap:8px;flex-wrap:wrap">${open.map(b=>`<button class="btn btn-line btn-sm" data-act="cx-pull" data-id="${b.id}">${bkTime(b)} · ${esc(b.client_name.split(' ')[0])}</button>`).join('')}</div></div>`:''}
    <div class="grid2"><div class="fld"><label for="cx-name">Cliente</label><input class="inp" id="cx-name" value="${esc(cx.client_name)}" placeholder="Opcional"></div><div class="fld"><label for="cx-phone">Celular</label><input class="inp" id="cx-phone" inputmode="tel" value="${esc(maskPhone(cx.phone))}" placeholder="Opcional"></div></div>
    ${cs&&cplan?`<div class="cx-club"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;align-items:center"><span><b>Assinante do ${esc(cplan.name)}</b> ${clubPillHTML(cst)}</span><span style="font-size:14px">${cplan.uses_per_month?`Uso no mês: <b>${subUsed(cs)} de ${cplan.uses_per_month}</b>`:'Uso ilimitado'}</span></div>
      ${clubOk(cst)?`<span style="font-size:14px">Use <b>Pelo plano</b> nos serviços incluídos.${+cplan.product_discount?` Os produtos já saem com <b>${+cplan.product_discount}% de desconto</b>.`:''}</span>`:`<span style="font-size:14px">Benefícios suspensos até o pagamento da mensalidade.</span>`}
      ${cst!=='ativa'&&cst!=='encerrando'?`<div><button class="btn btn-dark btn-sm" data-act="sub-pay" data-id="${cs.id}">Receber mensalidade · ${brl(cplan.price)}</button></div>`:''}</div>`:''}
    <div class="fld"><label for="cx-barber">Barbeiro (para a comissão)</label><select class="inp" id="cx-barber"><option value="">Nenhum</option>${ADM.barbers.map(b=>`<option value="${b.id}" ${cx.barber_id===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}</select></div>
    <div class="grid2">
      <div class="fld"><label for="cx-svc">Adicionar serviço</label><div style="display:flex;gap:6px"><select class="inp" id="cx-svc">${ADM.services.filter(s=>s.active).map(s=>`<option value="${s.id}">${esc(s.name)} · ${brl(s.price)}</option>`).join('')}</select><button class="btn btn-dark btn-sm" data-act="cx-add-svc">Incluir</button></div></div>
      <div class="fld"><label for="cx-prod">Adicionar produto</label><div style="display:flex;gap:6px"><select class="inp" id="cx-prod">${prods.map(p=>`<option value="${p.id}" ${+p.stock<=0?'disabled':''}>${esc(p.name)} · ${brl(p.price)} (${p.stock})</option>`).join('')}</select><button class="btn btn-dark btn-sm" data-act="cx-add-prod">Incluir</button></div></div>
    </div>
    <div class="tbl-wrap"><table class="tbl" style="min-width:0"><tbody>
      ${cx.items.map((i,k)=>`<tr><td><b>${esc(i.name)}</b><small>${i.kind==='product'?'Produto':'Serviço'} · ${i.club?'pelo plano do clube':brl(i.price)}</small>${i.kind==='service'&&cs&&cplan&&clubOk(cst)&&(cplan.service_ids||[]).includes(i.ref_id)?`<div style="margin-top:4px"><button class="btn btn-${i.club?'dark':'line'} btn-sm" data-act="cx-club" data-k="${k}">${i.club?'Pelo plano ✓':'Pelo plano'}</button></div>`:''}</td>
        <td style="white-space:nowrap"><button class="btn btn-line btn-sm" data-act="cx-qty" data-k="${k}" data-d="-1" aria-label="Menos">−</button> <b class="num" style="display:inline-block;min-width:22px;text-align:center">${i.qty}</b> <button class="btn btn-line btn-sm" data-act="cx-qty" data-k="${k}" data-d="1" aria-label="Mais">+</button></td>
        <td class="r num"><b>${brl(i.qty*i.price)}</b></td></tr>`).join('')||'<tr><td style="color:var(--muted);text-align:center;padding:24px">Adicione serviços ou produtos.</td></tr>'}
    </tbody></table></div>
    <div class="grid2"><div class="fld"><label for="cx-disc">Desconto (R$)</label><input class="inp" id="cx-disc" type="number" min="0" step="0.01" value="${esc(cx.discount)}" placeholder="0,00"></div>
      <div class="fld"><label>Pagamento</label><div style="display:flex;gap:6px;flex-wrap:wrap">${Object.entries(METHODS).map(([k,l])=>`<button class="btn btn-sm ${cx.method===k?'btn-dark':'btn-line'}" data-act="cx-method" data-m="${k}">${l}</button>`).join('')}</div></div></div>
    <div class="sum-row" style="border-color:var(--line)"><span style="color:var(--muted)">Subtotal</span><span class="num">${brl(sub)}</span></div>
    ${cxClubDisc()?`<div class="sum-row" style="border-color:var(--line)"><span style="color:var(--muted)">Desconto do clube nos produtos</span><span class="num">− ${brl(cxClubDisc())}</span></div>`:''}
    ${disc-cxClubDisc()>0?`<div class="sum-row" style="border-color:var(--line)"><span style="color:var(--muted)">Desconto</span><span class="num">− ${brl(disc-cxClubDisc())}</span></div>`:''}
    <button class="btn btn-gold" data-act="cx-close" ${cx.items.length?'':'disabled'}>Fechar comanda · ${brl(total)}</button>
  </div>
  <div class="card stack">
    <div class="card-h" style="margin:0"><h3>Movimento do dia</h3><input class="inp" type="date" id="cx-day" value="${cx.day}" style="width:auto;padding:6px 10px"></div>
    <div class="kpis" style="grid-template-columns:repeat(2,1fr);margin:0">
      <div class="kpi hl"><div class="k">No caixa</div><div class="v" style="font-size:30px">${brl(sum(ok,s=>s.total))}</div><div class="s">${ok.length} venda(s)</div></div>
      <div class="kpi"><div class="k">Online (Mercado Pago)</div><div class="v" style="font-size:30px">${brl(sum(online,b=>b.price))}</div><div class="s">${online.length} agendamento(s)</div></div>
    </div>
    ${Object.entries(METHODS).map(([k,l])=>{const v=sum(ok.filter(s=>s.method===k),s=>s.total);return v?`<div class="sum-row" style="border-color:var(--line)"><span style="color:var(--muted)">${l}</span><span class="num">${brl(v)}</span></div>`:''}).join('')}
    <div class="tl">${day.map(s=>`<div class="tl-row" style="${s.status==='cancelada'?'opacity:.5':''}"><span class="t" style="font-size:16px">${new Date(s.created_at).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}</span>
      <span class="w"><b>${esc(s.client_name||'Venda avulsa')}</b><span>${esc(s.items.map(i=>`${i.qty}× ${i.name}`).join(', '))} · ${METHODS[s.method]||s.method}</span></span>
      <span style="text-align:right"><b class="num">${brl(s.total)}</b><br>${s.status==='ok'?`<button class="btn btn-line btn-sm" style="margin-top:4px" data-act="sale-cancel" data-id="${s.id}">Estornar</button>`:'<span class="pill neutral">Cancelada</span>'}</span></div>`).join('')||'<p style="color:var(--muted)">Nenhuma venda neste dia.</p>'}</div>
  </div></div>`;
}
function bindCaixa(){
  $('#cx-name').oninput=e=>cx.client_name=e.target.value;
  $('#cx-phone').oninput=e=>{e.target.value=maskPhone(e.target.value);cx.phone=digits(e.target.value)};
  $('#cx-barber').onchange=e=>cx.barber_id=e.target.value;
  $('#cx-disc').onchange=e=>{cx.discount=e.target.value;renderAdmin()};
  $('#cx-day').onchange=e=>{cx.day=e.target.value||ymd(new Date());renderAdmin()};
}
function cxAdd(kind,id){
  const x=kind==='product'?ADM.products.find(p=>p.id===id):ADM.services.find(s=>s.id===id);if(!x)return;
  const it=cx.items.find(i=>i.kind===kind&&i.ref_id===id&&!i.booking);
  if(kind==='product'&&(it?it.qty:0)+1>+x.stock)return toast(`Só há ${x.stock} unidade(s) de ${x.name} no estoque`);
  if(it)it.qty++;else cx.items.push({kind,ref_id:id,name:x.name,qty:1,price:Number(x.price)});
  renderAdmin();
}
async function cxClose(){
  if(!cx.items.length)return;
  const sub=cxSub(),disc=Math.min(Math.max(+cx.discount||0,0)+cxClubDisc(),sub);
  const cs=ADM.club&&subByPhone(cx.phone),clubItems=cs?cx.items.filter(i=>i.club):[];
  const p={items:cx.items.map(i=>({kind:i.kind,ref_id:i.ref_id||'',name:i.club?i.name+' (plano do clube)':i.name,qty:i.qty,price:i.club?0:i.price})),discount:disc,method:cx.method,
    booking_id:cx.booking_id||'',barber_id:cx.barber_id||'',client_name:cx.client_name.trim(),phone:digits(cx.phone),notes:cx.notes};
  const{data:saleId,error}=await sb.rpc('register_sale',{p});
  if(error)return toast('Não foi possível fechar: '+error.message);
  // Lança os usos do plano (um por unidade)
  let clubErr='';
  for(const i of clubItems)for(let n=0;n<i.qty;n++){const r=await sb.rpc('club_use',{p_sub:cs.id,p_service:i.ref_id,p_booking:i.booking&&n===0?cx.booking_id||null:null,p_sale:saleId||null});if(r.error)clubErr=r.error.message}
  if(clubErr)toast('Venda registrada, mas o uso do plano não foi lançado: '+clubErr);
  if(cx.order_id)await sb.from('orders').update({status:'entregue',updated_at:new Date().toISOString()}).eq('id',cx.order_id);
  const day=cx.day;cx=freshCx(day);await admLoad();renderAdmin();toast(`Venda registrada · ${brl(sub-disc)}`);
}

/* ---------- Pedidos da loja ---------- */
let ordFilter='abertos';
const ORD_ST={novo:['Novo','warn'],separado:['Separado','gold'],entregue:['Entregue','ok'],cancelado:['Cancelado','neutral']};
function pedidosHTML(){
  const O=ADM.orders,mk=ymd(new Date()).slice(0,7);
  const novo=O.filter(o=>o.status==='novo'),sep=O.filter(o=>o.status==='separado'),mes=O.filter(o=>o.status==='entregue'&&String(o.updated_at||o.created_at).slice(0,7)===mk);
  const list=O.filter(o=>ordFilter==='abertos'?(o.status==='novo'||o.status==='separado'):ordFilter==='todos'||o.status===ordFilter);
  const when=o=>{const d=new Date(o.created_at);return `${pad(d.getDate())}/${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
  return `<div class="kpis">
    <div class="kpi ${novo.length?'hl':''}"><div class="k">Novos</div><div class="v">${novo.length}</div><div class="s">para separar</div></div>
    <div class="kpi"><div class="k">Aguardando retirada</div><div class="v">${sep.length}</div><div class="s">${brl(sum(sep,o=>o.total))}</div></div>
    <div class="kpi"><div class="k">Vendido pelo site no mês</div><div class="v">${brl(sum(mes,o=>o.total))}</div><div class="s">${mes.length} pedido(s) entregue(s)</div></div>
  </div>
  <div class="seg" role="group" aria-label="Filtrar pedidos" style="margin-bottom:14px">${[['abertos','Em aberto'],['entregue','Entregues'],['cancelado','Cancelados'],['todos','Todos']].map(([k,l])=>`<button class="${ordFilter===k?'on':''}" data-act="ord-filter" data-id="${k}">${l}</button>`).join('')}</div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Pedido</th><th>Cliente</th><th>Itens</th><th class="r">Total</th><th>Retirada</th><th>Situação</th><th class="r">Ações</th></tr></thead><tbody>
  ${list.map(o=>{const [l,c]=ORD_ST[o.status]||[o.status,'neutral'];const open=o.status==='novo'||o.status==='separado';return `<tr>
    <td><b>${esc(o.code)}</b><small>${when(o)}</small></td>
    <td><b>${esc(o.client_name)}</b><small>${o.phone?`<a href="https://wa.me/55${digits(o.phone)}" target="_blank" rel="noopener">${esc(maskPhone(o.phone))}</a>`:''}</small></td>
    <td>${o.items.map(i=>`${i.qty}x ${esc(i.name)}`).join('<br>')}${o.notes?`<small>“${esc(o.notes)}”</small>`:''}</td>
    <td class="r num"><b>${brl(o.total)}</b></td>
    <td>${o.pickup==='horario'?'No próximo horário':'Na barbearia'}</td>
    <td><span class="pill ${c}">${l}</span></td>
    <td><div class="acts">${o.status==='novo'?`<button class="btn btn-line btn-sm" data-act="ord-sep" data-id="${o.id}">Separado</button>`:''}${open?`<button class="btn btn-dark btn-sm" data-act="ord-cx" data-id="${o.id}">Cobrar no caixa</button><button class="btn btn-line btn-sm" data-act="ord-cancel" data-id="${o.id}">Cancelar</button>`:''}</div></td></tr>`}).join('')||`<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:40px">${ordFilter==='abertos'?'Nenhum pedido aguardando. Os pedidos feitos na loja do site aparecem aqui na hora.':'Nenhum pedido.'}</td></tr>`}
  </tbody></table></div>
  <p style="color:var(--muted);font-size:13px;margin-top:10px">Enquanto o pedido está em aberto, as unidades ficam reservadas e não aparecem na loja do site. “Cobrar no caixa” leva os itens para a comanda; ao fechar a venda, o pedido vira entregue e o estoque é baixado.</p>`;
}
async function ordStatus(id,status,msg){
  const{error}=await sb.from('orders').update({status,updated_at:new Date().toISOString()}).eq('id',id);
  if(error)return toast(error.message);await admLoad();renderAdmin();if(msg)toast(msg);
}

/* ---------- Gráficos: financeiro, atendimento, clientes e loja ---------- */
// Cores validadas (daltonismo e contraste): série 1 dourado da casa, série 2 azul. Rampa sequencial dourada para o mapa de calor.
const GC={s1:'#a8781c',s2:'#2a78d6',ok:'#1E7F47',bad:'#B23A26',neutral:'#8D887E',ramp:['#f6eedb','#ecdcb2','#e0c682','#cfa955','#b8893a','#966a22','#6e4c14']};
let GR={days:30,data:null,loading:false,key:''};
const grFmt=v=>brl(v).replace(/,00$/,'');
const grShort=v=>v>=1000?'R$ '+(v/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil':'R$ '+Math.round(v);
async function grLoad(){
  const days=GR.days,today=new Date(),from=ymd(addDays(today,-(days-1))),prev=ymd(addDays(today,-(2*days-1))),to=ymd(today);
  GR.loading=true;
  const [b,sl,ex,od,old]=await Promise.all([
    sb.from('bookings').select('*').gte('starts_at',prev+'T00:00:00').lte('starts_at',to+'T23:59:59').order('starts_at').limit(20000),
    sb.from('sales').select('*').gte('day',prev).lte('day',to).limit(20000),
    sb.from('expenses').select('*').gte('day',prev).lte('day',to).limit(5000),
    ADM.loja?sb.from('orders').select('*').gte('created_at',prev+'T00:00:00').limit(5000):Promise.resolve({data:[]}),
    sb.from('bookings').select('phone,starts_at,status').lt('starts_at',from+'T00:00:00').neq('status','cancelado').limit(50000)]);
  GR.data={from,prev,to,b:b.data||[],sl:(sl.error?[]:sl.data)||[],ex:(ex.error?[]:ex.data)||[],od:od.data||[],oldPhones:new Set((old.data||[]).map(x=>x.phone).filter(Boolean))};
  GR.loading=false;GR.key=days+'|'+to;
}
// Agrupa por dia, semana ou mês conforme o período
function grBuckets(from,to,days){
  const g=days<=31?'dia':days<=120?'semana':'mes',out=[];
  let d=parseYmd(from);const end=parseYmd(to);
  if(g==='dia')for(;d<=end;d=addDays(d,1))out.push({k:ymd(d),a:ymd(d),b:ymd(d),label:`${pad(d.getDate())}/${pad(d.getMonth()+1)}`});
  if(g==='semana'){d=addDays(d,-((d.getDay()+6)%7));for(;d<=end;d=addDays(d,7)){const e=addDays(d,6);out.push({k:ymd(d),a:ymd(d),b:ymd(e),label:`${pad(d.getDate())}/${pad(d.getMonth()+1)}`})}}
  if(g==='mes'){d=new Date(d.getFullYear(),d.getMonth(),1);for(;d<=end;d=new Date(d.getFullYear(),d.getMonth()+1,1)){const e=new Date(d.getFullYear(),d.getMonth()+1,0);out.push({k:ymd(d),a:ymd(d),b:ymd(e),label:MS[d.getMonth()]+(d.getMonth()===0?'/'+String(d.getFullYear()).slice(2):'')})}}
  return{g,list:out};
}
function grCalc(from,to){
  const D=GR.data,inR=x=>x>=from&&x<=to;
  const sales=D.sl.filter(s=>s.status==='ok'&&inR(String(s.day)));
  const viaSale=new Set(sales.map(s=>s.booking_id).filter(Boolean));
  const bks=D.b.filter(b=>inR(bkDate(b)));
  const paidBk=bks.filter(b=>b.pay_status==='pago'&&b.status!=='cancelado'&&!viaSale.has(b.id));
  const rev=[];paidBk.forEach(b=>rev.push({day:bkDate(b),v:+b.price,kind:'svc',method:b.payment==='pix'?'Pix online':b.payment==='card'?'Cartão online':(METHODS[b.paid_method]||'Balcão'),name:b.service_name}));
  sales.forEach(s=>{(s.items||[]).forEach(i=>rev.push({day:String(s.day),v:+i.qty*+i.price*(s.subtotal>0?s.total/s.subtotal:1),kind:i.kind==='product'?'prod':i.kind==='plano'?'clube':'svc',method:METHODS[s.method]||s.method,name:i.name,qty:+i.qty}))});
  const exps=D.ex.filter(e=>inR(String(e.day)));
  const now=nowStamp();
  const past=bks.filter(b=>String(b.starts_at).slice(0,16)<=now);
  const done=past.filter(b=>b.status==='concluido'||(b.status==='confirmado'&&!b.no_show));
  const noshow=past.filter(b=>b.no_show),canc=bks.filter(b=>b.status==='cancelado'&&!b.no_show);
  const revenue=sum(rev,r=>r.v),expense=sum(exps,e=>+e.amount);
  const phones=new Set(done.map(b=>b.phone).filter(Boolean));
  return{rev,exps,bks,past,done,noshow,canc,revenue,expense,profit:revenue-expense,count:done.length,ticket:done.length?sum(rev.filter(r=>r.kind==='svc'),r=>r.v)/done.length:0,clients:phones.size,lossRate:bks.length?(noshow.length+canc.length)/bks.length:0};
}
// ---------- marcas ----------
function grTipAttr(label,value,extra){return `tabindex="0" data-tip-l="${esc(label)}" data-tip-v="${esc(value)}"${extra?` data-tip-x="${esc(extra)}"`:''}`}
function grNiceMax(v){if(v<=0)return 1;const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;return (n<=1?1:n<=2?2:n<=2.5?2.5:n<=5?5:10)*p}
// Barras verticais (1 ou 2 séries lado a lado, ou empilhadas). Um só eixo Y.
function grBars(rows,series,opt={}){
  const W=Math.max(280,opt.w||640),H=opt.h||220,L=54,R=8,T=10,B=26,iw=W-L-R,ih=H-T-B;
  const tot=r=>opt.stack?series.reduce((a,s)=>a+(r[s.key]||0),0):Math.max(...series.map(s=>r[s.key]||0));
  const max=grNiceMax(Math.max(0,...rows.map(tot))),y=v=>T+ih-(v/max)*ih;
  const n=rows.length,slot=iw/Math.max(1,n),groupW=Math.min(slot*.72,opt.stack||series.length===1?44:64),bw=opt.stack?groupW:(groupW-2*(series.length-1))/series.length;
  const fmtA=opt.fmt||grShort;
  const man=max/Math.pow(10,Math.floor(Math.log10(max))),st=(man===5||man===2.5||man===10)?5:4;
  let g='';for(let i=0;i<=st;i++){const v=max*i/st,yy=y(v);g+=`<line x1="${L}" x2="${W-R}" y1="${yy}" y2="${yy}" stroke="var(--line)" stroke-width="1"/><text x="${L-8}" y="${yy+4}" text-anchor="end" class="gr-ax">${fmtA(v)}</text>`}
  const every=Math.ceil(n/Math.floor(iw/46));
  let m='';rows.forEach((r,i)=>{
    const cx=L+slot*i+slot/2,x0=cx-groupW/2;let acc=0;
    series.forEach((s,j)=>{const v=r[s.key]||0;if(v<=0)return;
      const x=opt.stack?x0:x0+j*(bw+2),top=opt.stack?y(acc+v):y(v),bot=opt.stack?y(acc):y(0),h=Math.max(1,bot-top-(opt.stack&&acc>0?2:0));
      const rad=Math.min(4,bw/2,h),isTop=!opt.stack||j===series.length-1||series.slice(j+1).every(t=>!(r[t.key]>0));
      const d=isTop?`M${x},${top+h}V${top+rad}Q${x},${top} ${x+rad},${top}H${x+bw-rad}Q${x+bw},${top} ${x+bw},${top+rad}V${top+h}Z`:`M${x},${top}h${bw}v${h}h${-bw}Z`;
      m+=`<path class="gr-mark" d="${d}" fill="${s.color}" ${grTipAttr(r.label+(series.length>1?' · '+s.name:''),(opt.valFmt||grFmt)(v),opt.stack?`Total: ${(opt.valFmt||grFmt)(tot(r))}`:'')}/>`;acc+=v});
    if(i%every===0)m+=`<text x="${cx}" y="${H-8}" text-anchor="middle" class="gr-ax">${esc(r.label)}</text>`});
  return `<svg class="gr-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(opt.aria||'Gráfico de barras')}">${g}<line x1="${L}" x2="${W-R}" y1="${y(0)}" y2="${y(0)}" stroke="var(--muted)" stroke-width="1"/>${m}</svg>`;
}
// Barras horizontais em HTML (ranking): rótulo, barra e valor sempre visíveis
function grHBars(items,opt={}){
  if(!items.length)return '<p class="gr-empty">Sem dados no período.</p>';
  const max=Math.max(...items.map(i=>i.v),1);
  return `<div class="gr-hb">${items.map(i=>`<div class="gr-hrow" ${grTipAttr(i.label,(opt.fmt||grFmt)(i.v),i.extra||'')}><span class="l">${esc(i.label)}</span><span class="t"><i style="width:${Math.max(1.5,i.v/max*100)}%;background:${i.color||opt.color||GC.s1}"></i></span><b>${(opt.fmt||grFmt)(i.v)}</b></div>`).join('')}</div>`;
}
function grTable(head,rows){return `<details class="gr-data"><summary>Ver dados em tabela</summary><div class="tbl-wrap"><table class="tbl"><thead><tr>${head.map((h,i)=>`<th class="${i?'r':''}">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>`<td class="${i?'r num':''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`}
function grLegend(series){return `<div class="gr-leg">${series.map(s=>`<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`}
function grDelta(cur,prev,good){
  if(!prev&&!cur)return '<span class="gr-d">—</span>';if(!prev)return '<span class="gr-d">novo no período</span>';
  const p=(cur-prev)/Math.abs(prev)*100,up=p>=0,ok=good==='down'?!up:up;
  return `<span class="gr-d ${Math.abs(p)<.5?'':ok?'up':'down'}">${Math.abs(p)<.5?'= estável':`${up?'▲':'▼'} ${Math.abs(p).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`}<small> vs. anterior</small></span>`;
}
function graficosHTML(){
  const presets=[[7,'7 dias'],[30,'30 dias'],[90,'90 dias'],[365,'12 meses']];
  const head=`<div class="gr-filters"><div class="seg" role="group" aria-label="Período">${presets.map(([d,l])=>`<button class="${GR.days===d?'on':''}" data-act="gr-days" data-id="${d}">${l}</button>`).join('')}</div><span class="gr-range">${GR.data?`${fmtShort(GR.data.from)} a ${fmtShort(GR.data.to)}`:''}</span></div>`;
  if(!GR.data)return head+'<p class="loading">Carregando gráficos</p>';
  const D=GR.data,C=grCalc(D.from,D.to),P=grCalc(D.prev,ymd(addDays(parseYmd(D.from),-1)));
  const W=Math.min(1100,($('#adm-main')?.clientWidth||900)-60),half=W>760?Math.floor((W-20)/2)-44:W-44,full=W-44;
  const {g,list}=grBuckets(D.from,D.to,GR.days),gname={dia:'por dia',semana:'por semana',mes:'por mês'}[g];
  const inB=(day,bk)=>day>=bk.a&&day<=bk.b;
  // 1. Faturamento × despesas no tempo
  const rows=list.map(bk=>({label:bk.label,rev:sum(C.rev.filter(r=>inB(r.day,bk)),r=>r.v),exp:sum(C.exps.filter(e=>inB(String(e.day),bk)),e=>+e.amount)}));
  const s2=[{key:'rev',name:'Receita',color:GC.s1},{key:'exp',name:'Despesas',color:GC.s2}];
  // 2. Atendimentos no tempo (empilhado: concluídos + faltas/cancelados)
  const arows=list.map(bk=>({label:bk.label,ok:C.done.filter(b=>inB(bkDate(b),bk)).length,lost:C.noshow.concat(C.canc).filter(b=>inB(bkDate(b),bk)).length}));
  const sA=[{key:'ok',name:'Atendidos',color:GC.s1},{key:'lost',name:'Faltas e cancelamentos',color:GC.s2}];
  // 3. Mapa de calor: dia da semana × hora
  let open=[1,2,3,4,5,6,0].filter(d=>ADM.settings?.hours?.[String(d)]);if(!open.length)open=[1,2,3,4,5,6,0];
  const hours=[];for(let h=8;h<=21;h++)hours.push(h);
  const hm={};C.done.concat(C.bks.filter(b=>b.status==='confirmado'&&String(b.starts_at).slice(0,16)>nowStamp())).forEach(b=>{const d=parseYmd(bkDate(b)).getDay(),h=+bkTime(b).slice(0,2);hm[d+'-'+h]=(hm[d+'-'+h]||0)+1});
  const hmax=Math.max(1,...Object.values(hm)),WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const cell=v=>v?GC.ramp[Math.min(GC.ramp.length-1,Math.floor(v/hmax*(GC.ramp.length-1)+.5))]:'var(--paper-2)';
  let peak=null;Object.entries(hm).forEach(([k,v])=>{if(!peak||v>peak.v)peak={k,v}});
  const heat=`<div class="gr-heat" style="grid-template-columns:36px repeat(${hours.length},minmax(0,1fr))"><span></span>${hours.map(h=>`<span class="hx">${h}h</span>`).join('')}${open.map(d=>`<span class="hy">${WD[d]}</span>${hours.map(h=>{const v=hm[d+'-'+h]||0;return `<span class="hc" style="background:${cell(v)}" ${grTipAttr(`${WD[d]} · ${h}h`,`${v} atendimento(s)`)}></span>`}).join('')}`).join('')}</div>
    <div class="gr-ramp"><span>Menos</span>${GC.ramp.map(c=>`<i style="background:${c}"></i>`).join('')}<span>Mais</span></div>`;
  // 4. Rankings
  const by=(arr,keyF,valF)=>{const m={};arr.forEach(x=>{const k=keyF(x);if(k)m[k]=(m[k]||0)+valF(x)});return Object.entries(m).map(([label,v])=>({label,v})).sort((a,b)=>b.v-a.v)};
  const svc=by(C.rev.filter(r=>r.kind==='svc'),r=>r.name,r=>r.v).slice(0,8);
  const pay=by(C.rev,r=>r.method,r=>r.v);
  const prod=by(C.rev.filter(r=>r.kind==='prod'),r=>r.name,r=>r.v).slice(0,8);
  const excat=by(C.exps,e=>e.category||'Outros',e=>+e.amount).slice(0,8);
  const barb=ADM.barbers.length>1?by(C.done,b=>admBarber(b.barber_id)?.name||'Sem barbeiro',()=>1):[];
  // 5. Clientes novos × recorrentes por período
  const seen=new Set(D.oldPhones);const crow=list.map(bk=>({label:bk.label,nov:0,rec:0}));
  [...C.done].sort((a,b)=>a.starts_at<b.starts_at?-1:1).forEach(b=>{if(!b.phone)return;const i=list.findIndex(bk=>inB(bkDate(b),bk));if(i<0)return;if(seen.has(b.phone))crow[i].rec++;else{crow[i].nov++;seen.add(b.phone)}});
  const sC=[{key:'rec',name:'Recorrentes',color:GC.s1},{key:'nov',name:'Novos',color:GC.s2}];
  const newTot=sum(crow,r=>r.nov),recTot=sum(crow,r=>r.rec);
  // 6. Situação dos agendamentos
  const futureN=C.bks.filter(b=>b.status==='confirmado'&&String(b.starts_at).slice(0,16)>nowStamp()).length;
  const stat=[{label:'Atendidos',v:C.done.length,color:GC.ok},{label:'Cancelados',v:C.canc.length,color:GC.neutral},{label:'Faltas',v:C.noshow.length,color:GC.bad},...(futureN?[{label:'Ainda vão acontecer',v:futureN,color:'#C9C5BB'}]:[])];
  const od=D.od.filter(o=>String(o.created_at).slice(0,10)>=D.from&&o.status!=='cancelado');
  const kpi=(k,v,d,s)=>`<div class="kpi"><div class="k">${k}</div><div class="v">${v}</div>${d}${s?`<div class="s">${s}</div>`:''}</div>`;
  const card=(t,sub,body,cls='')=>`<section class="card gr-card ${cls}"><div class="gr-h"><h3>${t}</h3>${sub?`<span>${sub}</span>`:''}</div>${body}</section>`;
  return head+`<div class="kpis gr-kpis">
    ${kpi('Receita',grFmt(C.revenue),grDelta(C.revenue,P.revenue))}
    ${kpi('Despesas',grFmt(C.expense),grDelta(C.expense,P.expense,'down'))}
    ${kpi('Lucro',`<span style="color:${C.profit<0?'var(--bad)':'inherit'}">${grFmt(C.profit)}</span>`,grDelta(C.profit,P.profit),C.revenue?`margem de ${Math.round(C.profit/C.revenue*100)}%`:'')}
    ${kpi('Atendimentos',C.count,grDelta(C.count,P.count),`${C.clients} cliente(s) diferentes`)}
    ${kpi('Ticket médio',grFmt(C.ticket),grDelta(C.ticket,P.ticket),'por atendimento')}
    ${kpi('Faltas e cancelamentos',`${Math.round(C.lossRate*100)}%`,grDelta(C.lossRate,P.lossRate,'down'),`${C.noshow.length} falta(s) · ${C.canc.length} cancelado(s)`)}
  </div>
  <div class="gr-grid">
    ${card('Receita e despesas',gname,grLegend(s2)+grBars(rows,s2,{w:full,h:240,aria:'Receita e despesas '+gname})+grTable(['Período','Receita','Despesas','Resultado'],rows.map(r=>[r.label,grFmt(r.rev),grFmt(r.exp),grFmt(r.rev-r.exp)])),'wide')}
    ${card('Atendimentos',gname,grLegend(sA)+grBars(arows,sA,{w:half,h:220,stack:true,fmt:v=>Math.round(v),valFmt:v=>v+' atend.',aria:'Atendimentos '+gname})+grTable(['Período','Atendidos','Faltas e cancelamentos'],arows.map(r=>[r.label,r.ok,r.lost])))}
    ${card('Horários mais movimentados',peak?`pico: ${WD[+peak.k.split('-')[0]]} às ${peak.k.split('-')[1]}h`:'',heat+grTable(['Dia','Hora','Atendimentos'],Object.entries(hm).sort((a,b)=>b[1]-a[1]).slice(0,15).map(([k,v])=>[WD[+k.split('-')[0]],k.split('-')[1]+'h',v])))}
    ${card('Serviços que mais faturam','',grHBars(svc)+grTable(['Serviço','Receita'],svc.map(i=>[i.label,grFmt(i.v)])))}
    ${card('Formas de pagamento','',grHBars(pay.map(p=>({...p,extra:C.revenue?Math.round(p.v/C.revenue*100)+'% da receita':''})))+grTable(['Forma','Receita'],pay.map(i=>[i.label,grFmt(i.v)])))}
    ${card('Clientes novos e recorrentes',`${newTot} novo(s) · ${recTot} retorno(s)`,grLegend(sC)+grBars(crow,sC,{w:half,h:220,stack:true,fmt:v=>Math.round(v),valFmt:v=>v+' cliente(s)',aria:'Clientes novos e recorrentes'})+grTable(['Período','Recorrentes','Novos'],crow.map(r=>[r.label,r.rec,r.nov])))}
    ${card('Situação dos agendamentos',`${C.bks.length} no período`,grHBars(stat,{fmt:v=>v+''})+grTable(['Situação','Quantidade'],stat.map(i=>[i.label,i.v])))}
    ${card('Produtos mais vendidos',od.length?`${od.length} pedido(s) pelo site`:'',grHBars(prod)+grTable(['Produto','Receita'],prod.map(i=>[i.label,grFmt(i.v)])))}
    ${card('Despesas por categoria','',grHBars(excat,{color:GC.s2})+grTable(['Categoria','Valor'],excat.map(i=>[i.label,grFmt(i.v)])))}
    ${barb.length?card('Atendimentos por barbeiro','',grHBars(barb,{fmt:v=>v+''})):''}
  </div>
  <div class="gr-tip" id="gr-tip" role="status" hidden><b></b><span></span><small></small></div>`;
}
async function grRender(force){
  const M=$('#gr-root');if(!M)return;
  const key=GR.days+'|'+ymd(new Date());
  if(force||!GR.data||GR.key!==key){M.style.opacity=GR.data?.5:1;if(!GR.data)M.innerHTML=graficosHTML();try{await grLoad()}catch(e){M.innerHTML=`<div class="card">Não foi possível carregar os dados: ${esc(e.message)}</div>`;return}}
  if(!$('#gr-root'))return;M.style.opacity=1;M.innerHTML=graficosHTML();grBind();
}
function grBind(){
  const root=$('#gr-root'),tip=$('#gr-tip');if(!root||!tip)return;
  const show=(el,x,y)=>{tip.querySelector('b').textContent=el.dataset.tipV;tip.querySelector('span').textContent=el.dataset.tipL;tip.querySelector('small').textContent=el.dataset.tipX||'';tip.hidden=false;
    const r=root.getBoundingClientRect(),tw=tip.offsetWidth,th=tip.offsetHeight;let left=x-r.left+14,top=y-r.top-th-10;if(left+tw>r.width)left=x-r.left-tw-14;if(top<0)top=y-r.top+16;tip.style.left=left+'px';tip.style.top=top+'px';$$('.gr-on',root).forEach(e=>e.classList.remove('gr-on'));el.classList.add('gr-on')};
  const hide=()=>{tip.hidden=true;$$('.gr-on',root).forEach(e=>e.classList.remove('gr-on'))};
  root.onpointermove=e=>{const el=e.target.closest('[data-tip-v]');if(el)show(el,e.clientX,e.clientY);else hide()};
  root.onpointerleave=hide;
  root.onfocusin=e=>{const el=e.target.closest('[data-tip-v]');if(!el)return;const b=el.getBoundingClientRect();show(el,b.left+b.width/2,b.top)};
  root.onfocusout=hide;
}
let grResizeT=null;addEventListener('resize',()=>{clearTimeout(grResizeT);grResizeT=setTimeout(()=>{if(admTab==='graficos'&&GR.data&&$('#gr-root'))grRender()},250)});

/* ---------- Segurança da conta do administrador ---------- */
let SEC={factors:[],enroll:null};
async function secRender(){
  const R=$('#sec-root');if(!R)return;
  const{data:{session}}=await sb.auth.getSession();const u=session?.user||{};
  const{data:f}=await sb.auth.mfa.listFactors();SEC.factors=(f?.all||[]);const on=(f?.totp||[]).length>0;
  const im=idleMin(),last=lastLogin||u.last_sign_in_at;
  const fmt=t=>{if(!t)return '—';const d=new Date(t);return `${pad(d.getDate())}/${pad(d.getMonth()+1)}/${d.getFullYear()} às ${pad(d.getHours())}:${pad(d.getMinutes())}`};
  R.innerHTML=`<div class="sec-grid">
    <div class="card stack">
      <div class="card-h" style="margin:0"><h3>Alterar senha</h3></div>
      <form id="pw-form" class="stack" novalidate>
        <div class="fld"><label for="pw-cur">Senha atual</label><div class="pass-wrap"><input class="inp" type="password" id="pw-cur" autocomplete="current-password"><button type="button" class="pass-toggle" data-act="pass-toggle" aria-controls="pw-cur" aria-pressed="false">Mostrar</button></div></div>
        ${pwFieldHTML('pw-new','Nova senha')}
        <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pw-others" checked> Sair dos outros aparelhos depois de trocar</label>
        <div class="err-msg" id="pw-err" style="color:var(--bad)"></div>
        <div><button class="btn btn-dark" type="submit">Salvar nova senha</button></div>
      </form>
    </div>
    <div class="stack" style="gap:18px">
      <div class="card stack">
        <div class="card-h" style="margin:0"><h3>Verificação em duas etapas</h3><span class="pill ${on?'ok':'warn'}">${on?'Ativada':'Desativada'}</span></div>
        <p style="color:var(--muted);margin:0">${on?'Para entrar, além da senha, é pedido o código de 6 números do aplicativo autenticador do seu celular. Mesmo que alguém descubra a senha, não entra.':'Recomendado. Além da senha, o painel pede um código que muda a cada 30 segundos no aplicativo do seu celular (Google Authenticator, Microsoft Authenticator ou similar).'}</p>
        <div id="mfa-box">${on?`<button class="btn btn-line btn-sm" data-act="mfa-off">Desativar</button>`:`<button class="btn btn-dark btn-sm" data-act="mfa-on">Ativar verificação em duas etapas</button>`}</div>
      </div>
      <div class="card stack">
        <div class="card-h" style="margin:0"><h3>Sessão</h3></div>
        <div><div class="sec-row"><span>Conta</span><b>${esc(u.email||'')}</b></div><div class="sec-row"><span>Acesso anterior</span><b>${fmt(last)}</b></div></div>
        <div class="fld"><label for="idle-sel">Sair sozinho depois de um tempo sem uso (neste aparelho)</label><select class="inp" id="idle-sel">${[[0,'Nunca (computador só da barbearia)'],[15,'15 minutos'],[30,'30 minutos'],[60,'1 hora'],[240,'4 horas']].map(([v,l])=>`<option value="${v}" ${im===v?'selected':''}>${l}</option>`).join('')}</select></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-line btn-sm" data-act="sec-others">Sair dos outros aparelhos</button><button class="btn btn-line btn-sm" data-act="adm-logout">Sair deste aparelho</button></div>
      </div>
    </div></div>`;
  bindPw('pw-new',u.email);
  $('#idle-sel').onchange=e=>{try{localStorage.setItem(IDLEK,e.target.value)}catch(_){}idleLast=Date.now();toast(+e.target.value?`Este aparelho sai sozinho após ${e.target.value} min sem uso`:'Saída automática desligada')};
  onSubmit('#pw-form',async()=>{
    const cur=$('#pw-cur').value,a=$('#pw-new').value,b=$('#pw-new-2').value,er=$('#pw-err');er.textContent='';
    if(!cur){er.textContent='Digite a senha atual.';return}
    const m=pwError(a,b,u.email);if(m){er.textContent=m;return}
    if(a===cur){er.textContent='A senha nova precisa ser diferente da atual.';return}
    // Confere a senha atual antes de trocar
    const{error:e1}=await sb.auth.signInWithPassword({email:u.email,password:cur});
    if(e1){lockFail();er.textContent='Senha atual incorreta.';return}
    if(await needMfa()){er.textContent='Por segurança, saia e entre de novo com o código do aplicativo antes de trocar a senha.';return}
    const{error}=await sb.auth.updateUser({password:a});
    if(error){er.textContent=/different/i.test(error.message)?'A senha nova precisa ser diferente da atual.':/reauth|recent/i.test(error.message)?'Por segurança, saia e entre de novo antes de trocar a senha.':'Não foi possível salvar: '+error.message;return}
    if($('#pw-others').checked)await sb.auth.signOut({scope:'others'});
    toast('Senha alterada'+($('#pw-others').checked?'. Os outros aparelhos foram desconectados.':''));secRender();
  });
}
async function mfaStart(){
  for(const x of SEC.factors.filter(x=>x.status!=='verified'))await sb.auth.mfa.unenroll({factorId:x.id});
  const{data,error}=await sb.auth.mfa.enroll({factorType:'totp',friendlyName:'Celular '+new Date().toLocaleDateString('pt-BR')});
  if(error)return toast('Não foi possível iniciar: '+error.message);
  SEC.enroll=data;
  openModal(`<h3>Ativar verificação em duas etapas</h3>
    <ol style="color:var(--muted);padding-left:18px;margin:0 0 16px;display:grid;gap:6px"><li>Instale no celular um aplicativo autenticador (Google Authenticator, Microsoft Authenticator ou similar).</li><li>No aplicativo, toque em <b>+</b> e escaneie o código abaixo.</li><li>Digite o código de 6 números que aparecer.</li></ol>
    <div class="mfa-qr"><div class="qrbox" id="mfa-qr"></div><div class="stack" style="gap:8px"><small style="color:var(--muted)">Não consegue escanear? Digite esta chave no aplicativo:</small><code>${esc(data.totp.secret)}</code>${DEMO?'<p class="demo-tip">Demonstração: o código é <b>123456</b>.</p>':''}</div></div>
    <form id="mfa-en" class="stack" style="margin-top:16px" novalidate><div class="fld"><label for="mfa-en-code">Código do aplicativo</label><input class="inp mfa-code" id="mfa-en-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000"></div>
    <div class="err-msg" id="mfa-en-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="mfa-cancel">Cancelar</button><button class="btn btn-dark" type="submit">Ativar</button></div></form>`);
  try{new QRCode($('#mfa-qr'),{text:data.totp.uri,width:180,height:180,correctLevel:QRCode.CorrectLevel.M})}catch(e){if(data.totp.qr_code)$('#mfa-qr').innerHTML=`<img alt="QR Code" src="${esc(data.totp.qr_code)}">`}
  const c=$('#mfa-en-code');c.oninput=()=>{c.value=digits(c.value).slice(0,6)};setTimeout(()=>c.focus(),50);
  onSubmit('#mfa-en',async()=>{
    const code=digits(c.value);if(code.length!==6){$('#mfa-en-err').textContent='Digite os 6 números.';return}
    const{error}=await sb.auth.mfa.challengeAndVerify({factorId:SEC.enroll.id,code});
    if(error){$('#mfa-en-err').textContent='Código incorreto. Confira se o horário do celular está automático e tente o próximo código.';return}
    SEC.enroll=null;closeModal();toast('Verificação em duas etapas ativada');secRender();
  });
}
async function mfaCancel(){if(SEC.enroll){await sb.auth.mfa.unenroll({factorId:SEC.enroll.id});SEC.enroll=null}closeModal()}
function mfaOff(){
  openModal(`<h3>Desativar verificação em duas etapas?</h3><p style="color:var(--muted)">O painel volta a pedir só a senha. Para confirmar, digite o código atual do aplicativo.</p>
    <form id="mfa-off" class="stack" novalidate><div class="fld"><label for="mfa-off-code">Código do aplicativo</label><input class="inp mfa-code" id="mfa-off-code" inputmode="numeric" maxlength="6" placeholder="000000"></div>
    ${DEMO?'<p class="demo-tip">Demonstração: o código é <b>123456</b>.</p>':''}<div class="err-msg" id="mfa-off-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Manter ativada</button><button class="btn btn-dark" type="submit">Desativar</button></div></form>`);
  onSubmit('#mfa-off',async()=>{
    const code=digits($('#mfa-off-code').value),fac=SEC.factors.find(x=>x.status==='verified');if(!fac)return closeModal();
    const{error:e1}=await sb.auth.mfa.challengeAndVerify({factorId:fac.id,code});
    if(e1){$('#mfa-off-err').textContent='Código incorreto.';return}
    const{error}=await sb.auth.mfa.unenroll({factorId:fac.id});
    if(error){$('#mfa-off-err').textContent='Não foi possível desativar: '+error.message;return}
    await sb.auth.refreshSession?.();closeModal();toast('Verificação em duas etapas desativada');secRender();
  });
}

/* ---------- Atendimento: recepção do dia ---------- */
function atState(b){
  if(b.status==='concluido')return 'concluido';
  if(b.no_show||(b.status==='cancelado'&&b.no_show))return 'faltou';
  if(b.status==='cancelado')return 'cancelado';
  if(b.started_at)return 'atendendo';
  if(b.arrived_at)return 'chegou';
  const late=(Date.now()-new Date(String(b.starts_at).slice(0,16)))/60000;
  return late>10?'atrasado':'agendado';
}
const AT_PILL={agendado:['Agendado','neutral'],atrasado:['Atrasado','warn'],chegou:['Chegou','gold'],atendendo:['Em atendimento','gold'],concluido:['Concluído','ok'],faltou:['Faltou','bad'],cancelado:['Cancelado','neutral']};
const cliOf=ph=>ADM.clients.find(c=>c.phone===ph);
const accOf=ph=>ph&&(ADM.accounts||[]).find(a=>a.phone===ph);
const minsSince=ts=>Math.max(0,Math.round((Date.now()-new Date(ts))/60000));
function atActs(b,big){
  const st=atState(b),A=ADM.atend,paid=b.pay_status==='pago',sm=big?'':' btn-sm';
  const wa=b.phone?`<a class="btn btn-line${sm}" href="https://wa.me/55${esc(b.phone)}?text=${encodeURIComponent(`Olá, ${b.client_name.split(' ')[0]}! Aqui é da Barbearia Jogador Caro.`)}" target="_blank" rel="noopener">WhatsApp</a>`:'';
  const finish=paid?`<button class="btn btn-gold${sm}" data-act="bk-done" data-id="${b.id}">Concluir</button>`:`<button class="btn btn-gold${sm}" data-act="bk-tocx" data-id="${b.id}">Concluir e cobrar</button>`;
  if(st==='agendado'||st==='atrasado')return (A?`<button class="btn btn-dark${sm}" data-act="at-arrive" data-id="${b.id}">Chegou</button><button class="btn btn-line${sm}" data-act="at-start" data-id="${b.id}">Iniciar</button>`:finish)+wa+(A&&st==='atrasado'?`<button class="btn btn-line${sm}" data-act="at-noshow" data-id="${b.id}">Faltou</button>`:'');
  if(st==='chegou')return `<button class="btn btn-dark${sm}" data-act="at-start" data-id="${b.id}">Iniciar atendimento</button>${wa}`;
  if(st==='atendendo')return finish+wa;
  if(st==='faltou')return `<button class="btn btn-line${sm}" data-act="at-undo" data-id="${b.id}">Desfazer</button>${wa}`;
  if(st==='concluido')return (ADM.recursos?`<button class="btn btn-line${sm}" data-act="bk-return" data-id="${b.id}">Agendar retorno</button>`:'')+(!paid?`<button class="btn btn-line${sm}" data-act="bk-tocx" data-id="${b.id}">Cobrar</button>`:'');
  return '';
}
function atendHTML(){
  const today=ymd(new Date());
  const day=ADM.bookings.filter(b=>bkDate(b)===today&&(b.status!=='cancelado'||b.no_show)).sort((a,b)=>a.starts_at<b.starts_at?-1:1);
  const st=b=>atState(b);
  const inSvc=day.filter(b=>st(b)==='atendendo');
  const next=day.find(b=>['chegou','agendado','atrasado'].includes(st(b)));
  const cur=inSvc[0]||next;
  const done=day.filter(b=>st(b)==='concluido'),waitArr=day.filter(b=>['agendado','atrasado'].includes(st(b))),here=day.filter(b=>st(b)==='chegou');
  const qn=ADM.queue.filter(x=>x.status==='aguardando'||x.status==='chamado').length;
  const cash=sum(ADM.sales.filter(x=>String(x.day)===today&&x.status==='ok'),x=>x.total)+sum(ADM.bookings.filter(b=>bkDate(b)===today&&b.pay_status==='pago'&&b.payment!=='local'),b=>b.price);
  let nowCard='';
  if(cur){const c=cliOf(cur.phone),s=st(cur);
    nowCard=`<div class="at-now">
      <div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start;flex-wrap:wrap"><div><div class="lbl">${s==='atendendo'?'Na cadeira agora':s==='chegou'?'Aguardando na recepção':'Próximo cliente'}</div><h2 style="margin-top:6px">${esc(cur.client_name)}</h2></div>
        ${s==='atendendo'?`<div style="text-align:right"><div class="lbl">Tempo</div><div class="timer-big">${minsSince(cur.started_at)} min</div><small style="color:#A9A397">previsto ${cur.duration} min</small></div>`:`<div style="text-align:right"><div class="lbl">Horário</div><div class="timer-big">${bkTime(cur)}</div></div>`}</div>
      <div class="meta"><span>${esc(cur.service_name)} · ${cur.duration} min</span><span>${esc(admBarber(cur.barber_id)?.name||'')}</span><span>${brl(cur.price)} · ${cur.pay_status==='pago'?'pago':'a receber'}</span>${c?`<span>${c.visits||0} visita(s)${c.last_visit&&c.last_visit.slice(0,10)!==today?` · última em ${fmtShort(c.last_visit.slice(0,10))}`:''}</span>`:'<span>Primeira visita</span>'}</div>
      ${(()=>{const ac=accOf(cur.phone);return ac&&ac.prefs?`<div class="pref"><b>Como o cliente gosta (escrito por ele no site)</b>${esc(ac.prefs)}</div>`:''})()}${c&&c.notes?`<div class="pref"><b>Anotações da barbearia</b>${esc(c.notes)}</div>`:''}${cur.notes?`<div class="pref"><b>Observação do agendamento</b>${esc(cur.notes)}</div>`:''}
      <div class="acts">${atActs(cur,true)}<button class="btn btn-line" data-act="cli-edit" data-id="${esc(cur.phone)}">Ficha do cliente</button></div>
    </div>`}
  else nowCard=`<div class="at-now"><div class="lbl">Agenda de hoje</div><h2>${day.length?'Todos os clientes de hoje já foram atendidos.':'Nenhum cliente agendado para hoje.'}</h2><div class="acts"><button class="btn btn-gold" data-act="walkin-new" data-k="encaixe">Fazer um encaixe</button>${qn?`<span style="color:#CFCBC2;align-self:center">${qn} pessoa(s) na fila ao lado</span>`:''}</div></div>`;
  const rows=day.map(b=>{const s=st(b),[l,c]=AT_PILL[s];const cl=cliOf(b.phone);
    const extra=s==='atrasado'?` · ${minsSince(String(b.starts_at).slice(0,16))} min de atraso`:s==='chegou'?` · esperando há ${minsSince(b.arrived_at)} min`:s==='atendendo'?` · ${minsSince(b.started_at)} min na cadeira`:'';
    return `<div class="at-row s-${s}"><span class="h">${bkTime(b)}</span>
      <div class="who"><b data-act="cli-edit" data-id="${esc(b.phone)}" title="Abrir ficha">${esc(b.client_name)}</b> <span class="pill ${c}">${l}</span>${ADM.club&&subByPhone(b.phone)&&clubOk(clubState(subByPhone(b.phone)))?' <span class="pill gold">Clube</span>':''}${b.kind==='encaixe'?' <span class="pill neutral">Encaixe</span>':''}${b.kind==='retorno'?' <span class="pill neutral">Retorno</span>':''}
        <small>${esc(b.service_name)} · ${esc(admBarber(b.barber_id)?.name||'')} · ${brl(b.price)} ${b.pay_status==='pago'?'pago':'a receber'}${extra}${(cl&&cl.notes)||accOf(b.phone)?.prefs?' · 📝 tem preferências':''}${accOf(b.phone)?' · conta no site':''}</small></div>
      <div class="acts">${atActs(b)}</div></div>`}).join('');
  const ords=(ADM.orders||[]).filter(o=>o.status==='novo'||o.status==='separado');
  return `<div class="kpis">
    <div class="kpi"><div class="k">Clientes hoje</div><div class="v">${day.filter(b=>st(b)!=='faltou').length}</div><div class="s">${done.length} atendido(s)</div></div>
    <div class="kpi ${here.length?'hl':''}"><div class="k">Na recepção</div><div class="v">${here.length}</div><div class="s">chegaram e aguardam</div></div>
    <div class="kpi"><div class="k">Ainda vão chegar</div><div class="v">${waitArr.length}</div><div class="s">${waitArr.filter(b=>st(b)==='atrasado').length} atrasado(s)</div></div>
    <div class="kpi"><div class="k">Recebido hoje</div><div class="v">${brl(cash)}</div><div class="s">caixa + online</div></div>
  </div>
  ${ADM.atend?'':'<div class="notice"><span>Para marcar <b>Chegou</b>, <b>Em atendimento</b> e <b>Faltou</b>, rode o arquivo <b>supabase/atendimento.sql</b> no Supabase (passo no LEIA-ME). Sem ele, a tela funciona só com concluir e cobrar.</span></div>'}
  <div class="at-grid"><div>
    ${nowCard}
    <div class="at-sec"><span>Clientes de hoje</span><span>${day.length} na agenda</span></div>
    <div class="at-list">${rows||'<div class="card" style="color:var(--muted)">Nenhum agendamento hoje. Use “Encaixe” para atender quem chegar sem horário.</div>'}</div>
  </div>
  <div class="at-side">
    <div class="card at-find"><h3>Buscar cliente</h3><input class="inp" id="at-q" placeholder="Nome ou celular" autocomplete="off"><div class="res" id="at-res"></div></div>
    ${queueColHTML()}
    ${ADM.loja?`<div class="card"><h3>Retiradas da loja</h3>${ords.length?ords.map(o=>`<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--line)"><div><b>${esc(o.client_name)}</b><small style="display:block;color:var(--muted)">${esc(o.code)} · ${o.items.map(i=>i.qty+'x '+esc(i.name)).join(', ')}</small></div><button class="btn btn-dark btn-sm" data-act="ord-cx" data-id="${o.id}">Cobrar</button></div>`).join(''):'<small style="color:var(--muted)">Nenhum pedido aguardando retirada.</small>'}</div>`:''}
  </div></div>`;
}
function bindAtend(){
  const q=$('#at-q');if(!q)return;
  q.oninput=()=>{const t=q.value.trim().toLowerCase(),d=digits(t);const r=$('#at-res');
    if(t.length<2){r.innerHTML='';return}
    const hit=ADM.clients.filter(c=>(c.name||'').toLowerCase().includes(t)||(d.length>=3&&c.phone.includes(d))).slice(0,6);
    r.innerHTML=hit.map(c=>`<button type="button" data-act="cli-edit" data-id="${esc(c.phone)}"><b>${esc(c.name||'Sem nome')}</b><small>${esc(maskPhone(c.phone))} · ${c.visits||0} visita(s)${c.next_visit?` · próximo ${fmtShort(c.next_visit.slice(0,10))} ${c.next_visit.slice(11,16)}`:''}</small></button>`).join('')||`<small style="color:var(--muted)">Nenhum cliente encontrado. <button type="button" class="btn btn-line btn-sm" data-act="cli-new" style="margin-top:6px">Cadastrar</button></small>`};
}
async function atPatch(id,patch,msg){await admUpdate(id,patch,msg)}

/* ---------- Clientes ---------- */
let cliQ='',cliFilter='todos';
function clientesHTML(){
  const now=new Date(),mth=pad(now.getMonth()+1),cut=ymd(addDays(now,-45));
  const isBday=c=>c.birthday&&String(c.birthday).slice(5,7)===mth;
  const isGone=c=>c.last_visit&&dOf(c.last_visit)<cut&&!c.next_visit;
  const q=cliQ.trim().toLowerCase(),qd=digits(cliQ);
  let list=ADM.clients.filter(c=>!q||String(c.name||'').toLowerCase().includes(q)||(qd.length>=3&&String(c.phone).includes(qd)));
  if(cliFilter==='aniver')list=list.filter(isBday);
  if(cliFilter==='sumidos')list=list.filter(isGone);
  const first=n=>String(n||'').split(' ')[0];
  const waMsg=c=>isGone(c)?`Olá, ${first(c.name)}! Sentimos sua falta na Barbearia Jogador Caro. Quando desejar, agende seu próximo horário pelo nosso site.`:isBday(c)?`Feliz aniversário, ${first(c.name)}! A equipe da Barbearia Jogador Caro deseja um excelente dia.`:`Olá, ${first(c.name)}! Aqui é da Barbearia Jogador Caro.`;
  return `<div class="kpis">
    <div class="kpi"><div class="k">Clientes</div><div class="v">${ADM.clients.length}</div><div class="s">com agendamento ou ficha</div></div>
    <div class="kpi"><div class="k">Aniversariantes do mês</div><div class="v">${ADM.clients.filter(isBday).length}</div><div class="s">mande um parabéns</div></div>
    <div class="kpi"><div class="k">Sumidos há 45+ dias</div><div class="v" style="color:${ADM.clients.filter(isGone).length?'var(--warn)':'inherit'}">${ADM.clients.filter(isGone).length}</div><div class="s">sem horário marcado</div></div>
    <div class="kpi hl"><div class="k">Melhor cliente</div><div class="v" style="font-size:26px">${esc(first(ADM.clients[0]?.name)||'—')}</div><div class="s">${ADM.clients[0]?brl(ADM.clients[0].spent)+' no total':''}</div></div>
  </div>
  <div class="toolbar">
    <div class="fld" style="flex:1;min-width:200px"><label for="cli-q">Buscar</label><input class="inp" id="cli-q" value="${esc(cliQ)}" placeholder="Nome ou celular"></div>
    <div class="fld"><label for="cli-f">Mostrar</label><select class="inp" id="cli-f">${[['todos','Todos'],['aniver','Aniversariantes do mês'],['sumidos','Sumidos há 45+ dias']].map(([v,l])=>`<option value="${v}" ${cliFilter===v?'selected':''}>${l}</option>`).join('')}</select></div>
  </div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Cliente</th><th>Celular</th><th class="r">Visitas</th><th>Última visita</th><th>Próximo horário</th><th class="r">Total gasto</th><th class="r">Ações</th></tr></thead><tbody>
  ${list.slice(0,300).map(c=>`<tr><td><b>${esc(c.name||'—')}</b>${isBday(c)?' <span class="pill gold">Aniversário</span>':''}${isGone(c)?' <span class="pill warn">Sumido</span>':''}<small>${esc(c.notes?c.notes.slice(0,70):c.email||'')}</small></td>
    <td class="num">${esc(maskPhone(c.phone))}</td><td class="r num">${c.visits}${c.cancels?`<small>${c.cancels} cancel.</small>`:''}</td>
    <td>${c.last_visit?fmtShort(dOf(c.last_visit)):'—'}</td><td>${c.next_visit?fmtTs(c.next_visit):'—'}</td><td class="r num"><b>${brl(c.spent)}</b></td>
    <td><div class="acts"><button class="btn btn-line btn-sm" data-act="cli-edit" data-id="${esc(c.phone)}">Ficha</button><a class="btn btn-line btn-sm" href="https://wa.me/55${esc(c.phone)}?text=${encodeURIComponent(waMsg(c))}" target="_blank" rel="noopener">WhatsApp</a></div></td></tr>`).join('')||'<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:40px">Nenhum cliente encontrado.</td></tr>'}
  </tbody></table></div>${list.length>300?`<p style="color:var(--muted);font-size:13px;margin-top:10px">Mostrando 300 de ${list.length}. Use a busca para achar os demais.</p>`:''}`;
}
function bindClientes(){
  const q=$('#cli-q');q.oninput=e=>{cliQ=e.target.value;const pos=e.target.selectionStart;renderAdmin();const n=$('#cli-q');n.focus();try{n.setSelectionRange(pos,pos)}catch(_){}};
  $('#cli-f').onchange=e=>{cliFilter=e.target.value;renderAdmin()};
}
async function cliForm(phone){
  const c=ADM.clients.find(x=>x.phone===phone)||{phone:'',name:'',email:'',birthday:null,notes:''};
  let hist=[];
  if(c.phone){const{data}=await sb.from('bookings').select('*').eq('phone',c.phone).order('starts_at',{ascending:false}).limit(20);hist=data||[]}
  openModal(`<h3>${c.phone?'Ficha do cliente':'Novo cliente'}</h3><form id="cli-form" class="stack">
    <div class="fld"><label for="cl-name">Nome</label><input class="inp" id="cl-name" required value="${esc(c.name||'')}"></div>
    <div class="grid2"><div class="fld"><label for="cl-phone">Celular</label><input class="inp" id="cl-phone" inputmode="tel" value="${esc(maskPhone(c.phone))}" ${c.phone?'readonly':''}></div>
      <div class="fld"><label for="cl-bday">Aniversário</label><input class="inp" id="cl-bday" type="date" value="${esc(c.birthday||'')}"></div></div>
    <div class="fld"><label for="cl-email">E-mail</label><input class="inp" id="cl-email" type="email" value="${esc(c.email||'')}"></div>
    ${(()=>{const ac=accOf(c.phone);return ac?`<div class="notice" style="margin:0;display:block"><b>Conta no site</b> · ${esc(ac.email)}${ac.prefs?`<br><span style="color:var(--muted)">Como gosta, nas palavras dele:</span> “${esc(ac.prefs)}”`:''}</div>`:''})()}
    <div class="fld"><label for="cl-notes">Preferências e histórico do visual</label><textarea class="inp" id="cl-notes" rows="4" placeholder="Ex.: degradê na 1, risca à esquerda, topo 4 cm na tesoura. Usa pomada matte.">${esc(c.notes||'')}</textarea></div>
    <div class="err-msg" id="cl-err" style="color:var(--bad)"></div>
    <div class="modal-acts" style="margin-top:0"><button type="button" class="btn btn-line" data-act="modal-close">Fechar</button><button class="btn btn-dark" type="submit">Salvar ficha</button></div>
  </form>
  ${hist.length?`<h4 style="font-family:var(--f-label);letter-spacing:.18em;text-transform:uppercase;font-size:13px;margin:24px 0 6px">Últimos atendimentos</h4><div class="tl">${hist.map(b=>`<div class="tl-row" style="grid-template-columns:70px 1fr auto"><span class="num" style="font-weight:700">${fmtShort(bkDate(b))}</span><span class="w"><b>${esc(b.service_name)}</b><span>${esc(admBarber(b.barber_id)?.name||'')} · ${brl(b.price)}${b.notes?' · '+esc(b.notes):''}</span></span>${statusPill(b)}</div>`).join('')}</div>`:''}`);
  $('#cl-phone').oninput=e=>e.target.value=maskPhone(e.target.value);
  onSubmit('#cli-form',async e=>{
    const ph=digits($('#cl-phone').value),name=$('#cl-name').value.trim(),em=$('#cl-email').value.trim();
    if(name.length<2){$('#cl-err').textContent='Informe o nome.';return}
    if(ph.length<10||ph.length>11){$('#cl-err').textContent='Celular com DDD, por exemplo (11) 98765-4321.';return}
    if(em&&!isEmail(em)){$('#cl-err').textContent='E-mail inválido.';return}
    const{error}=await sb.from('clients').upsert({phone:ph,name,email:em.toLowerCase(),birthday:$('#cl-bday').value||null,notes:$('#cl-notes').value.trim()});
    if(error){$('#cl-err').textContent='Não foi possível salvar: '+error.message;return}
    closeModal();await admLoad();renderAdmin();toast('Ficha salva');
  });
}

/* ---------- Estoque ---------- */
function estoqueHTML(){
  const mk=ymd(new Date()).slice(0,7);
  const sold={};ADM.sales.filter(s=>s.status==='ok'&&String(s.day).startsWith(mk)).forEach(s=>s.items.filter(i=>i.kind==='product').forEach(i=>sold[i.ref_id]=(sold[i.ref_id]||0)+Number(i.qty)));
  const act=ADM.products.filter(p=>p.active),low=act.filter(p=>+p.stock<=+p.min_stock);
  return `<div class="kpis">
    <div class="kpi"><div class="k">Produtos ativos</div><div class="v">${act.length}</div></div>
    <div class="kpi"><div class="k">Abaixo do mínimo</div><div class="v" style="color:${low.length?'var(--warn)':'inherit'}">${low.length}</div><div class="s">${low.length?esc(low.slice(0,3).map(p=>p.name).join(', ')):'estoque em dia'}</div></div>
    <div class="kpi"><div class="k">Valor em estoque</div><div class="v">${brl(sum(act,p=>Math.max(0,p.stock)*p.cost))}</div><div class="s">pelo custo</div></div>
    <div class="kpi hl"><div class="k">Vendidos no mês</div><div class="v">${Object.values(sold).reduce((a,b)=>a+b,0)}</div><div class="s">unidades</div></div>
  </div>
  <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Produto</th><th class="r">Preço</th><th class="r">Custo</th><th class="r">Margem</th><th class="r">Estoque</th><th class="r">Vendidos no mês</th><th>Ativo</th>${ADM.loja?'<th>Loja do site</th>':''}<th class="r">Ações</th></tr></thead><tbody>
  ${ADM.products.map(p=>{const m=+p.price>0?Math.round((p.price-p.cost)/p.price*100):0;const lo=+p.stock<=+p.min_stock;return `<tr><td><b>${esc(p.name)}</b><small>${esc(p.category||'')}</small></td>
    <td class="r num"><b>${brl(p.price)}</b></td><td class="r num">${brl(p.cost)}</td><td class="r num">${m}%</td>
    <td class="r num">${lo?`<span class="pill warn">${p.stock}</span>`:p.stock}<small>mín. ${p.min_stock}</small></td><td class="r num">${sold[p.id]||0}</td>
    <td><button class="switch ${p.active?'on':''}" data-act="prod-toggle" data-id="${p.id}" aria-label="${p.active?'Desativar produto':'Ativar produto'}" aria-pressed="${p.active}"></button></td>${ADM.loja?`<td><button class="switch ${p.online!==false?'on':''}" data-act="prod-online" data-id="${p.id}" aria-label="${p.online!==false?'Tirar da loja do site':'Vender na loja do site'}" aria-pressed="${p.online!==false}"></button></td>`:''}
    <td><div class="acts"><button class="btn btn-dark btn-sm" data-act="prod-in" data-id="${p.id}">Entrada</button><button class="btn btn-line btn-sm" data-act="prod-edit" data-id="${p.id}">Editar</button><button class="btn btn-line btn-sm" data-act="prod-del" data-id="${p.id}">Excluir</button></div></td></tr>`}).join('')||'<tr><td colspan="9" style="text-align:center;color:var(--muted);padding:40px">Cadastre seu primeiro produto.</td></tr>'}
  </tbody></table></div>
  <p style="color:var(--muted);font-size:13px;margin-top:10px">Produtos ativos, com estoque${ADM.loja?' e com “Loja do site” ligada':''} aparecem na loja do site com o preço de venda. O custo nunca aparece para o cliente.</p>`;
}
function prodForm(p){
  p=p||{name:'',category:'',price:'',cost:0,stock:0,min_stock:2};
  const cats=[...new Set(ADM.products.map(x=>x.category).filter(Boolean))];
  openModal(`<h3>${p.id?'Editar produto':'Novo produto'}</h3><form id="prod-form" class="stack">
    <div class="fld"><label for="pd-name">Nome</label><input class="inp" id="pd-name" required value="${esc(p.name)}"></div>
    <div class="fld"><label for="pd-cat">Categoria</label><input class="inp" id="pd-cat" list="pd-cats" value="${esc(p.category)}" placeholder="Ex.: Finalizadores, Barba, Bar"><datalist id="pd-cats">${cats.map(c=>`<option value="${esc(c)}">`).join('')}</datalist></div>
    <div class="grid2"><div class="fld"><label for="pd-price">Preço de venda (R$)</label><input class="inp" id="pd-price" type="number" min="0" step="0.01" required value="${p.price}"></div><div class="fld"><label for="pd-cost">Custo (R$)</label><input class="inp" id="pd-cost" type="number" min="0" step="0.01" value="${p.cost}"></div></div>
    <div class="grid2">${p.id?'':`<div class="fld"><label for="pd-stock">Estoque inicial</label><input class="inp" id="pd-stock" type="number" min="0" step="1" value="${p.stock}"></div>`}<div class="fld"><label for="pd-min">Avisar quando chegar a</label><input class="inp" id="pd-min" type="number" min="0" step="1" value="${p.min_stock}"></div></div>
    ${ADM.loja?`<div class="fld"><label for="pd-desc">Descrição na loja</label><textarea class="inp" id="pd-desc" rows="2" maxlength="220" placeholder="Ex.: Fixação forte o dia todo, sem resíduo">${esc(p.description||'')}</textarea></div>
    <div class="grid2"><div class="fld"><label for="pd-pack">Desenho da embalagem</label><select class="inp" id="pd-pack">${[['pote','Pote'],['lata','Lata (pomada)'],['bisnaga','Bisnaga'],['frasco','Frasco'],['spray','Spray'],['oleo','Conta-gotas']].map(([k,l])=>`<option value="${k}" ${(p.pack||'pote')===k?'selected':''}>${l}</option>`).join('')}</select><small style="color:var(--muted)">Usado quando não há foto.</small></div>
      <div class="fld"><label for="pd-img">Foto (opcional)</label><input class="inp" id="pd-img" type="file" accept="image/*">${p.image_url?`<label style="display:flex;gap:6px;align-items:center;font-size:13px;margin-top:4px"><input type="checkbox" id="pd-img-rm"> Remover foto atual</label>`:''}</div></div>
    <div style="display:flex;gap:18px;flex-wrap:wrap"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pd-online" ${p.online!==false?'checked':''}> Vender na loja do site</label><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="pd-feat" ${p.featured?'checked':''}> Destacar como “Mais vendido”</label></div>`:''}
    <div class="err-msg" id="pd-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Salvar</button></div></form>`);
  onSubmit('#prod-form',async e=>{
    const name=$('#pd-name').value.trim(),price=parseFloat($('#pd-price').value),cost=parseFloat($('#pd-cost').value)||0;
    if(!name||!(price>=0)){$('#pd-err').textContent='Preencha nome e preço.';return}
    const data={name,category:$('#pd-cat').value.trim(),price,cost,min_stock:Math.max(0,parseInt($('#pd-min').value)||0)};
    if(!p.id)data.stock=Math.max(0,parseInt($('#pd-stock').value)||0);
    if(ADM.loja){
      Object.assign(data,{description:$('#pd-desc').value.trim(),pack:$('#pd-pack').value,online:$('#pd-online').checked,featured:$('#pd-feat').checked});
      const f=$('#pd-img').files[0];
      if(f){try{data.image_url=await uploadPhoto(f)}catch(err){$('#pd-err').textContent=err.message;return}}
      else if($('#pd-img-rm')?.checked)data.image_url='';
    }
    const{error}=p.id?await sb.from('products').update(data).eq('id',p.id):await sb.from('products').insert(data);
    if(error){$('#pd-err').textContent='Não foi possível salvar: '+error.message;return}
    closeModal();await refreshAll();toast('Produto salvo');
  });
}
function prodIn(p){
  openModal(`<h3>Entrada de estoque</h3><p style="color:var(--muted);margin-top:-8px">${esc(p.name)} · hoje: ${p.stock} unidade(s)</p><form id="in-form" class="stack" style="margin-top:14px">
    <div class="grid2"><div class="fld"><label for="in-qty">Quantidade que chegou</label><input class="inp" id="in-qty" type="number" min="1" step="1" value="6" required></div><div class="fld"><label for="in-cost">Custo por unidade (R$)</label><input class="inp" id="in-cost" type="number" min="0" step="0.01" value="${p.cost}"></div></div>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="in-exp" checked> Lançar a compra nas despesas</label>
    <div class="err-msg" id="in-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Dar entrada</button></div></form>`);
  onSubmit('#in-form',async e=>{
    const q=parseInt($('#in-qty').value),c=parseFloat($('#in-cost').value)||0;if(!(q>0)){$('#in-err').textContent='Informe a quantidade.';return}
    const{data:cur,error:ge}=await sb.from('products').select('stock').eq('id',p.id).single();
    if(ge){$('#in-err').textContent='Não foi possível ler o estoque: '+ge.message;return}
    const{error}=await sb.from('products').update({stock:Number(cur.stock)+q,cost:c}).eq('id',p.id);
    if(error){$('#in-err').textContent='Não foi possível salvar: '+error.message;return}
    if($('#in-exp').checked&&q*c>0)await sb.from('expenses').insert({day:ymd(new Date()),description:`Compra: ${q}× ${p.name}`,category:'Produtos/Estoque',amount:Math.round(q*c*100)/100});
    closeModal();await refreshAll();toast(`Entrada de ${q} unidade(s) registrada`);
  });
}

/* ---------- Financeiro ---------- */
let finMonth=ymd(new Date()).slice(0,7),finView='mes',rep={from:ymd(new Date()).slice(0,8)+'01',to:ymd(new Date()),data:null,loading:false};
const isPend=e=>e.status==='pendente';
function xe(row){if(ADM.recursos)return row;const{kind,status,paid_on,recurrence,group_id,installment,installments,...rest}=row;return rest}
function finCalc(bks0,sales0,exps){
  const viaSale=new Set(sales0.filter(s=>s.status==='ok'&&s.booking_id).map(s=>s.booking_id));
  const bks=bks0.filter(b=>b.pay_status==='pago'&&b.status!=='cancelado'&&!viaSale.has(b.id));
  const sales=sales0.filter(s=>s.status==='ok');
  const f=s=>+s.subtotal>0?s.total/s.subtotal:1;
  const items=sales.flatMap(s=>s.items.map(i=>({...i,v:i.qty*i.price*f(s),barber_id:s.barber_id})));
  const svcOnline=sum(bks.filter(b=>b.payment!=='local'),b=>b.price),svcLocal=sum(bks.filter(b=>b.payment==='local'),b=>b.price)+sum(items.filter(i=>i.kind==='service'),i=>i.v);
  const clubRev=sum(items.filter(i=>i.kind==='plano'),i=>i.v);
  const prodRev=sum(items.filter(i=>i.kind==='product'),i=>i.v),cmv=sum(items.filter(i=>i.kind==='product'),i=>i.qty*(i.cost||0));
  // Comissão só do que já foi atendido (pagamento antecipado de horário futuro ainda não gera comissão)
  const nowKey=ymd(new Date())+'T'+fromMin(new Date().getHours()*60+new Date().getMinutes());
  const done=bks.filter(x=>x.status==='concluido'||String(x.starts_at).slice(0,16)<=nowKey);
  const com=ADM.barbers.map(b=>{
    const sv=sum(done.filter(x=>x.barber_id===b.id),x=>x.price)+sum(items.filter(i=>i.kind==='service'&&i.barber_id===b.id),i=>i.v);
    const pr=sum(items.filter(i=>i.kind==='product'&&i.barber_id===b.id),i=>i.v);
    const due=sv*(+b.commission_service||0)/100+pr*(+b.commission_product||0)/100;
    const paid=sum(exps.filter(e=>e.barber_id===b.id),e=>e.amount);
    return{b,sv,pr,due:Math.round(due*100)/100,paid,left:Math.max(0,Math.round((due-paid)*100)/100)};
  });
  const expTotal=sum(exps,e=>e.amount);
  return{svcOnline,svcLocal,prodRev,clubRev,cmv,rev:svcOnline+svcLocal+prodRev+clubRev,exps,expTotal,expPend:sum(exps.filter(isPend),e=>e.amount),
    fixed:sum(exps.filter(e=>e.kind==='fixa'),e=>e.amount),variable:sum(exps.filter(e=>e.kind!=='fixa'),e=>e.amount),com};
}
function finData(mk){return finCalc(ADM.bookings.filter(b=>bkDate(b).startsWith(mk)),ADM.sales.filter(s=>String(s.day).startsWith(mk)),ADM.expenses.filter(e=>String(e.day).startsWith(mk)))}
const instLabel=e=>e.recurrence==='parcelada'&&e.installments?` <span class="pill neutral">Parcela ${e.installment}/${e.installments}</span>`:e.recurrence==='mensal'?' <span class="pill neutral">Mensal</span>':'';
function expStatus(e){const t=ymd(new Date());if(!isPend(e))return '<span class="pill ok">Paga</span>';return String(e.day)<t?'<span class="pill bad">Vencida</span>':String(e.day)===t?'<span class="pill warn">Vence hoje</span>':'<span class="pill warn">A pagar</span>'}
function expRows(list,withMonth){
  return list.map(e=>`<tr><td class="num">${fmtShort(e.day)}${withMonth?`<small>${String(e.day).slice(0,4)}</small>`:''}</td><td><b>${esc(e.description)}</b>${instLabel(e)}</td><td>${e.kind==='fixa'?'Fixa':'Variável'}</td><td>${esc(e.category)}</td><td class="r num"><b>${brl(e.amount)}</b></td><td>${expStatus(e)}</td>
    <td><div class="acts">${isPend(e)?`<button class="btn btn-dark btn-sm" data-act="exp-pay" data-id="${e.id}">Pagar</button>`:''}<button class="btn btn-line btn-sm" data-act="exp-edit" data-id="${e.id}">Editar</button><button class="btn btn-line btn-sm" data-act="exp-del" data-id="${e.id}">Excluir</button></div></td></tr>`).join('');
}
const EXP_HEAD='<thead><tr><th>Vencimento</th><th>Descrição</th><th>Tipo</th><th>Categoria</th><th class="r">Valor</th><th>Situação</th><th class="r">Ações</th></tr></thead>';
function finHTML(){
  const pend=ADM.pendExp,t=ymd(new Date()),late=pend.filter(e=>String(e.day)<t);
  const tabs=`<div class="toolbar"><div class="seg" role="group" aria-label="Seção do financeiro"><button class="${finView==='mes'?'on':''}" data-act="fin-view" data-v="mes">Resumo do mês</button><button class="${finView==='pagar'?'on':''}" data-act="fin-view" data-v="pagar">Contas a pagar${pend.length?` (${pend.length})`:''}</button><button class="${finView==='relatorio'?'on':''}" data-act="fin-view" data-v="relatorio">Relatório por período</button></div>
    ${finView==='mes'?`<select class="inp" id="fin-m" aria-label="Mês" style="width:auto;padding:8px 10px">${[0,1,2].map(i=>ymd(new Date(new Date().getFullYear(),new Date().getMonth()-i,1)).slice(0,7)).map(m=>`<option value="${m}" ${finMonth===m?'selected':''}>${monthName(m)}</option>`).join('')}</select>`:''}</div>
    ${!ADM.recursos?'<div class="notice"><span>Para usar contas a pagar, despesas fixas/variáveis, parcelas e recorrências, rode o arquivo <b>supabase/recursos.sql</b> no SQL Editor do Supabase.</span></div>':''}
    ${late.length&&finView!=='pagar'?`<div class="notice"><span><b>${late.length} conta(s) vencida(s)</b> somando ${brl(sum(late,e=>e.amount))}.</span><button class="btn btn-line btn-sm" data-act="fin-view" data-v="pagar">Ver contas a pagar</button></div>`:''}`;
  if(finView==='pagar')return tabs+payablesHTML();
  if(finView==='relatorio')return tabs+reportHTML();
  const d=finData(finMonth),profit=d.rev-d.cmv-d.expTotal,toPay=sum(d.com,c=>c.left);
  const cats={};d.exps.forEach(e=>cats[e.category]=(cats[e.category]||0)+Number(e.amount));
  const catArr=Object.entries(cats).sort((a,b)=>b[1]-a[1]),catMax=catArr[0]?.[1]||1;
  return tabs+`<div class="kpis">
    <div class="kpi hl"><div class="k">Receita</div><div class="v">${brl(d.rev)}</div><div class="s">serviços, produtos${d.clubRev?' e clube':''}</div></div>
    <div class="kpi"><div class="k">Despesas</div><div class="v">${brl(d.expTotal)}</div><div class="s">fixas ${brl(d.fixed)} · variáveis ${brl(d.variable)}</div></div>
    <div class="kpi"><div class="k">Lucro</div><div class="v" style="color:${profit<0?'var(--bad)':'var(--ok)'}">${brl(profit)}</div><div class="s">receita − custo dos produtos (${brl(d.cmv)}) − despesas</div></div>
    <div class="kpi"><div class="k">A pagar no mês</div><div class="v" style="color:${d.expPend?'var(--warn)':'inherit'}">${brl(d.expPend+toPay)}</div><div class="s">contas ${brl(d.expPend)} · comissões ${brl(toPay)}</div></div>
  </div>
  <div class="cards2" style="margin-bottom:14px">
    <div class="card"><div class="card-h"><h3>De onde veio a receita</h3></div>
      ${[['Serviços pagos online',d.svcOnline,'var(--gold)'],['Serviços no balcão',d.svcLocal,'var(--ink)'],['Produtos',d.prodRev,'var(--muted)'],...(d.clubRev?[['Clube de assinaturas',d.clubRev,'var(--gold-deep)']]:[])].map(([l,v,c])=>`<div class="hbar"><span>${l}</span><b class="num">${brl(v)}</b><div class="track"><i style="width:${d.rev?v/d.rev*100:0}%;background:${c}"></i></div></div>`).join('')}</div>
    <div class="card"><div class="card-h"><h3>Despesas</h3></div>
      ${[['Fixas',d.fixed,'var(--ink)'],['Variáveis',d.variable,'var(--gold)']].map(([l,v,c])=>`<div class="hbar"><span>${l}</span><b class="num">${brl(v)}</b><div class="track"><i style="width:${d.expTotal?v/d.expTotal*100:0}%;background:${c}"></i></div></div>`).join('')}
      <div style="border-top:1px solid var(--line);margin:14px 0 12px"></div>
      ${catArr.map(([n,v])=>`<div class="hbar"><span>${esc(n)}</span><b class="num">${brl(v)}</b><div class="track"><i style="width:${v/catMax*100}%;background:var(--bad)"></i></div></div>`).join('')||'<p style="color:var(--muted)">Nenhuma despesa lançada neste mês.</p>'}</div>
  </div>
  <div class="card-h"><h3>Comissões da equipe</h3></div>
  <div class="tbl-wrap" style="margin-bottom:22px"><table class="tbl"><thead><tr><th>Profissional</th><th class="r">Serviços</th><th class="r">Produtos</th><th class="r">Comissão</th><th class="r">Já pago</th><th class="r">A pagar</th><th class="r">Ações</th></tr></thead><tbody>
  ${d.com.map(c=>`<tr><td><b>${esc(c.b.name)}</b><small>${+c.b.commission_service||0}% serv. · ${+c.b.commission_product||0}% prod.</small></td><td class="r num">${brl(c.sv)}</td><td class="r num">${brl(c.pr)}</td><td class="r num"><b>${brl(c.due)}</b></td><td class="r num">${brl(c.paid)}</td>
    <td class="r num">${c.left?`<b style="color:var(--warn)">${brl(c.left)}</b>`:'<span class="pill ok">Em dia</span>'}</td>
    <td><div class="acts">${c.left?`<button class="btn btn-dark btn-sm" data-act="com-pay" data-id="${c.b.id}">Registrar pagamento</button>`:''}</div></td></tr>`).join('')}
  </tbody></table></div>
  <div class="card-h"><h3>Lançamentos do mês</h3></div>
  <div class="tbl-wrap"><table class="tbl">${EXP_HEAD}<tbody>
  ${expRows(d.exps.slice().sort((a,b)=>a.day<b.day?-1:1))||'<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:32px">Nenhuma despesa neste mês.</td></tr>'}
  </tbody></table></div>`;
}
function payablesHTML(){
  const t=ymd(new Date()),w=ymd(addDays(new Date(),7)),pend=ADM.pendExp;
  const late=pend.filter(e=>String(e.day)<t),soon=pend.filter(e=>String(e.day)>=t&&String(e.day)<=w);
  return `<div class="kpis">
    <div class="kpi hl"><div class="k">Total a pagar</div><div class="v">${brl(sum(pend,e=>e.amount))}</div><div class="s">${pend.length} conta(s) em aberto</div></div>
    <div class="kpi"><div class="k">Vencidas</div><div class="v" style="color:${late.length?'var(--bad)':'inherit'}">${brl(sum(late,e=>e.amount))}</div><div class="s">${late.length} conta(s)</div></div>
    <div class="kpi"><div class="k">Próximos 7 dias</div><div class="v">${brl(sum(soon,e=>e.amount))}</div><div class="s">${soon.length} conta(s)</div></div>
    <div class="kpi"><div class="k">Parcelas e recorrências</div><div class="v">${new Set(pend.filter(e=>e.group_id).map(e=>e.group_id)).size}</div><div class="s">grupos com valores futuros</div></div>
  </div>
  <div class="tbl-wrap"><table class="tbl">${EXP_HEAD}<tbody>
  ${expRows(pend,true)||'<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:32px">Nenhuma conta em aberto.</td></tr>'}
  </tbody></table></div>
  <p style="color:var(--muted);font-size:13px;margin-top:10px">Em <b>Editar</b>, uma conta parcelada ou mensal pode ter o valor reajustado só nela ou em todas as próximas do mesmo grupo.</p>`;
}
function reportHTML(){
  const t=new Date(),q=(a,b)=>`data-act="rep-range" data-a="${a}" data-b="${b}"`;
  const m0=ymd(new Date(t.getFullYear(),t.getMonth(),1)),m1=ymd(new Date(t.getFullYear(),t.getMonth()-1,1)),m1e=ymd(new Date(t.getFullYear(),t.getMonth(),0)),m3=ymd(new Date(t.getFullYear(),t.getMonth()-2,1)),y0=`${t.getFullYear()}-01-01`;
  const form=`<div class="card no-print" style="margin-bottom:14px"><form id="rep-form" class="toolbar" style="margin:0">
    <div class="fld"><label for="rep-from">De</label><input class="inp" type="date" id="rep-from" value="${rep.from}" required></div>
    <div class="fld"><label for="rep-to">Até</label><input class="inp" type="date" id="rep-to" value="${rep.to}" required></div>
    <button class="btn btn-dark" type="submit" style="height:46px">Gerar relatório</button>
    <div style="display:flex;gap:6px;flex-wrap:wrap;align-self:center"><button type="button" class="btn btn-line btn-sm" ${q(m0,ymd(t))}>Este mês</button><button type="button" class="btn btn-line btn-sm" ${q(m1,m1e)}>Mês passado</button><button type="button" class="btn btn-line btn-sm" ${q(m3,ymd(t))}>Últimos 3 meses</button><button type="button" class="btn btn-line btn-sm" ${q(y0,ymd(t))}>Este ano</button></div>
  </form></div>`;
  if(rep.loading)return form+'<p class="loading">Montando relatório</p>';
  if(!rep.data)return form+'<p style="color:var(--muted)">Escolha o período e clique em <b>Gerar relatório</b>.</p>';
  const D=rep.data,d=finCalc(D.b,D.s,D.e),profit=d.rev-d.cmv-d.expTotal;
  const months=[...new Set([...D.b.map(b=>bkDate(b).slice(0,7)),...D.s.map(s=>String(s.day).slice(0,7)),...D.e.map(e=>String(e.day).slice(0,7))])].sort();
  const byM=months.map(mk=>{const x=finCalc(D.b.filter(b=>bkDate(b).startsWith(mk)),D.s.filter(s=>String(s.day).startsWith(mk)),D.e.filter(e=>String(e.day).startsWith(mk)));return{mk,...x,profit:x.rev-x.cmv-x.expTotal}});
  const cats={};D.e.forEach(e=>{const k=e.category;cats[k]=cats[k]||{f:0,v:0};cats[k][e.kind==='fixa'?'f':'v']+=Number(e.amount)});
  const row=(l,v,b)=>`<div class="sum-row" style="border-color:var(--line)"><span style="color:var(--muted)">${l}</span><span class="num" ${b?'style="font-weight:700"':''}>${v}</span></div>`;
  return form+`<div id="print-area">
    <div class="card-h"><div><div class="eyebrow">Barbearia Jogador Caro · Relatório financeiro</div><h2 style="font-size:28px;margin-top:6px">${fmtShort(rep.from)}/${rep.from.slice(0,4)} a ${fmtShort(rep.to)}/${rep.to.slice(0,4)}</h2></div>
      <div class="acts no-print" style="display:flex;gap:8px"><button class="btn btn-line btn-sm" data-act="rep-csv">Exportar CSV</button><button class="btn btn-dark btn-sm" data-act="rep-print">Imprimir / PDF</button></div></div>
    <div class="cards2" style="margin-bottom:14px">
      <div class="card">${row('Serviços pagos online',brl(d.svcOnline))}${row('Serviços no balcão',brl(d.svcLocal))}${row('Produtos',brl(d.prodRev))}${d.clubRev?row('Clube de assinaturas',brl(d.clubRev)):''}${row('Receita total',brl(d.rev),1)}${row('Custo dos produtos vendidos',`− ${brl(d.cmv)}`)}${row('Despesas fixas',`− ${brl(d.fixed)}`)}${row('Despesas variáveis',`− ${brl(d.variable)}`)}${row('Lucro do período',`<span style="color:${profit<0?'var(--bad)':'var(--ok)'}">${brl(profit)}</span>`,1)}${row('Despesas ainda a pagar no período',brl(d.expPend))}</div>
      <div class="card"><div class="card-h"><h3>Despesas por categoria</h3></div><table class="tbl" style="min-width:0"><thead><tr><th>Categoria</th><th class="r">Fixas</th><th class="r">Variáveis</th><th class="r">Total</th></tr></thead><tbody>${Object.entries(cats).sort((a,b)=>(b[1].f+b[1].v)-(a[1].f+a[1].v)).map(([k,v])=>`<tr><td>${esc(k)}</td><td class="r num">${brl(v.f)}</td><td class="r num">${brl(v.v)}</td><td class="r num"><b>${brl(v.f+v.v)}</b></td></tr>`).join('')||'<tr><td colspan="4" style="color:var(--muted)">Sem despesas.</td></tr>'}</tbody></table></div>
    </div>
    <div class="card-h"><h3>Mês a mês</h3></div>
    <div class="tbl-wrap" style="margin-bottom:18px"><table class="tbl rep-tbl"><thead><tr><th>Mês</th><th class="r">Receita</th><th class="r">Custo prod.</th><th class="r">Fixas</th><th class="r">Variáveis</th><th class="r">Lucro</th></tr></thead><tbody>
      ${byM.map(x=>`<tr><td style="text-transform:capitalize">${monthName(x.mk)}</td><td class="r num">${brl(x.rev)}</td><td class="r num">${brl(x.cmv)}</td><td class="r num">${brl(x.fixed)}</td><td class="r num">${brl(x.variable)}</td><td class="r num"><b style="color:${x.profit<0?'var(--bad)':'inherit'}">${brl(x.profit)}</b></td></tr>`).join('')||'<tr><td colspan="6" style="color:var(--muted)">Sem movimento no período.</td></tr>'}
    </tbody></table></div>
    <div class="card-h"><h3>Lançamentos de despesa</h3></div>
    <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Tipo</th><th>Categoria</th><th class="r">Valor</th><th>Situação</th></tr></thead><tbody>
      ${D.e.map(e=>`<tr><td class="num">${fmtShort(e.day)}/${String(e.day).slice(2,4)}</td><td>${esc(e.description)}${e.recurrence==='parcelada'&&e.installments?` (${e.installment}/${e.installments})`:''}</td><td>${e.kind==='fixa'?'Fixa':'Variável'}</td><td>${esc(e.category)}</td><td class="r num">${brl(e.amount)}</td><td>${isPend(e)?'A pagar':'Paga'}</td></tr>`).join('')||'<tr><td colspan="6" style="color:var(--muted)">Nenhum lançamento.</td></tr>'}
    </tbody></table></div>
  </div>`;
}
function bindFin(){
  if($('#fin-m'))$('#fin-m').onchange=e=>{finMonth=e.target.value;renderAdmin()};
  if($('#rep-form'))onSubmit('#rep-form',async()=>{const a=$('#rep-from').value,b=$('#rep-to').value;if(!a||!b||b<a)return toast('A data final precisa ser igual ou depois da inicial');rep.from=a;rep.to=b;await repLoad()});
}
async function repLoad(){
  rep.loading=true;renderAdmin();
  const[b,s,e]=await Promise.all([
    sb.from('bookings').select('*').gte('starts_at',rep.from+'T00:00:00').lte('starts_at',rep.to+'T23:59:59').limit(20000),
    sb.from('sales').select('*').gte('day',rep.from).lte('day',rep.to).limit(20000),
    sb.from('expenses').select('*').gte('day',rep.from).lte('day',rep.to).order('day').limit(20000)]);
  rep.loading=false;
  if(b.error||s.error||e.error){rep.data=null;renderAdmin();return toast('Não foi possível montar o relatório.')}
  rep.data={b:b.data,s:s.data,e:e.data};renderAdmin();
}
function repCSV(){
  if(!rep.data)return;
  const D=rep.data,q=v=>`"${String(v??'').replace(/"/g,'""')}"`,n=v=>Number(v||0).toFixed(2).replace('.',',');
  const viaSale=new Set(D.s.filter(s=>s.status==='ok'&&s.booking_id).map(s=>s.booking_id));
  const lines=[['Data','Tipo','Descrição','Categoria','Forma','Entrada (R$)','Saída (R$)','Situação'].map(q).join(';')];
  D.b.filter(b=>b.pay_status==='pago'&&b.status!=='cancelado'&&!viaSale.has(b.id)).forEach(b=>lines.push([bkDate(b),'Receita · serviço',`${b.service_name} · ${b.client_name}`,'Serviços',b.payment==='pix'?'Pix':b.payment==='card'?'Cartão':'Balcão',n(b.price),'','Recebido'].map(q).join(';')));
  D.s.filter(s=>s.status==='ok').forEach(s=>lines.push([s.day,'Receita · caixa',s.items.map(i=>`${i.qty}x ${i.name}`).join(', '),'Caixa',METHODS[s.method]||s.method,n(s.total),'','Recebido'].map(q).join(';')));
  D.e.forEach(e=>lines.push([e.day,`Despesa · ${e.kind==='fixa'?'fixa':'variável'}`,e.description+(e.installments?` (${e.installment}/${e.installments})`:''),e.category,'','',n(e.amount),isPend(e)?'A pagar':'Paga'].map(q).join(';')));
  const blob=new Blob(['﻿'+lines.join('\r\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`relatorio-${rep.from}-a-${rep.to}.csv`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
const addMonths=(ds,i)=>{const d=parseYmd(ds),day=d.getDate(),x=new Date(d.getFullYear(),d.getMonth()+i,1);x.setDate(Math.min(day,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));return ymd(x)};
const newId=()=>crypto.randomUUID?crypto.randomUUID():'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g,()=>(Math.random()*16|0).toString(16));
function expForm(x){
  const ed=!!x;x=x||{description:'',category:EXP_CATS[0],kind:'variavel',amount:'',day:ymd(new Date()),status:'pago'};
  const R=ADM.recursos;
  openModal(`<h3>${ed?'Editar despesa':'Lançar despesa'}</h3><form id="exp-form" class="stack">
    <div class="fld"><label for="ex-desc">Descrição</label><input class="inp" id="ex-desc" required value="${esc(x.description)}" placeholder="Ex.: Conta de energia"></div>
    <div class="grid2"><div class="fld"><label for="ex-cat">Categoria</label><select class="inp" id="ex-cat">${[...new Set([...EXP_CATS,x.category])].map(c=>`<option ${c===x.category?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
    ${R?`<div class="fld"><label for="ex-kind">Tipo</label><select class="inp" id="ex-kind"><option value="fixa" ${x.kind==='fixa'?'selected':''}>Fixa (aluguel, internet...)</option><option value="variavel" ${x.kind!=='fixa'?'selected':''}>Variável (produtos, materiais...)</option></select></div>`:''}</div>
    ${R&&!ed?`<div class="fld"><label for="ex-rec">Repetição</label><select class="inp" id="ex-rec"><option value="unica">Lançamento único</option><option value="parcelada">Parcelada</option><option value="mensal">Mensal recorrente</option></select></div>
    <div class="fld" id="ex-n-w" hidden><label for="ex-n" id="ex-n-l">Número de parcelas</label><input class="inp" id="ex-n" type="number" min="2" max="60" step="1" value="6"></div>`:''}
    ${ed&&x.group_id?`<p style="color:var(--muted);font-size:14px;margin:0">${x.recurrence==='parcelada'?`Parcela ${x.installment} de ${x.installments}`:'Lançamento mensal recorrente'}.</p>`:''}
    <div class="grid2"><div class="fld"><label for="ex-amt" id="ex-amt-l">Valor (R$)</label><input class="inp" id="ex-amt" type="number" min="0.01" step="0.01" required value="${x.amount}"></div>
    <div class="fld"><label for="ex-day" id="ex-day-l">${R?'Vencimento':'Data'}</label><input class="inp" id="ex-day" type="date" value="${x.day}" required></div></div>
    ${R?`<div class="fld"><label for="ex-st">Situação</label><select class="inp" id="ex-st"><option value="pago" ${!isPend(x)?'selected':''}>Já paga</option><option value="pendente" ${isPend(x)?'selected':''}>A pagar (entra em contas a pagar)</option></select></div>`:''}
    ${ed&&x.group_id?`<label style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="ex-next" style="margin-top:4px"> <span>Aplicar descrição, categoria, tipo e valor também às <b>próximas</b> ${x.recurrence==='parcelada'?'parcelas':'mensalidades'} deste grupo (reajuste)</span></label>`:''}
    <p id="ex-help" style="color:var(--muted);font-size:13px;margin:0"></p>
    <div class="err-msg" id="ex-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">${ed?'Salvar':'Lançar'}</button></div></form>`);
  const help=()=>{const r=$('#ex-rec')?.value||'unica',n=+($('#ex-n')?.value||0),a=+$('#ex-amt').value||0;
    if($('#ex-n-w'))$('#ex-n-w').hidden=r==='unica';
    if($('#ex-n-l'))$('#ex-n-l').textContent=r==='parcelada'?'Número de parcelas':'Por quantos meses';
    $('#ex-amt-l').textContent=r==='parcelada'?'Valor total (R$)':r==='mensal'?'Valor de cada mês (R$)':'Valor (R$)';
    $('#ex-day-l').textContent=r==='unica'?(R?'Vencimento':'Data'):'Primeiro vencimento';
    $('#ex-help').textContent=r==='parcelada'&&n>1&&a?`${n} parcelas de ${brl(a/n)}, uma por mês. As futuras entram em contas a pagar.`:r==='mensal'&&n>1&&a?`${n} lançamentos de ${brl(a)}, um por mês (total ${brl(a*n)}). As futuras entram em contas a pagar.`:''};
  ['ex-rec','ex-n','ex-amt'].forEach(i=>{const el=$('#'+i);if(el)el.oninput=el.onchange=help});help();
  onSubmit('#exp-form',async()=>{
    const desc=$('#ex-desc').value.trim(),amt=parseFloat($('#ex-amt').value),day=$('#ex-day').value;
    if(!desc||!(amt>0)||!day){$('#ex-err').textContent='Preencha descrição, valor e data.';return}
    const base={description:desc,category:$('#ex-cat').value,kind:$('#ex-kind')?.value||'variavel'};
    const st=$('#ex-st')?.value||'pago',today=ymd(new Date());
    if(ed){
      const patch=xe({...base,amount:amt,day,status:st,paid_on:st==='pago'?(x.paid_on||today):null});
      const{error}=await sb.from('expenses').update(patch).eq('id',x.id);
      if(error){$('#ex-err').textContent='Não foi possível salvar: '+error.message;return}
      let n=0;
      if($('#ex-next')?.checked){const nx=ADM.expenses.concat(ADM.pendExp).filter((e,i,a)=>a.findIndex(y=>y.id===e.id)===i&&e.group_id===x.group_id&&String(e.day)>String(x.day));
        for(const e of nx){const{error:e2}=await sb.from('expenses').update({...base,amount:amt}).eq('id',e.id);if(!e2)n++}}
      closeModal();await admLoad();renderAdmin();toast(n?`Despesa e ${n} lançamento(s) seguinte(s) reajustados`:'Despesa atualizada');return;
    }
    const rec=$('#ex-rec')?.value||'unica',N=rec==='unica'?1:Math.max(2,Math.min(60,parseInt($('#ex-n').value)||2));
    const gid=rec==='unica'?null:newId();
    const cents=Math.round(amt*100),each=rec==='parcelada'?Math.floor(cents/N):cents;
    const rows=[...Array(N)].map((_,i)=>{const d=addMonths(day,i),v=rec==='parcelada'&&i===N-1?cents-each*(N-1):each;const paid=st==='pago'&&d<=today;
      return xe({...base,amount:v/100,day:d,status:paid?'pago':'pendente',paid_on:paid?d:null,recurrence:rec,group_id:gid,installment:gid?i+1:null,installments:gid?N:null})});
    const{error}=await sb.from('expenses').insert(rows);
    if(error){$('#ex-err').textContent='Não foi possível salvar: '+error.message;return}
    closeModal();finMonth=day.slice(0,7);await admLoad();renderAdmin();toast(N>1?`${N} lançamentos criados`:'Despesa lançada');
  });
}
function expDel(id){
  const x=ADM.expenses.concat(ADM.pendExp).find(e=>e.id===id);if(!x)return;
  const next=x.group_id?ADM.expenses.concat(ADM.pendExp).filter((e,i,a)=>a.findIndex(y=>y.id===e.id)===i&&e.group_id===x.group_id&&String(e.day)>String(x.day)):[];
  openModal(`<h3>Excluir despesa?</h3><p style="color:var(--muted)">${esc(x.description)} · ${brl(x.amount)} · ${fmtShort(x.day)}</p>
    <div class="modal-acts"><button class="btn btn-line" data-act="modal-close">Voltar</button>${next.length?`<button class="btn btn-line" data-act="exp-del-go" data-id="${id}" data-all="1">Esta e as ${next.length} seguintes</button>`:''}<button class="btn btn-dark" data-act="exp-del-go" data-id="${id}">Excluir só esta</button></div>`);
}
async function expDelGo(id,all){
  return once('ed-'+id,async()=>{
    const x=ADM.expenses.concat(ADM.pendExp).find(e=>e.id===id);if(!x)return;
    const ids=[id,...(all?ADM.expenses.concat(ADM.pendExp).filter(e=>e.group_id&&e.group_id===x.group_id&&String(e.day)>String(x.day)).map(e=>e.id):[])];
    const{error}=await sb.from('expenses').delete().in('id',[...new Set(ids)]);
    closeModal();if(error)return toast(error.message);await admLoad();renderAdmin();toast(ids.length>1?`${new Set(ids).size} lançamentos excluídos`:'Despesa excluída');
  });
}
/* ---------- Folgas e bloqueios ---------- */
function blkConflicts(k){return ADM.bookings.filter(b=>b.status==='confirmado'&&(!k.barber_id||b.barber_id===k.barber_id)&&b.starts_at<k.ends_at&&b.ends_at>k.starts_at)}
function blocksHTML(){
  const list=[...ADM.blocks].sort((a,b)=>a.starts_at<b.starts_at?-1:1);
  const span=k=>{const d1=dOf(k.starts_at),d2=dOf(k.ends_at),t1=tOf(k.starts_at),t2=tOf(k.ends_at);
    if(t1==='00:00'&&(t2==='00:00'||t2==='23:59')){const last=t2==='00:00'?ymd(addDays(parseYmd(d2),-1)):d2;return last===d1?`${WDS[parseYmd(d1).getDay()]} ${fmtShort(d1)} · dia inteiro`:`${fmtShort(d1)} a ${fmtShort(last)} · dias inteiros`}
    return d1===d2?`${WDS[parseYmd(d1).getDay()]} ${fmtShort(d1)} · ${t1} às ${t2}`:`${fmtShort(d1)} ${t1} a ${fmtShort(d2)} ${t2}`};
  return `<p style="color:var(--muted);margin:-10px 0 18px;max-width:60ch">Horários bloqueados somem do agendamento online. Use para folgas, almoço, feriados e cursos.</p>
  <div class="tbl-wrap"><table class="tbl" style="min-width:640px"><thead><tr><th>Quando</th><th>Quem</th><th>Motivo</th><th>Agendamentos no período</th><th class="r">Ações</th></tr></thead><tbody>
  ${list.map(k=>{const c=blkConflicts(k).length;return `<tr><td><b>${span(k)}</b></td><td>${k.barber_id?esc(admBarber(k.barber_id)?.name||'—'):'<b>Barbearia inteira</b>'}</td><td>${esc(k.reason||'—')}</td>
    <td>${c?`<span class="pill warn">${c} confirmado(s)</span>`:'<span class="pill neutral">Nenhum</span>'}</td><td><div class="acts"><button class="btn btn-line btn-sm" data-act="blk-del" data-id="${k.id}">Remover</button></div></td></tr>`}).join('')||'<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:40px">Nenhum bloqueio programado.</td></tr>'}
  </tbody></table></div>`;
}
function blkForm(){
  const t=ymd(new Date());
  openModal(`<h3>Novo bloqueio</h3><form id="blk-form" class="stack">
    <div class="fld"><label for="bk-who">Quem</label><select class="inp" id="bk-who"><option value="">Barbearia inteira</option>${ADM.barbers.filter(b=>b.active).map(b=>`<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></div>
    <div class="fld"><label for="bk-why">Motivo</label><input class="inp" id="bk-why" list="bk-whys" placeholder="Ex.: Folga"><datalist id="bk-whys"><option value="Folga"><option value="Almoço"><option value="Feriado"><option value="Curso"><option value="Médico"></datalist></div>
    <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="bk-all" checked> Dia inteiro</label>
    <div class="grid2"><div class="fld"><label for="bk-d1">De</label><input class="inp" type="date" id="bk-d1" value="${t}" required></div><div class="fld"><label for="bk-d2">Até</label><input class="inp" type="date" id="bk-d2" value="${t}" required></div></div>
    <div class="grid2" id="bk-times" hidden><div class="fld"><label for="bk-t1">Das</label><input class="inp" type="time" id="bk-t1" value="12:00" step="300"></div><div class="fld"><label for="bk-t2">Às</label><input class="inp" type="time" id="bk-t2" value="13:00" step="300"></div></div>
    <p style="color:var(--muted);font-size:13px;margin-top:-6px" id="bk-help">Bloqueia os dias escolhidos inteiros.</p>
    <div class="err-msg" id="bk-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Bloquear</button></div></form>`);
  $('#bk-all').onchange=e=>{$('#bk-times').hidden=e.target.checked;$('#bk-help').textContent=e.target.checked?'Bloqueia os dias escolhidos inteiros.':'Bloqueia esse horário em cada dia do período. Bom para o almoço da semana.'};
  onSubmit('#blk-form',async e=>{
    const d1=$('#bk-d1').value,d2=$('#bk-d2').value,all=$('#bk-all').checked,t1=$('#bk-t1').value,t2=$('#bk-t2').value,who=$('#bk-who').value||null,why=$('#bk-why').value.trim();
    if(!d1||!d2||d2<d1){$('#bk-err').textContent='A data final precisa ser igual ou depois da inicial.';return}
    const ndays=Math.round((parseYmd(d2)-parseYmd(d1))/864e5)+1;if(ndays>62){$('#bk-err').textContent='Bloqueie no máximo 62 dias de uma vez.';return}
    let rows;
    if(all)rows=[{barber_id:who,starts_at:`${d1}T00:00:00`,ends_at:`${ymd(addDays(parseYmd(d2),1))}T00:00:00`,reason:why}];
    else{if(!t1||!t2||toMin(t2)<=toMin(t1)){$('#bk-err').textContent='O horário final precisa ser depois do inicial.';return}
      rows=[...Array(ndays)].map((_,i)=>{const d=ymd(addDays(parseYmd(d1),i));return{barber_id:who,starts_at:`${d}T${t1}:00`,ends_at:`${d}T${t2}:00`,reason:why}}).filter(r=>hoursOf(dOf(r.starts_at)))}
    if(!rows.length){$('#bk-err').textContent='A barbearia já está fechada em todos esses dias.';return}
    const{error}=await sb.from('blocks').insert(rows);
    if(error){$('#bk-err').textContent='Não foi possível salvar: '+error.message;return}
    closeModal();await refreshAll();
    const c=sum(rows,r=>blkConflicts(r).length);
    toast(c?`Bloqueado. Atenção: ${c} agendamento(s) confirmado(s) nesse período continuam marcados.`:'Horário bloqueado');
  });
}

/* ---------- Link e QR Code (divulgação) ---------- */
let qrBarber='';
const HAS_SITE_URL=()=>!!(CFG.SITE_URL&&!/SEU-SITE|COLE-AQUI/.test(CFG.SITE_URL));
// Endereço da pasta do site. Aberto como arquivo (file://), location.origin vale "null": por isso usa o href.
function siteBase(){if(HAS_SITE_URL()){const u=String(CFG.SITE_URL).trim().replace(/(index|admin)\.html$/,'');return /\/$/.test(u)?u:u+'/'}return location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')}
// Como arquivo, a pasta não abre o site sozinha: precisa do index.html no fim
function linkFor(params){const p=[...(DEMO?['demo']:[]),...params];return siteBase()+(!HAS_SITE_URL()&&location.protocol==='file:'?'index.html':'')+(p.length?'?'+p.join('&'):'')}
// O celular só abre o link se ele não apontar para "este computador"
const QR_LOCAL=()=>!HAS_SITE_URL()&&(location.protocol==='file:'||/^(localhost|127\.|\[::1\]|$)/.test(location.hostname));
const bookUrl=b=>linkFor(b?[`barbeiro=${encodeURIComponent(b)}`]:[])+'#agendar';
const filaUrl=()=>linkFor(['fila']);
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function svgImg(svg){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '))})}
async function drawQR(canvas,url,title,lines){
  if(!window.QRCode){canvas.replaceWith(Object.assign(document.createElement('p'),{textContent:'Não foi possível carregar o gerador de QR Code. Verifique a internet e recarregue.'}));return}
  const tmp=document.createElement('div');new QRCode(tmp,{text:url,width:520,height:520,colorDark:'#0B0B0C',colorLight:'#FFFFFF',correctLevel:QRCode.CorrectLevel.H});
  const qc=tmp.querySelector('canvas');
  try{await document.fonts.ready}catch(_){}
  const W=800,H=1100,g=canvas.getContext('2d');canvas.width=W;canvas.height=H;
  g.fillStyle='#0B0B0C';g.fillRect(0,0,W,H);
  g.strokeStyle='#C9A24A';g.lineWidth=3;g.strokeRect(26,26,W-52,H-52);g.lineWidth=1;g.strokeRect(40,40,W-80,H-80);
  g.textAlign='center';g.fillStyle='#C9A24A';g.font='600 22px "Barlow Condensed","Arial Narrow",sans-serif';if('letterSpacing'in g)g.letterSpacing='8px';
  g.fillText('BARBEARIA JOGADOR CARO',W/2,108);if('letterSpacing'in g)g.letterSpacing='0px';
  g.fillStyle='#F1EEE6';g.font='500 54px "Playfair Display",Georgia,serif';g.fillText(title,W/2,180);
  g.fillStyle='#FFFFFF';rr(g,150,225,500,500,18);g.fill();
  g.drawImage(qc,170,245,460,460);
  const logo=await svgImg(crest()).catch(()=>null);
  if(logo){g.fillStyle='#FFFFFF';rr(g,W/2-56,475-64,112,128,14);g.fill();g.drawImage(logo,W/2-48,475-56,96,112)}
  g.fillStyle='#CFCBC2';g.font='400 27px "Barlow",Arial,sans-serif';lines.forEach((l,i)=>g.fillText(l,W/2,800+i*40));
  g.fillStyle='#C9A24A';g.font='500 19px "Barlow",Arial,sans-serif';const short=url.replace(/^https?:\/\//,'');g.fillText(short.length>62?short.slice(0,60)+'…':short,W/2,H-82);
}
function divulgacaoHTML(){
  const bars=ADM.barbers.filter(b=>b.active),bu=bookUrl(qrBarber);
  const urlBox=(id,u)=>`<div class="fld"><label for="${id}">Endereço</label><div class="code-box"><input class="inp" id="${id}" readonly value="${esc(u)}"><button class="btn btn-dark btn-sm" data-act="copy-link" data-for="${id}">Copiar</button><a class="btn btn-line btn-sm" href="${esc(u)}" target="_blank" rel="noopener">Abrir</a></div></div>`;
  const qrNote=HAS_SITE_URL()?'':QR_LOCAL()
    ?`<div class="notice"><span><b>Estes QR Codes ainda não abrem no celular:</b> o endereço aponta para este computador. Para testar no celular, feche esta janela e abra o painel pelo atalho <b>SERVIDOR-CELULAR.bat</b>, com o celular no mesmo Wi-Fi. Depois de publicar o site, preencha <b>SITE_URL</b> no config.js e os QR Codes passam a apontar para o seu endereço.</span></div>`
    :`<div class="notice"><span><b>Teste no celular:</b> o QR Code abre o site com o celular no mesmo Wi-Fi deste computador, enquanto a janela do servidor estiver aberta.${DEMO?' Na demonstração, o celular tem os próprios dados de exemplo: quem entra na fila ou agenda pelo celular não aparece neste painel. Isso passa a funcionar quando o sistema estiver no ar.':''} Depois de publicar o site, preencha <b>SITE_URL</b> no config.js.</span></div>`;
  return `${qrNote}
  <div class="qr-cards">
    <div class="card stack"><div class="card-h" style="margin:0"><h3>Link de agendamento</h3></div>
      <p style="color:var(--muted);font-size:14px;margin-top:-6px">Para Instagram, Google, cartão de visita e mensagens. Abre direto no agendamento.</p>
      ${bars.length>1?`<div class="fld"><label for="qr-bar">Profissional</label><select class="inp" id="qr-bar"><option value="">Todos (cliente escolhe)</option>${bars.map(b=>`<option value="${b.id}" ${qrBarber===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}</select></div>`:''}
      ${urlBox('lk-book',bu)}
      <div class="qr-prev"><canvas id="qr-book" width="800" height="1100" aria-label="QR Code de agendamento"></canvas></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-dark btn-sm" data-act="qr-png" data-c="qr-book" data-n="qr-agendamento">Baixar imagem</button><button class="btn btn-line btn-sm" data-act="qr-print" data-c="qr-book">Imprimir cartaz</button></div>
    </div>
    <div class="card stack"><div class="card-h" style="margin:0"><h3>Fila na entrada · autoatendimento</h3></div>
      <p style="color:var(--muted);font-size:14px;margin-top:-6px">Imprima e coloque na porta ou no balcão. O cliente sem horário escaneia, entra na fila pelo celular e aparece na coluna “Fila de espera” ao lado da agenda, com aviso para a equipe.</p>
      ${urlBox('lk-fila',filaUrl())}
      <div class="qr-prev"><canvas id="qr-fila" width="800" height="1100" aria-label="QR Code da fila"></canvas></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-dark btn-sm" data-act="qr-png" data-c="qr-fila" data-n="qr-fila-de-espera">Baixar imagem</button><button class="btn btn-line btn-sm" data-act="qr-print" data-c="qr-fila">Imprimir cartaz</button></div>
    </div>
  </div>
  <div class="card" style="margin-top:14px"><div class="card-h"><h3>Por que usar o seu próprio link</h3></div>
    <ul class="check-list">
      <li><span><b>Sem concorrentes ao lado:</b> o link abre só a Barbearia Jogador Caro, sem anúncios nem listas de outras barbearias, como acontece em aplicativos de marketplace.</span></li>
      <li><span><b>Com a sua marca:</b> logotipo, cores e nome em todo o caminho, do QR Code ao comprovante.</span></li>
      <li><span><b>Autônomo, 24 horas:</b> o cliente escolhe serviço e horário livre e paga por Pix ou cartão, sem precisar de atendente.</span></li>
      <li><span><b>Sem taxa por agendamento:</b> o pagamento cai direto na sua conta Mercado Pago.</span></li>
    </ul></div>`;
}
function bindDivulgacao(){
  if($('#qr-bar'))$('#qr-bar').onchange=e=>{qrBarber=e.target.value;renderAdmin()};
  const b=ADM.barbers.find(x=>x.id===qrBarber);
  drawQR($('#qr-book'),bookUrl(qrBarber),'Agende seu horário',b?[`Atendimento com ${b.name}.`,'Aponte a câmera do celular.']:['Escolha o serviço e o horário','e confirme em poucos instantes.']);
  drawQR($('#qr-fila'),filaUrl(),'Chegou sem horário?',['Escaneie, entre na fila pelo celular','e avisamos quando for a sua vez.']);
}
function qrPrint(id){
  const url=$('#'+id).toDataURL('image/png');
  const w=window.open('','_blank');if(!w)return toast('Permita janelas pop-up para imprimir.');
  w.document.write(`<!doctype html><title>Cartaz</title><style>@page{size:A5;margin:0}html,body{margin:0;background:#0B0B0C}img{display:block;width:100%;height:100vh;object-fit:contain}</style><img src="${url}" onload="setTimeout(()=>{print()},150)">`);w.document.close();
}
function qrPng(id,name){$('#'+id).toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name+'.png';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2000)},'image/png')}

/* ---------- Portfólio (fotos dos cortes) ---------- */
async function shrink(file,max,q){
  const url=URL.createObjectURL(file);
  try{const img=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('Arquivo de imagem inválido'));i.src=url});
    const k=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(url)}
}
async function uploadPhoto(file){
  if(!/^image\//.test(file.type))throw new Error(`${file.name} não é uma imagem`);
  if(DEMO){const c=await shrink(file,900,.8);return c.toDataURL('image/jpeg',.8)}
  const c=await shrink(file,1600,.86);
  const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));
  const path=`${ymd(new Date())}/${Date.now()}-${Math.random().toString(36).slice(2,8)}.jpg`;
  const{error}=await sb.storage.from('galeria').upload(path,blob,{contentType:'image/jpeg',upsert:false});
  if(error)throw new Error('Envio da foto falhou: '+error.message);
  return sb.storage.from('galeria').getPublicUrl(path).data.publicUrl;
}
/* ---------- Vídeo do site (seção "Conheça a barbearia") ---------- */
// Aceita link do YouTube ou de um arquivo de vídeo. Na demonstração, o arquivo enviado fica no navegador (IndexedDB).
const VIDEO_DEMO='demo:arquivo';
function ytId(u){const m=String(u||'').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/);return m?m[1]:null}
function demoIdb(mode,fn){return new Promise((res,rej)=>{const r=indexedDB.open('jc-demo',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{const tx=r.result.transaction('files',mode),q=fn(tx.objectStore('files'));tx.oncomplete=()=>res(q&&q.result);tx.onerror=()=>rej(tx.error)}})}
const demoVideoPut=f=>demoIdb('readwrite',st=>st.put(f,'video'));
const demoVideoGet=()=>demoIdb('readonly',st=>st.get('video'));
const PLAY_ICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>';
function videoHTML(u,title){
  const id=ytId(u);
  if(id)return `<button type="button" class="video-yt" data-act="video-play" data-id="${id}" aria-label="Assistir ao vídeo${title?': '+esc(title):''}"><img src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="" loading="lazy" decoding="async"><span class="video-play">${PLAY_ICO}</span></button>`;
  return `<video controls preload="metadata" playsinline ${u===VIDEO_DEMO?'data-demo="1"':`src="${esc(u)}"`}>Seu navegador não conseguiu tocar este vídeo.</video>`;
}
// Liga o arquivo guardado na demonstração aos <video data-demo> da tela
async function videoAttach(root){
  const v=root&&root.querySelector('video[data-demo]');if(!v)return true;
  try{const b=await demoVideoGet();if(!b)return false;v.src=URL.createObjectURL(b);return true}catch(e){return false}
}
function renderVideo(){
  const sec=$('#video');if(!sec)return;
  const u=String(SETTINGS.video_url||'').trim();sec.hidden=!u;if(!u)return;
  $('#video-title').textContent=SETTINGS.video_title||'Conheça a barbearia';
  const tx=$('#video-text');tx.textContent=SETTINGS.video_text||'';tx.hidden=!SETTINGS.video_text;
  const box=$('#video-box');box.innerHTML=videoHTML(u,SETTINGS.video_title);
  videoAttach(box).then(ok=>{if(!ok)sec.hidden=true});
}
function videoPlay(el){
  const id=el.dataset.id;
  // Aberto como arquivo (file://), o YouTube não toca dentro da página: abre no YouTube
  if(location.protocol==='file:'){window.open('https://www.youtube.com/watch?v='+id,'_blank','noopener');return}
  const f=document.createElement('iframe');
  f.src=`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;f.title='Vídeo da barbearia';
  f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;f.referrerPolicy='strict-origin-when-cross-origin';
  el.replaceWith(f);
}
const VIDEO_MAX_MB=50;
function videoCardHTML(){
  const S=ADM.settings||{};
  if(!('video_url' in S))return `<div class="card stack" style="margin-bottom:18px"><div class="card-h" style="margin:0"><h3>Vídeo do site</h3></div><p style="color:var(--muted);font-size:14px">Para colocar um vídeo no site, rode de novo o arquivo <b>supabase/configuracoes.sql</b> no Supabase.</p></div>`;
  const u=String(S.video_url||''),has=!!u;
  return `<form class="card stack vid-card" id="vid-form" novalidate style="margin-bottom:18px">
    <div class="card-h" style="margin:0"><h3>Vídeo do site</h3>${has?'<span class="pill ok">No site</span>':'<span class="pill neutral">Sem vídeo</span>'}</div>
    <p style="color:var(--muted);font-size:14px;margin-top:-6px">Aparece no site na seção “Conheça a barbearia”, depois de “Como funciona”. Cole um link do YouTube ou envie um arquivo de vídeo.</p>
    <div class="vid-grid">
      <div class="stack">
        <div class="fld"><label for="vd-url">Link do YouTube</label><input class="inp" id="vd-url" inputmode="url" autocomplete="off" value="${esc(u===VIDEO_DEMO?'':u)}" placeholder="${u===VIDEO_DEMO?'Arquivo enviado (cole um link para trocar)':'https://www.youtube.com/watch?v=…'}"></div>
        <label class="drop" id="vd-drop" style="padding:14px"><input type="file" id="vd-file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" hidden><b style="color:var(--text)">Ou envie um arquivo de vídeo</b><br><small>MP4, WebM ou MOV, até ${VIDEO_MAX_MB} MB. Vídeos curtos (até 1 minuto) carregam mais rápido.</small></label>
        <p id="vd-status" role="status" style="color:var(--muted);font-size:13px;margin:0"></p>
        <div class="fld"><label for="vd-title">Título</label><input class="inp" id="vd-title" maxlength="60" value="${esc(S.video_title||'')}" placeholder="Conheça a barbearia"></div>
        <div class="fld"><label for="vd-text">Texto ao lado do título (opcional)</label><input class="inp" id="vd-text" maxlength="160" value="${esc(S.video_text||'')}" placeholder="Ex.: Um tour rápido pela cadeira, pelo ambiente e pela nossa equipe."></div>
        <div class="err-msg" id="vd-err" style="color:var(--bad)"></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">${has?'<button type="button" class="btn btn-line" data-act="vid-remove">Tirar do site</button>':''}<button class="btn btn-dark" type="submit">Salvar vídeo</button></div>
      </div>
      <div class="vid-prev"><div class="video-box" id="vd-prev">${has?videoHTML(u,S.video_title):`<div class="video-empty">A prévia do vídeo aparece aqui</div>`}</div></div>
    </div>
  </form>`;
}
async function videoSave(patch){
  const{error}=await sb.from('settings').update(patch).eq('id',1);
  if(error)throw new Error(/video_/.test(error.message)?'Rode de novo o arquivo supabase/configuracoes.sql no Supabase.':error.message);
  await refreshAll();
}
function bindVideo(){
  const f=$('#vid-form');if(!f)return;
  videoAttach($('#vd-prev')).then(ok=>{if(!ok)$('#vd-prev').innerHTML='<div class="video-empty">O arquivo da demonstração não está mais neste navegador. Envie de novo.</div>'});
  const fields=()=>({video_title:$('#vd-title').value.trim().slice(0,60),video_text:$('#vd-text').value.trim().slice(0,160)});
  onSubmit(f,async()=>{
    const err=$('#vd-err');err.textContent='';
    let u=$('#vd-url').value.trim();const cur=String(ADM.settings.video_url||'');
    if(!u&&cur===VIDEO_DEMO)u=VIDEO_DEMO;
    if(!u)return err.textContent='Cole um link do YouTube ou envie um arquivo de vídeo.';
    if(u!==VIDEO_DEMO&&!ytId(u)){
      if(!/^https:\/\/\S+$/i.test(u))return err.textContent='Cole o link completo do YouTube, começando com https://';
      if(!/\.(mp4|webm|mov)(\?|#|$)/i.test(u)&&!/supabase\.co\/storage\//.test(u))return err.textContent='Esse link não é do YouTube nem de um arquivo de vídeo (.mp4). Confira o endereço.';
    }
    await videoSave({video_url:u,...fields()});toast('Vídeo salvo. Ele já aparece no site.');
  });
  const inp=$('#vd-file'),drop=$('#vd-drop'),st=$('#vd-status');
  const send=async file=>{
    if(!file||drop.dataset.busy)return;
    if(!/^video\//.test(file.type)&&!/\.(mp4|webm|mov)$/i.test(file.name))return toast('Escolha um arquivo de vídeo (MP4, WebM ou MOV).');
    if(file.size>VIDEO_MAX_MB*1048576)return toast(`O vídeo tem ${Math.round(file.size/1048576)} MB. O limite é ${VIDEO_MAX_MB} MB: corte ou comprima o vídeo e tente de novo.`);
    drop.dataset.busy='1';st.textContent=`Enviando ${file.name}…`;
    try{
      let url;
      if(DEMO){await demoVideoPut(file);url=VIDEO_DEMO}
      else{
        const ext=(file.name.match(/\.(mp4|webm|mov)$/i)||['','mp4'])[1].toLowerCase();
        const path=`videos/${Date.now()}-${Math.random().toString(36).slice(2,8)}.${ext}`;
        const{error}=await sb.storage.from('galeria').upload(path,file,{contentType:file.type||'video/mp4',upsert:false});
        if(error)throw new Error('Envio do vídeo falhou: '+error.message);
        url=sb.storage.from('galeria').getPublicUrl(path).data.publicUrl;
      }
      await videoSave({video_url:url,...fields()});toast('Vídeo enviado. Ele já aparece no site.');
    }catch(e){st.textContent='';toast(e.message||String(e))}
    finally{delete drop.dataset.busy}
  };
  inp.onchange=()=>send(inp.files[0]);
  drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});
  drop.addEventListener('dragleave',()=>drop.classList.remove('over'));
  drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');send(e.dataTransfer.files[0])});
}
function portfolioHTML(){
  const sample=ADM.gallery.some(g=>/images\.unsplash\.com/.test(g.image_url));
  return `${videoCardHTML()}${sample?'<div class="notice"><span><b>Fotos de exemplo.</b> Envie as fotos reais dos cortes feitos na barbearia e exclua as de exemplo.</span></div>':''}
  <label class="drop" id="gal-drop"><input type="file" id="gal-file" accept="image/*" multiple hidden><b style="color:var(--text)">Enviar fotos</b><br>Clique para escolher ou arraste as fotos para cá. Elas são reduzidas automaticamente para carregar rápido no site.</label>
  <p id="gal-status" style="color:var(--muted);font-size:14px;margin:10px 0" role="status"></p>
  <div class="gal-adm">${ADM.gallery.map(g=>`<div class="it ${g.active?'':'off'}"><img src="${esc(g.image_url)}" alt="${esc(g.title)}" loading="lazy">
    <div class="meta"><b>${esc(g.title||'Sem legenda')}</b><small>${esc(ADM.services.find(s=>s.id===g.service_id)?.name||'Sem serviço vinculado')} · ordem ${g.sort}</small>
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button class="switch ${g.active?'on':''}" data-act="gal-toggle" data-id="${g.id}" aria-label="${g.active?'Ocultar do site':'Mostrar no site'}" aria-pressed="${g.active}"></button><button class="btn btn-line btn-sm" data-act="gal-edit" data-id="${g.id}">Editar</button><button class="btn btn-line btn-sm" data-act="gal-del" data-id="${g.id}">Excluir</button></div></div></div>`).join('')||'<p style="color:var(--muted)">Nenhuma foto ainda.</p>'}</div>`;
}
function bindPortfolio(){
  bindVideo();
  const inp=$('#gal-file'),drop=$('#gal-drop');
  const go=async files=>{
    if(drop.dataset.busy)return;drop.dataset.busy='1';
    const st=$('#gal-status'),list=[...files].filter(f=>/^image\//.test(f.type));let ok=0,sort=Math.max(0,...ADM.gallery.map(g=>+g.sort||0));
    for(const f of list){st.textContent=`Enviando ${ok+1} de ${list.length}…`;
      try{const url=await uploadPhoto(f);const{error}=await sb.from('gallery').insert({image_url:url,title:f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ').slice(0,80),sort:++sort});if(error)throw error;ok++}
      catch(e){toast(e.message||String(e))}}
    delete drop.dataset.busy;await refreshAll();toast(ok?`${ok} foto(s) adicionada(s)`:'Nenhuma foto enviada');
  };
  inp.onchange=()=>go(inp.files);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('over')};drop.ondragleave=()=>drop.classList.remove('over');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('over');go(e.dataTransfer.files)};
}
function galForm(g){
  openModal(`<h3>Editar foto</h3><form id="gal-form" class="stack">
    <img src="${esc(g.image_url)}" alt="" style="width:100%;max-height:260px;object-fit:cover;border-radius:8px">
    <div class="fld"><label for="gf-title">Legenda</label><input class="inp" id="gf-title" value="${esc(g.title)}" placeholder="Ex.: Degradê com risca"></div>
    <div class="grid2"><div class="fld"><label for="gf-svc">Serviço (botão “Agendar” na foto)</label><select class="inp" id="gf-svc"><option value="">Nenhum</option>${ADM.services.map(s=>`<option value="${s.id}" ${g.service_id===s.id?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div>
    <div class="fld"><label for="gf-sort">Ordem</label><input class="inp" id="gf-sort" type="number" value="${g.sort}"></div></div>
    <div class="err-msg" id="gf-err" style="color:var(--bad)"></div>
    <div class="modal-acts"><button type="button" class="btn btn-line" data-act="modal-close">Cancelar</button><button class="btn btn-dark" type="submit">Salvar</button></div></form>`);
  onSubmit('#gal-form',async()=>{const{error}=await sb.from('gallery').update({title:$('#gf-title').value.trim(),service_id:$('#gf-svc').value||null,sort:+$('#gf-sort').value||0}).eq('id',g.id);
    if(error){$('#gf-err').textContent=error.message;return}closeModal();await refreshAll();toast('Foto atualizada')});
}

/* ---------- WhatsApp: atendimento automático ---------- */
let simLog=[],simBusy=false;
function whatsappHTML(){
  const c=ADM.bot||{enabled:false,ai_enabled:false,greeting:'',confirm_hours:3};
  const convs={};ADM.waMsgs.forEach(m=>{if(m.phone==='00000000000')return;const x=convs[m.phone]=convs[m.phone]||{phone:m.phone,last:m,n:0};x.n++;if(m.created_at>x.last.created_at)x.last=m});
  const cl=Object.values(convs).sort((a,b)=>a.last.created_at<b.last.created_at?1:-1).slice(0,15);
  const chips=['Oi','Quero agendar um degradê amanhã às 10h','Tem horário sábado de manhã?','Meus horários','Quanto custa a barba?','Quero cancelar','Falar com atendente'];
  return `<div class="cards2" style="align-items:start">
  <div class="card stack"><div class="card-h" style="margin:0"><h3>Simulador de conversa</h3><button class="btn btn-line btn-sm" data-act="sim-reset">Recomeçar</button></div>
    <p style="color:var(--muted);font-size:13px;margin-top:-6px">${DEMO?'Teste como o cliente vê o atendimento. Na demonstração o robô agenda de verdade (dados de exemplo) e o horário aparece na Agenda.':'Teste como o cliente vê o atendimento. O simulador não envia mensagens e não grava agendamentos.'}</p>
    <div class="chat"><div class="chat-log" id="chat-log" aria-live="polite">${simLog.map(m=>`<div class="bub ${m.d}">${m.d==='staff'?'<b>Aviso para a equipe</b>\n':''}${esc(m.t).replace(/\*([^*\n]+)\*/g,'<b>$1</b>')}</div>`).join('')||'<div class="bub out">Envie uma mensagem como se fosse um cliente. Por exemplo: “Oi”.</div>'}${simBusy?'<div class="bub out">digitando…</div>':''}</div>
      <div class="chips">${chips.map(t=>`<button type="button" data-act="sim-chip" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>
      <form class="chat-in" id="chat-form"><input class="inp" id="chat-txt" placeholder="Mensagem do cliente" autocomplete="off" aria-label="Mensagem"><button class="btn btn-dark btn-sm" type="submit">Enviar</button></form></div>
  </div>
  <div class="stack">
    <form class="card stack" id="bot-form"><div class="card-h" style="margin:0"><h3>Configuração</h3></div>
      <label style="display:flex;gap:12px;align-items:center;justify-content:space-between"><span><b>Atendimento automático</b><br><small style="color:var(--muted)">O robô responde sozinho às mensagens recebidas.</small></span><input type="checkbox" id="bt-on" ${c.enabled?'checked':''} style="width:20px;height:20px"></label>
      <label style="display:flex;gap:12px;align-items:center;justify-content:space-between"><span><b>Usar IA (opcional)</b><br><small style="color:var(--muted)">Entende frases livres como “tem vaga sábado de manhã pra degradê?”. Sem IA, funciona com menu numerado e palavras-chave. Requer a chave ANTHROPIC_API_KEY no Supabase.</small></span><input type="checkbox" id="bt-ai" ${c.ai_enabled?'checked':''} style="width:20px;height:20px"></label>
      ${'site_ai' in c?`<label style="display:flex;gap:12px;align-items:center;justify-content:space-between"><span><b>Usar IA no chat do site</b><br><small style="color:var(--muted)">O assistente do site já responde preços, horários livres, endereço, clube e loja sem IA. Com esta opção, ele responde também as perguntas fora do roteiro. Mesma chave ANTHROPIC_API_KEY.</small></span><input type="checkbox" id="bt-site-ai" ${c.site_ai?'checked':''} style="width:20px;height:20px"></label>
      <div class="fld"><label for="bt-site-max">Limite de perguntas por dia para a IA do site</label><input class="inp" type="number" id="bt-site-max" min="0" max="5000" step="10" value="${+c.site_ai_daily||200}"></div>`:`<p class="hint-s" style="color:var(--muted);font-size:13px">Para ligar a IA no chat do site, rode o arquivo <b>supabase/chat-site.sql</b> no Supabase.</p>`}
      <div class="fld"><label for="bt-greet">Mensagem de boas-vindas (opcional)</label><textarea class="inp" id="bt-greet" rows="2" placeholder="Ex.: Atendemos de segunda a sábado.">${esc(c.greeting||'')}</textarea></div>
      <div class="fld"><label for="bt-hrs">Avisar o responsável se o cliente não confirmar presença até</label><select class="inp" id="bt-hrs">${[1,2,3,4,6,8,12].map(h=>`<option value="${h}" ${+c.confirm_hours===h?'selected':''}>${h} hora${h>1?'s':''} antes</option>`).join('')}</select></div>
      <div style="display:flex;justify-content:flex-end"><button class="btn btn-dark" type="submit">Salvar</button></div>
    </form>
    <div class="card"><div class="card-h"><h3>O que o atendimento faz</h3></div><ul class="check-list">
      <li>Responde na hora, de dia ou de noite, com menu e valores.</li>
      <li>Sugere os próximos horários livres de verdade, lidos da agenda.</li>
      <li>Agenda e confirma com código, sem conflito com o site ou o balcão.</li>
      <li>Envia lembrete antes do horário pedindo a confirmação de presença (1 · Confirmo, 2 · Não poderei ir).</li>
      <li>Sem marcações vazias: quem não confirma gera alerta para o responsável; quem desiste libera a cadeira na hora; no máximo 2 horários futuros por número.</li>
      <li>Avisa o responsável a cada agendamento, cancelamento ou pedido de atendente, e fica em silêncio enquanto a equipe atende.</li>
    </ul></div>
    <div class="card"><div class="card-h"><h3>Conversas recentes</h3></div>
      ${cl.map(x=>`<div class="conv"><span class="avatar" style="width:36px;height:36px;font-size:13px">${esc(String(x.phone).slice(-2))}</span><div style="min-width:0"><b>${esc(maskPhone(x.phone))}</b><small style="display:block;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${x.last.direction==='in'?'Cliente: ':'Robô: '}${esc(x.last.body.split('\n')[0])}</small></div><a class="btn btn-line btn-sm" href="https://wa.me/55${esc(x.phone)}" target="_blank" rel="noopener">Assumir</a></div>`).join('')||'<p style="color:var(--muted)">Nenhuma conversa ainda.</p>'}
    </div>
  </div></div>`;
}
function bindWhatsapp(){
  const log=$('#chat-log');if(log)log.scrollTop=log.scrollHeight;
  onSubmit('#chat-form',async()=>{const t=$('#chat-txt').value.trim();if(t)await simSend(t)});
  onSubmit('#bot-form',async()=>{
    const row={id:1,enabled:$('#bt-on').checked,ai_enabled:$('#bt-ai').checked,greeting:$('#bt-greet').value.trim().slice(0,300),confirm_hours:+$('#bt-hrs').value};
    if($('#bt-site-ai')){row.site_ai=$('#bt-site-ai').checked;row.site_ai_daily=Math.max(0,Math.min(5000,Math.round(+$('#bt-site-max').value||0)))}
    const{error}=await sb.from('bot_settings').upsert(row);if(error)return toast('Não foi possível salvar: '+error.message);
    ADM.bot=row;toast(row.enabled?'Atendimento automático ligado':'Atendimento automático desligado');
  });
  setTimeout(()=>$('#chat-txt')?.focus(),30);
}
async function simSend(text){
  if(simBusy)return;simBusy=true;simLog.push({d:'in',t:text});renderAdmin();
  try{const{data:{session}}=await sb.auth.getSession();
    const r=await callFn('whatsapp-bot',{test:true,text,phone:'11900000000'},session?.access_token);
    (r.replies||[]).forEach(t=>simLog.push({d:'out',t}));(r.staff||[]).forEach(t=>simLog.push({d:'staff',t}));
    if(DEMO)await admLoad();
  }catch(e){simLog.push({d:'out',t:'⚠️ '+e.message})}
  simBusy=false;renderAdmin();
}

/* ---------- Site: portfólio público ---------- */
let GALLERY=[];
let galCat='all',galIdx=[];
function renderGallery(){
  const has=GALLERY.length>0;$('#portfolio').hidden=!has;$('#nav-gal').hidden=!has;if(!has)return;
  const cats=[];GALLERY.forEach(g=>{const s=svcById(g.service_id);if(s&&!cats.some(c=>c.id===s.id))cats.push({id:s.id,name:s.name,n:0});const c=s&&cats.find(c=>c.id===s.id);if(c)c.n++});
  if(galCat!=='all'&&!cats.some(c=>c.id===galCat))galCat='all';
  $('#gal-filter').hidden=cats.length<2;
  $('#gal-filter').innerHTML=[{id:'all',name:'Todos',n:GALLERY.length},...cats].map(c=>`<button type="button" data-act="gal-cat" data-id="${c.id}" aria-pressed="${galCat===c.id}">${esc(c.name)}<span>${c.n}</span></button>`).join('');
  galIdx=GALLERY.map((g,i)=>i).filter(i=>galCat==='all'||GALLERY[i].service_id===galCat);
  $('#gal').innerHTML=galIdx.map(i=>{const g=GALLERY[i],s=svcById(g.service_id);return `<button class="gal-item" data-act="gal-open" data-i="${i}" aria-label="Ampliar: ${esc(g.title||'foto')}"><img src="${esc(g.image_url)}" alt="${esc(g.title)}" loading="lazy" decoding="async"><span class="cap">${esc(g.title)}${s?`<small>${esc(s.name)}<i>${brl(s.price)}</i></small>`:''}</span></button>`}).join('');
  armReveal();
}
function openLightbox(i){
  if(!galIdx.includes(i))galIdx=GALLERY.map((g,k)=>k);
  const g=GALLERY[i];if(!g)return;const s=svcById(g.service_id),pos=galIdx.indexOf(i);
  closeLightbox();const lb=document.createElement('div');lb.className='lightbox';lb.id='lightbox';lb.dataset.i=i;
  lb.setAttribute('role','dialog');lb.setAttribute('aria-modal','true');lb.setAttribute('aria-label',g.title||'Foto do portfólio');
  lb.innerHTML=`<img src="${esc(g.image_url.replace(/w=\d+/,'w=1600'))}" alt="${esc(g.title)}"><div class="lb-bar"><div><b>${esc(g.title||'')}</b>${s?`<div style="color:#A9A397">${esc(s.name)} · ${brl(s.price)} · ${s.duration} min</div>`:''}<div style="color:#8D887E;font-size:13px;margin-top:2px">${pos+1} de ${galIdx.length}</div></div>
    <div class="lb-acts">${galIdx.length>1?'<button class="btn btn-ghost btn-sm" data-act="gal-nav" data-d="-1" aria-label="Foto anterior">‹ Anterior</button><button class="btn btn-ghost btn-sm" data-act="gal-nav" data-d="1" aria-label="Próxima foto">Próxima ›</button>':''}${s?`<button class="btn btn-gold btn-sm" data-act="gal-book" data-id="${s.id}">Agendar este serviço</button>`:'<button class="btn btn-gold btn-sm" data-act="gal-book">Agendar</button>'}<button class="btn btn-ghost btn-sm" data-act="gal-close">Fechar</button></div></div>`;
  lb.addEventListener('click',e=>{if(e.target===lb)closeLightbox()});
  document.body.appendChild(lb);$('[data-act=gal-close]',lb).focus();
}
function galStep(d){const lb=$('#lightbox');if(!lb)return;const pos=galIdx.indexOf(+lb.dataset.i);openLightbox(galIdx[(pos+d+galIdx.length)%galIdx.length])}
function closeLightbox(){$('#lightbox')?.remove()}

/* ---------- Fila: tela do cliente (?fila) ---------- */
const FILA_KEY='jc-fila';let filaT=null,filaLast=null;
function filaSaved(){try{return JSON.parse(localStorage.getItem(FILA_KEY))}catch(_){return null}}
function filaSave(v){try{v?localStorage.setItem(FILA_KEY,JSON.stringify(v)):localStorage.removeItem(FILA_KEY)}catch(_){}}
function beep(){try{const a=new(window.AudioContext||window.webkitAudioContext)(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=880;g.gain.setValueAtTime(.001,a.currentTime);g.gain.exponentialRampToValueAtTime(.3,a.currentTime+.02);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+.6);o.start();o.stop(a.currentTime+.65)}catch(_){}}
async function renderFila(msg){
  const V=$('#fila-view');clearTimeout(filaT);
  const head=`<div class="brand"><span>${crest()}</span><span><b>JOGADOR CARO</b><small>BARBEARIA</small></span></div>`;
  if(!READY){V.innerHTML=`<div class="fila-card">${head}<h1>Fila em configuração</h1><p class="sub">Fale com a recepção.</p></div>`;return}
  const saved=filaSaved();
  if(saved){
    const{data,error}=await sb.rpc('queue_status',{p_id:saved.id,p_token:saved.token});
    const s=!error&&data&&data[0];
    if(s&&(s.status==='aguardando'||s.status==='chamado')){
      if(s.status==='chamado'&&filaLast!=='chamado'){beep();try{navigator.vibrate&&navigator.vibrate([300,150,300])}catch(_){}}
      filaLast=s.status;
      V.innerHTML=`<div class="fila-card">${head}
        ${s.status==='chamado'?`<div class="fila-turn" role="alert"><b>É a sua vez!</b><span>Dirija-se à cadeira${s.barber_name?` de ${esc(s.barber_name)}`:''}.</span></div>`
        :`<h1>Você está na fila</h1><div class="fila-box"><div class="fila-pos"><b class="num">${s.position}º</b><span>lugar na fila</span></div>
          <div class="fila-stat"><span>Espera estimada</span><b>${s.ahead_minutes<5?'menos de 5 min':`cerca de ${s.ahead_minutes} min`}</b></div>
          <div class="fila-stat"><span>Serviço</span><b>${esc(s.service_name)}</b></div>${s.barber_name?`<div class="fila-stat"><span>Profissional</span><b>${esc(s.barber_name)}</b></div>`:''}</div>
          <p class="sub">Pode aguardar à vontade: esta tela atualiza sozinha e avisamos também pelo WhatsApp quando for a sua vez.</p>`}
        <button class="btn btn-ghost" data-act="fila-leave">Sair da fila</button></div>`;
      filaT=setTimeout(()=>renderFila(),6000);return;
    }
    filaSave(null);filaLast=null;
    if(s&&s.status==='atendendo'||s&&s.status==='concluido')msg='Seu atendimento foi iniciado. Obrigado pela preferência!';
  }
  const info=await sb.rpc('queue_info');const qi=!info.error&&info.data&&info.data[0];
  const bars=BARBERS;
  V.innerHTML=`<form class="fila-card" id="fila-form" novalidate>${head}
    <h1>Entrar na fila</h1>
    <p class="sub">${qi?`${qi.waiting===0?'Ninguém aguardando agora.':`${qi.waiting} ${qi.waiting===1?'pessoa aguardando':'pessoas aguardando'} · espera estimada de ${qi.est_minutes} min.`}`:'Preencha para garantir seu lugar.'}</p>
    ${msg?`<div class="fila-box" role="status">${esc(msg)}</div>`:''}
    <div class="fila-box">
      <div class="fld"><label for="fq-name">Seu nome</label><input class="inp" id="fq-name" autocomplete="name" required></div>
      <div class="fld"><label for="fq-phone">Celular (WhatsApp)</label><input class="inp" id="fq-phone" inputmode="tel" autocomplete="tel" placeholder="(11) 98765-4321" required></div>
      <div class="fld"><label for="fq-svc">Serviço</label><select class="inp" id="fq-svc">${SERVICES.map(s=>`<option value="${s.id}">${esc(s.name)} · ${brl(s.price)}</option>`).join('')}</select></div>
      ${bars.length>1?`<div class="fld"><label for="fq-bar">Profissional</label><select class="inp" id="fq-bar"><option value="">Primeiro disponível</option>${bars.map(b=>`<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></div>`:''}
      <div class="err-msg" id="fq-err" role="alert"></div>
      <button class="btn btn-gold" type="submit">Entrar na fila</button>
    </div>
    <p class="sub">Prefere hora marcada? <a href="${esc(linkFor([]))}#agendar" style="color:var(--gold)">Agende pelo site</a>.</p></form>`;
  $('#fq-phone').oninput=e=>e.target.value=maskPhone(e.target.value);
  onSubmit('#fila-form',async()=>{
    const name=$('#fq-name').value.trim(),phone=digits($('#fq-phone').value);
    if(name.length<2)return $('#fq-err').textContent='Informe seu nome.';
    if(phone.length<10||phone.length>11)return $('#fq-err').textContent='Informe o celular com DDD.';
    const{data,error}=await sb.rpc('queue_join',{p_name:name,p_phone:phone,p_service_id:$('#fq-svc').value,p_barber_id:$('#fq-bar')?.value||null});
    if(error)return $('#fq-err').textContent=error.message||'Não foi possível entrar na fila.';
    filaSave(data[0]);renderFila();
  });
}

async function refreshAll(){
  // No painel não existe a página do cliente: só recarrega os dados (redesenhar o site dava erro)
  try{await loadPublic();for(const k in BUSY)delete BUSY[k];if(!ADMIN_PAGE){await renderPublic();if(!bk.result)renderWizard()}}catch(e){console.error(e)}
  if(admUser){await admLoad();renderAdmin()}
}

/* ================= Ações ================= */
const scrollToBook=()=>$('#agendar').scrollIntoView({block:'start'});
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');if(!el)return;
  // Trava contra clique duplo no mesmo botão
  const nowC=Date.now();if(el._lastClick&&nowC-el._lastClick<700)return;el._lastClick=nowC;
  const a=el.dataset.act,id=el.dataset.id;
  const B=()=>ADM.bookings.find(b=>b.id===id);
  switch(a){
    case'book-service':stopPoll();bk=freshBk();bk.serviceId=id;bk.step=2;renderWizard();scrollToBook();break;
    case'book-barber':stopPoll();bk=freshBk();bk.barberId=id;renderWizard();scrollToBook();break;
    case'pick-service':bk.serviceId=id;bk.time=null;renderWizard();break;
    case'pick-barber':bk.barberId=id;bk.time=null;renderWizard();break;
    case'pick-date':bk.date=el.dataset.d;bk.time=null;bk.autoDate=false;renderWizard();break;
    case'pick-time':{bk.time=el.dataset.t;renderWizard();const f=$('#wz .wz-foot');if(f&&matchMedia('(max-width:980px)').matches){const r=f.getBoundingClientRect();if(r.bottom>innerHeight||r.top<0)f.scrollIntoView({block:'center',behavior:MOTION?'smooth':'auto'})}break}
    case'wz-next-free':jumpNextFree(bk.date,false);break;
    case'pick-pay':bk.payPicked=true;if(bk.payment!==el.dataset.p){bk.payment=el.dataset.p;renderWizard()}break;
    case'wz-back':if(bk.step>1){bk.step--;if(bk.step===2&&SOLO())bk.step=1;if(bk.step===3)delete BUSY[bk.date];renderWizard()}break;
    case'wz-next':if(!validateStep())break;if(bk.step<5){bk.step++;if(bk.step===3&&bk.date)delete BUSY[bk.date];renderWizard()}else if(bk.payment==='plano'&&!submitting)submitPlan();else if(bk.payment==='pix'&&!submitting)submitPix();break;
    case'wz-new':stopPoll();bk=freshBk();renderWizard();break;
    case'copy-pix':copyText($('#pix-code').value,$('#pix-code'));break;
    case'mb-cancel':{const b=myList.find(x=>x.id===id);confirmBox('Cancelar horário?',`${b.service_name} em ${fmtShort(dOf(b.starts_at))} às ${tOf(b.starts_at)}.${b.pay_status==='pago'?' Como já foi pago, a barbearia faz o estorno do valor.':''}`,'Cancelar horário',async()=>{
      const{data,error}=await sb.rpc('cancel_booking',{p_id:id,p_phone:lookup.phone,p_email:lookup.email});
      if(error)return toast('Não foi possível cancelar agora.');
      toast({ok:'Horário cancelado',prazo:`Cancelamento online só ${hTxt(RULES().cancel_hours)}. Fale com a barbearia no WhatsApp.`,nao_cancelavel:'Este horário não pode mais ser cancelado.',nao_encontrado:'Agendamento não encontrado.'}[data]||'Não foi possível cancelar.');
      loadMyList();for(const k in BUSY)delete BUSY[k];renderPublic()});break}
    case'mb-pix':{const b=myList.find(x=>x.id===id);openModal(`<h3>Pagar com Pix</h3><p style="color:var(--muted)">${esc(b.service_name)} · ${brl(b.price)} · cód. ${esc(b.code)}</p><div style="display:grid;place-items:center;margin:16px 0"><div class="qr" style="border:1px solid var(--line)">${b.pix_qr_base64?`<img alt="QR Code Pix" src="data:image/png;base64,${b.pix_qr_base64}">`:''}</div></div><div class="fld"><label for="pix-m">Pix copia e cola</label><div class="code-box"><input class="inp" id="pix-m" readonly value="${esc(b.pix_qr)}"><button class="btn btn-dark btn-sm" data-act="copy-pix-m">Copiar</button></div></div><div class="modal-acts"><button class="btn btn-line" data-act="modal-close">Fechar</button></div>`);break}
    case'copy-pix-m':copyText($('#pix-m').value,$('#pix-m'));break;
    case'modal-close':closeModal();break;
    case'confirm-yes':{const cb=confirmCb;confirmCb=null;closeModal();cb&&cb();break}
    case'go-admin':location.href=ADMIN_URL_REL;break;
    case'cfg-view':cfgView=el.dataset.v;renderAdmin();break;
    case'cfg-copy-day':{const o=$('#cf-o-1').value,c=$('#cf-c-1').value,b=$('#cf-b-1');[2,3,4,5,6,0].forEach(d=>{if(!$('#cf-open-'+d).checked)return;$('#cf-o-'+d).value=o;$('#cf-c-'+d).value=c;if(b&&$('#cf-b-'+d)){$('#cf-b-'+d).checked=b.checked;$('#cf-bs-'+d).value=$('#cf-bs-1').value;$('#cf-be-'+d).value=$('#cf-be-1').value}});$('#cfg-form').dispatchEvent(new Event('change'));toast('Horário de segunda copiado para os dias abertos. Clique em Salvar regras.');break}
    case'go-site':location.href=SITE_URL_REL;break;
    case'adm-tab':admTab=el.dataset.tab;renderAdmin();window.scrollTo(0,0);break;
    case'adm-logout':sb&&sb.auth.signOut();admUser=null;ACC.user=null;ACC.admin=false;ACC.data=null;accHeader();if(rtChannel){sb.removeChannel(rtChannel);rtChannel=null}renderLogin();break;
    case'ag-upcoming':agFilter.date='';renderAdmin();break;
    case'walkin-new':bookingForm({kind:el.dataset.k||'normal'});break;
    case'ag-view':agView=el.dataset.v;if(agView==='dia'&&!agFilter.date)agFilter.date=ymd(new Date());renderAdmin();break;
    case'ag-day':agFilter.date=ymd(addDays(parseYmd(agFilter.date||ymd(new Date())),+el.dataset.d));renderAdmin();break;
    case'ag-today':agFilter.date=ymd(new Date());renderAdmin();break;
    case'ag-new':bookingForm({barber_id:el.dataset.b,time:el.dataset.t,date:agFilter.date});break;
    case'bk-open':bkDetail(id);break;
    case'bk-return':closeModal();bookingForm({parent:id});break;
    case'bk-confirm':closeModal();admUpdate(id,{confirmed_at:new Date().toISOString()},'Presença confirmada');break;
    case'bk-tocx':{closeModal();const b=B();if(!b)break;cx.items=cx.items.filter(i=>!i.booking);cx.booking_id=b.id;cx.barber_id=b.barber_id||'';cx.client_name=b.client_name;cx.phone=b.phone;cx.items.unshift({kind:'service',ref_id:b.service_id||'',name:b.service_name,qty:1,price:Number(b.price),booking:true,club:!!b.subscription_id});admTab='caixa';renderAdmin();break}
    case'qu-call':quCall(id);break;
    case'qu-serve':quServe(id);break;
    case'qu-remove':{const q=ADM.queue.find(x=>x.id===id);if(!q)break;confirmBox('Remover da fila?',`${q.name} · ${q.service_name}`,'Remover',()=>once('qr-'+id,async()=>{const{error}=await sb.from('queue').update({status:'desistiu'}).eq('id',id);if(error)return toast(error.message);await admLoad();renderAdmin();toast('Removido da fila')}));break}
    /* Divulgação */
    case'copy-link':{const i=$('#'+el.dataset.for);navigator.clipboard?.writeText(i.value).then(()=>toast('Link copiado'),()=>{i.select();toast('Selecionado. Use Ctrl+C para copiar')});break}
    case'qr-png':qrPng(el.dataset.c,el.dataset.n);break;
    case'qr-print':qrPrint(el.dataset.c);break;
    /* Portfólio */
    case'gal-add':$('#gal-file')?.click();break;
    case'video-play':videoPlay(el);break;
    case'vid-remove':confirmBox('Tirar o vídeo do site?','A seção “Conheça a barbearia” deixa de aparecer. Você pode colocar outro vídeo quando quiser.','Tirar do site',()=>once('vid-del',async()=>{try{await videoSave({video_url:''});toast('Vídeo retirado do site')}catch(e){toast(e.message)}}));break;
    case'gal-toggle':{const g=ADM.gallery.find(x=>x.id===id);once('gt-'+id,async()=>{const{error}=await sb.from('gallery').update({active:!g.active}).eq('id',id);if(error)return toast(error.message);await refreshAll()});break}
    case'gal-edit':galForm(ADM.gallery.find(x=>x.id===id));break;
    case'gal-del':{const g=ADM.gallery.find(x=>x.id===id);confirmBox('Excluir foto?',g.title||'Esta foto sai do site.','Excluir',()=>once('gd-'+id,async()=>{const{error}=await sb.from('gallery').delete().eq('id',id);if(error)return toast(error.message);const m=!DEMO&&String(g.image_url).match(/\/storage\/v1\/object\/public\/galeria\/(.+)$/);if(m)await sb.storage.from('galeria').remove([decodeURIComponent(m[1])]);await refreshAll();toast('Foto excluída')}));break}
    case'gal-open':openLightbox(+el.dataset.i);break;
    case'gal-nav':galStep(+el.dataset.d);break;
    case'gal-cat':galCat=el.dataset.id;renderGallery();break;
    case'acc-tab':ACC.tab=id;accRender();break;
    case'club-join':once('cj',()=>clubJoin(id));break;
    case'club-mine':ACC.tab='clube';break;
    case'club-checkout':once('cc',clubCheckout);break;
    case'club-cancel':clubCancel();break;
    case'acc-back':ACC.step='email';ACC.err='';accRender();break;
    case'acc-resend':accResend();break;
    case'acc-fix':{const i=$('#acc-email');if(i){i.value=el.dataset.e;i.dispatchEvent(new Event('input'));i.focus()}break}
    case'acc-logout':accLogout();break;
    case'acc-book':location.hash='agendar';break;
    case'acc-shop':location.hash='produtos';break;
    case'acc-guest':break;
    case'acc-repeat':accRepeat(id);break;
    case'acc-ics':{const b=accFind(id);if(b)icsFor(b);break}
    case'acc-pix':{const b=accFind(id);if(!b)break;openModal(`<h3>Pagar com Pix</h3><p style="color:var(--muted)">${esc(b.service_name)} · ${brl(b.price)} · cód. ${esc(b.code)}</p><div style="display:grid;place-items:center;margin:16px 0"><div class="qr" style="border:1px solid var(--line)">${b.pix_qr_base64?`<img alt="QR Code Pix" src="data:image/png;base64,${b.pix_qr_base64}">`:''}</div></div><div class="fld"><label for="pix-m">Pix copia e cola</label><div class="code-box"><input class="inp" id="pix-m" readonly value="${esc(b.pix_qr)}"><button class="btn btn-dark btn-sm" data-act="copy-pix-m">Copiar</button></div></div><div class="modal-acts"><button class="btn btn-line" data-act="modal-close">Fechar</button></div>`);break}
    case'acc-cancel':{const b=accFind(id);if(!b)break;confirmBox('Cancelar horário?',`${b.service_name} em ${fmtShort(dOf(b.starts_at))} às ${tOf(b.starts_at)}.${b.pay_status==='pago'?' Como já foi pago, a barbearia faz o estorno do valor.':''}`,'Cancelar horário',async()=>{
      const{data,error}=await sb.rpc('cancel_booking',{p_id:b.id,p_phone:b.phone,p_email:ACC.user.email});
      if(error)return toast('Não foi possível cancelar agora.');
      toast({ok:'Horário cancelado',prazo:`Cancelamento online só ${hTxt(RULES().cancel_hours)}. Fale com a barbearia no WhatsApp.`,nao_cancelavel:'Este horário não pode mais ser cancelado.',nao_encontrado:'Agendamento não encontrado.'}[data]||'Não foi possível cancelar.');
      await accLoad(true);accRender();renderPublic();});break}
    case'quick-svc':quickSvc=id;renderQuick();break;
    case'quick-all':$('#servicos').scrollIntoView({block:'start'});break;
    case'quick-time':stopPoll();bk=freshBk();bk.serviceId=quickSvc;bk.date=el.dataset.d;bk.time=el.dataset.t;bk.step=4;delete BUSY[bk.date];renderWizard();scrollToBook();break;
    case'quick-more':stopPoll();bk=freshBk();bk.serviceId=quickSvc||null;bk.step=quickSvc?(SOLO()?3:2):1;renderWizard();scrollToBook();break;
    case'shop-cat':shopCat=el.dataset.id;renderShop();break;
    case'bag-add':bagSet(id,(BAG[id]||0)+1,el);break;
    case'bag-inc':bagSet(id,(BAG[id]||0)+1);break;
    case'bag-dec':bagSet(id,(BAG[id]||0)-1);break;
    case'bag-rm':bagSet(id,0);break;
    case'bag-open':openBag();break;
    case'bag-close':closeBag();break;
    case'bag-shop':closeBag();$('#produtos').scrollIntoView({behavior:MOTION?'smooth':'auto'});break;
    case'bag-pick':bagPickup=el.dataset.p;$$('#bag .bag-pick .opt').forEach(o=>{const on=o.dataset.p===bagPickup;o.classList.toggle('sel',on);o.setAttribute('aria-pressed',on)});break;
    case'gal-close':closeLightbox();break;
    case'gal-book':closeLightbox();stopPoll();bk=freshBk();if(id&&svcById(id)){bk.serviceId=id;bk.step=2}renderWizard();scrollToBook();break;
    /* WhatsApp */
    case'sim-chip':simSend(el.dataset.t);break;
    case'sim-reset':(async()=>{simLog=[];try{const{data:{session}}=await sb.auth.getSession();await callFn('whatsapp-bot',{test:true,reset:true,phone:'11900000000'},session?.access_token)}catch(_){}renderAdmin()})();break;
    /* Fila (cliente) */
    case'fila-leave':{const sv=filaSaved();if(!sv)break;confirmBox('Sair da fila?','Seu lugar será liberado para o próximo cliente.','Sair da fila',async()=>{await sb.rpc('queue_leave',{p_id:sv.id,p_token:sv.token});filaSave(null);renderFila('Você saiu da fila.')});break}
    case'bk-paid':closeModal();admUpdate(id,{pay_status:'pago'},'Pagamento registrado');break;
    case'bk-done':{closeModal();const b=B();admUpdate(id,{status:'concluido'},b.pay_status==='pago'?'Atendimento concluído':'Concluído. Lembre de registrar o pagamento');break}
    case'bk-cancel':{const b=B();const online=b.pay_status==='pago'&&b.mp_payment_id;confirmBox(online?'Cancelar e estornar?':'Cancelar agendamento?',`${b.client_name} · ${b.service_name} às ${bkTime(b)}.${online?` O valor de ${brl(b.price)} volta para o cliente pelo Mercado Pago.`:''}`,online?'Cancelar e estornar':'Cancelar agendamento',()=>online?admRefund(id):admUpdate(id,{status:'cancelado'},'Agendamento cancelado'));break}
    case'bk-refund':{const b=B();confirmBox('Estornar pagamento?',`${brl(b.price)} volta para ${b.client_name} pelo Mercado Pago.`,'Estornar',()=>admRefund(id));break}
    case'svc-new':svcForm();break;
    case'svc-edit':svcForm(ADM.services.find(s=>s.id===id));break;
    case'svc-toggle':{const s=ADM.services.find(x=>x.id===id);sb.from('services').update({active:!s.active}).eq('id',id).then(({error})=>error?toast(error.message):refreshAll());break}
    case'svc-del':{const s=ADM.services.find(x=>x.id===id);confirmBox('Excluir serviço?',`“${s.name}” sai da tabela de preços. Agendamentos já feitos continuam no histórico.`,'Excluir',async()=>{const{error}=await sb.from('services').delete().eq('id',id);if(error)return toast(error.message);await refreshAll();toast('Serviço excluído')});break}
    case'bar-new':barForm();break;
    case'bar-edit':barForm(ADM.barbers.find(b=>b.id===id));break;
    case'bar-toggle':{const b=ADM.barbers.find(x=>x.id===id);sb.from('barbers').update({active:!b.active}).eq('id',id).then(({error})=>error?toast(error.message):refreshAll());break}
    case'bar-del':{const b=ADM.barbers.find(x=>x.id===id);if(ADM.bookings.some(x=>x.barber_id===id&&x.status==='confirmado'&&bkDate(x)>=ymd(new Date()))){toast('Esse barbeiro tem horários futuros. Pause-o em vez de excluir.');break}confirmBox('Excluir barbeiro?',`${b.name} deixa de aparecer no site.`,'Excluir',async()=>{const{error}=await sb.from('barbers').delete().eq('id',id);if(error)return toast(error.message);await refreshAll();toast('Barbeiro excluído')});break}
    case'pass-toggle':{const i=document.getElementById(el.getAttribute('aria-controls'));if(!i)break;const show=i.type==='password';i.type=show?'text':'password';el.textContent=show?'Ocultar':'Mostrar';el.setAttribute('aria-pressed',show);i.focus();break}
    case'forgot':renderForgot();break;
    case'back-login':renderLogin();break;
    case'demo-fill':$('#adm-email').value=window.JC_DEMO.creds.email;$('#adm-pass').value=window.JC_DEMO.creds.password;$('#login-btn').focus();break;
    case'demo-reset':window.JC_DEMO&&window.JC_DEMO.reset();location.reload();break;
    /* Caixa */
    case'cx-pull':{const b=B();if(!b)break;cx.items=cx.items.filter(i=>!i.booking);cx.booking_id=b.id;cx.barber_id=b.barber_id||'';cx.client_name=b.client_name;cx.phone=b.phone;cx.items.unshift({kind:'service',ref_id:b.service_id||'',name:b.service_name,qty:1,price:Number(b.price),booking:true,club:!!b.subscription_id});renderAdmin();break}
    case'cx-club':cxClubToggle(+el.dataset.k);break;
    /* Clube */
    case'club-view':clubView=el.dataset.v;renderAdmin();break;
    case'plan-new':planForm();break;
    case'plan-edit':planForm(planById(id));break;
    case'plan-del':{const p=planById(id);if(!p)break;confirmBox('Excluir plano?',p.name,'Excluir',()=>once('pd-'+id,async()=>{const{error}=await sb.from('plans').delete().eq('id',id);if(error)return toast(error.message);await refreshAll();toast('Plano excluído')}));break}
    case'sub-new':subNewForm();break;
    case'sub-pay':closeModal();subPayForm(id);break;
    case'sub-edit':subDetail(id);break;
    case'sub-cancel':closeModal();subCancel(id);break;
    case'sub-reopen':closeModal();once('so-'+id,async()=>{const x=subById(id);if(x&&subByPhone(x.phone))return toast('Este celular já tem outra assinatura em aberto.');const{error}=await sb.from('subscriptions').update({status:'pendente',auto_renew:true,canceled_at:null,billing:'balcao',mp_preapproval_id:null,paid_until:null,updated_at:new Date().toISOString()}).eq('id',id);if(error)return toast(error.message);await refreshAll();toast('Assinatura reaberta. Registre o pagamento para ativar.')});break;
    case'sub-plan':once('sp-'+id,async()=>{const pid=$('#sd-plan').value;const{error}=await sb.from('subscriptions').update({plan_id:pid,updated_at:new Date().toISOString()}).eq('id',id);if(error)return toast(error.message);closeModal();await refreshAll();toast('Plano trocado')});break;
    case'cx-unpull':cx.items=cx.items.filter(i=>!i.booking);cx.booking_id='';renderAdmin();break;
    case'cx-add-svc':cxAdd('service',$('#cx-svc').value);break;
    case'cx-add-prod':cxAdd('product',$('#cx-prod').value);break;
    case'cx-qty':{const k=+el.dataset.k,it=cx.items[k];if(!it)break;const n=it.qty+ +el.dataset.d;
      if(it.kind==='product'&&n>+(ADM.products.find(p=>p.id===it.ref_id)?.stock||0)){toast('Estoque insuficiente');break}
      if(n<=0){cx.items.splice(k,1);if(it.booking)cx.booking_id=''}else it.qty=n;renderAdmin();break}
    case'cx-method':cx.method=el.dataset.m;renderAdmin();break;
    case'cx-clear':cx=freshCx(cx.day);renderAdmin();break;
    case'cx-unorder':cx.items=cx.items.filter(i=>!i.order);cx.order_id='';renderAdmin();break;
    case'gr-days':GR.days=+id;grRender(true);break;
    case'gr-reload':grRender(true);break;
    case'mfa-on':mfaStart();break;
    case'mfa-off':mfaOff();break;
    case'mfa-cancel':mfaCancel();break;
    case'sec-others':confirmBox('Sair dos outros aparelhos?','Todos os outros computadores e celulares conectados a esta conta precisarão entrar de novo. Este aparelho continua conectado.','Sair dos outros',async()=>{const{error}=await sb.auth.signOut({scope:'others'});toast(error?'Não foi possível: '+error.message:'Os outros aparelhos foram desconectados')});break;
    case'at-arrive':atPatch(id,{arrived_at:new Date().toISOString()},'Chegada registrada');break;
    case'at-start':{const b=B();atPatch(id,{started_at:new Date().toISOString(),arrived_at:b.arrived_at||new Date().toISOString()},`Atendimento de ${b.client_name.split(' ')[0]} iniciado`);break}
    case'at-noshow':{const b=B();confirmBox('Marcar como falta?',`${b.client_name} não compareceu às ${bkTime(b)}. O horário fica registrado como falta no histórico do cliente.`,'Marcar falta',()=>atPatch(id,{no_show:true,status:'cancelado'},'Falta registrada'));break}
    case'at-undo':atPatch(id,{no_show:false,status:'confirmado'},'Falta desfeita');break;
    case'ord-filter':ordFilter=id;renderAdmin();break;
    case'ord-sep':once('ord'+id,()=>ordStatus(id,'separado','Pedido marcado como separado'));break;
    case'ord-cancel':{const o=ADM.orders.find(x=>x.id===id);confirmBox('Cancelar pedido?',`${o.code} · ${o.client_name}. As unidades voltam para a loja do site.`,'Cancelar pedido',()=>ordStatus(id,'cancelado','Pedido cancelado'));break}
    case'ord-cx':{const o=ADM.orders.find(x=>x.id===id);if(!o)break;
      const miss=o.items.filter(i=>!ADM.products.find(p=>p.id===i.product_id));if(miss.length)toast(`Produto removido do estoque: ${miss.map(i=>i.name).join(', ')}`);
      cx=freshCx(cx.day);cx.order_id=o.id;cx.client_name=o.client_name;cx.phone=o.phone;
      cx.items=o.items.filter(i=>ADM.products.find(p=>p.id===i.product_id)).map(i=>({kind:'product',ref_id:i.product_id,name:i.name,qty:i.qty,price:Number(i.price),order:true}));
      admTab='caixa';renderAdmin();break}
    case'cx-close':once('cx',cxClose);break;
    case'sale-cancel':{const s=ADM.sales.find(x=>x.id===id);confirmBox('Estornar venda?',`${brl(s.total)} de ${s.client_name||'venda avulsa'}. Os produtos voltam para o estoque${s.booking_id?' e o atendimento volta a ficar “a receber”':''}.`,'Estornar venda',async()=>{const{data,error}=await sb.rpc('cancel_sale',{p_id:id});if(error||data!=='ok')return toast(error?error.message:'Esta venda já foi cancelada.');await admLoad();renderAdmin();toast('Venda estornada')});break}
    /* Clientes */
    case'cli-new':cliForm('');break;
    case'cli-edit':cliForm(id);break;
    /* Estoque */
    case'prod-new':prodForm();break;
    case'prod-edit':prodForm(ADM.products.find(p=>p.id===id));break;
    case'prod-in':prodIn(ADM.products.find(p=>p.id===id));break;
    case'prod-online':{const p=ADM.products.find(x=>x.id===id);sb.from('products').update({online:p.online===false}).eq('id',id).then(({error})=>error?toast(error.message):refreshAll());break}
    case'prod-toggle':{const p=ADM.products.find(x=>x.id===id);sb.from('products').update({active:!p.active}).eq('id',id).then(({error})=>error?toast(error.message):refreshAll());break}
    case'prod-del':{const p=ADM.products.find(x=>x.id===id);confirmBox('Excluir produto?',`“${p.name}” sai do estoque, do caixa e da vitrine. Vendas antigas continuam no histórico. Se só quer tirar do site, desligue a chave “No site”.`,'Excluir',async()=>{const{error}=await sb.from('products').delete().eq('id',id);if(error)return toast(error.message);await refreshAll();toast('Produto excluído')});break}
    /* Financeiro */
    case'exp-new':expForm();break;
    case'exp-del':expDel(id);break;
    case'exp-del-go':expDelGo(id,!!el.dataset.all);break;
    case'exp-edit':expForm(ADM.expenses.concat(ADM.pendExp).find(e=>e.id===id));break;
    case'exp-pay':once('ep-'+id,async()=>{const{error}=await sb.from('expenses').update({status:'pago',paid_on:ymd(new Date())}).eq('id',id);if(error)return toast(error.message);await admLoad();renderAdmin();toast('Conta marcada como paga')});break;
    case'fin-view':finView=el.dataset.v;renderAdmin();break;
    case'rep-range':rep.from=el.dataset.a;rep.to=el.dataset.b;repLoad();break;
    case'rep-print':window.print();break;
    case'rep-csv':repCSV();break;
    case'com-pay':{const c=finData(finMonth).com.find(x=>x.b.id===id);if(!c)break;confirmBox('Registrar pagamento de comissão?',`${c.b.name} · ${brl(c.left)} referente a ${monthName(finMonth)}. O valor entra nas despesas de hoje.`,'Registrar pagamento',async()=>{
      const{error}=await sb.from('expenses').insert({day:ymd(new Date()).startsWith(finMonth)?ymd(new Date()):ymd(new Date(+finMonth.slice(0,4),+finMonth.slice(5,7),0)),description:`Comissão ${c.b.name} · ${monthName(finMonth)}`,category:'Comissões',amount:c.left,barber_id:c.b.id});
      if(error)return toast(error.message);await admLoad();renderAdmin();toast('Pagamento de comissão registrado')});break}
    /* Bloqueios */
    case'blk-new':blkForm();break;
    case'blk-del':{const k=ADM.blocks.find(x=>x.id===id);confirmBox('Remover bloqueio?',`${k.reason||'Bloqueio'} · esse horário volta a aparecer no agendamento online.`,'Remover',async()=>{const{error}=await sb.from('blocks').delete().eq('id',id);if(error)return toast(error.message);await refreshAll();toast('Bloqueio removido')});break}
  }
});
// O painel (admin.html) não tem o cabeçalho do site: sem esta checagem, o erro aqui parava o resto do código
const onScroll=()=>{const h=$('#hdr');if(h)h.classList.toggle('scrolled',window.scrollY>8)};window.addEventListener('scroll',onScroll,{passive:true});onScroll();
if($('#menu-btn'))$('#menu-btn').addEventListener('click',()=>{const n=$('#nav');n.classList.toggle('open');$('#menu-btn').setAttribute('aria-expanded',n.classList.contains('open'))});
$$('#nav a').forEach(a=>a.addEventListener('click',()=>$('#nav').classList.remove('open')));

/* ================= Rotas e início ================= */
const QS=new URLSearchParams(location.search),FILA=QS.has('fila');
function applyDeepLink(){
  const b=QS.get('barbeiro'),sv=QS.get('servico');let go=QS.has('agendar');
  if(b&&barberById(b)){bk.barberId=b;go=true}
  if(sv&&svcById(sv)){bk.serviceId=sv;bk.step=2;go=true}
  if(go){renderWizard();if(!location.hash)setTimeout(scrollToBook,60)}
}
function route(){
  if(ADMIN_PAGE){$('#admin').hidden=false;if(!route.done){route.done=true;enterAdmin()}return}
  if(FILA){$('#site').hidden=true;$('#fila-view').hidden=false;renderFila();return}
  // Links antigos para o painel (…/index.html#admin) vão para o endereço novo
  if(location.hash==='#admin'){location.replace(ADMIN_URL_REL);return}
  const acc=location.hash==='#minha-conta';accMode(acc);if(!acc){const t=location.hash&&document.getElementById(location.hash.slice(1));if(t)setTimeout(()=>t.scrollIntoView({block:'start'}),0)}
}
window.addEventListener('hashchange',route);
(async()=>{
  // Painel: só carrega os dados públicos usados pelas telas da equipe, sem montar o site
  if(ADMIN_PAGE){if(READY)try{await loadPublic()}catch(e){}route();return}
  renderWizard();
  if(READY){
    try{await loadPublic();renderPublic();renderWizard();applyDeepLink();accInit().then(()=>{if(!bk.result&&bk.step<5)renderWizard()})}
    catch(e){console.error(e);$('#svc-menu').innerHTML='<p style="color:var(--bad)">Não foi possível carregar os serviços. Recarregue a página.</p>'}
  }else{$('#svc-menu').innerHTML='<p style="color:var(--muted)">Tabela de preços disponível em breve.</p>';$('#quick').hidden=true}
  route();
})();
setInterval(()=>{if(READY&&!ADMIN_PAGE&&!bk.result){for(const k in BUSY)delete BUSY[k];if(bk.step===3)renderWizard()}},90000);
