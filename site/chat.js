/* =====================================================================
   Barbearia Jogador Caro · Assistente (chat)

   - No site (index.html): ajuda o cliente com preços, horários livres de
     verdade, endereço, funcionamento, pagamento, clube, loja, fila, conta
     e cancelamento. Os botões abrem o agendamento já preenchido.
   - No painel (admin.html): ajuda a equipe a achar cada função e mostra
     o resumo do dia.

   Funciona sem IA, dentro do navegador, com os mesmos dados do site.
   Com a IA ligada (Painel → WhatsApp → "Usar IA no chat do site"), as
   perguntas do site que ele não entende vão para a função site-chat.
   Usa as funções e os dados do app.js (carregue este arquivo depois dele).
   ===================================================================== */
(()=>{
if(typeof ADMIN_PAGE==='undefined')return;
if(!ADMIN_PAGE&&typeof FILA!=='undefined'&&FILA)return;

const PAINEL=ADMIN_PAGE;
const KEY='jc-chat-'+(PAINEL?'painel':'site');
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^\w\s/:]/g,' ').replace(/\s+/g,' ').trim();
const has=(t,...ws)=>ws.some(w=>new RegExp('(^|[^a-z0-9])'+w).test(t));
const fmt=s=>esc(s).replace(/\*([^*\n]+)\*/g,'<b>$1</b>');
const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A2.5 2.5 0 0 1 3 13.5"/><path d="M8 8.5h8M8 12h5"/></svg>';

let LOG=[];try{LOG=JSON.parse(sessionStorage.getItem(KEY)||'[]')}catch(e){LOG=[]}
const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(LOG.slice(-40).map(m=>({f:m.f,t:m.t}))))}catch(e){}};
let CHIPS=[],busy=false,ctx={svc:null};

/* ---------------- Interface ---------------- */
const fab=document.createElement('button');
fab.type='button';fab.className='cb-fab';fab.id='cb-fab';fab.setAttribute('aria-expanded','false');fab.setAttribute('aria-controls','cb-panel');
fab.innerHTML=`${ICON}<span>${PAINEL?'Ajuda':'Dúvidas?'}</span>`;
const panel=document.createElement('section');
panel.className='cb-panel';panel.id='cb-panel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Assistente');
panel.innerHTML=`<header class="cb-head"><span class="cb-av" aria-hidden="true">JC</span><div><b>${PAINEL?'Ajuda do painel':'Assistente Jogador Caro'}</b><small>${PAINEL?'Como fazer cada coisa no painel':'Responde na hora, a qualquer hora'}</small></div><button type="button" class="cb-x" data-cb="close" aria-label="Fechar o assistente">×</button></header>
<div class="cb-log" id="cb-log" aria-live="polite"></div>
<div class="cb-chips" id="cb-chips"></div>
<form class="cb-in" id="cb-form"><input id="cb-txt" placeholder="${PAINEL?'Ex.: como lanço uma despesa?':'Escreva sua dúvida'}" maxlength="500" autocomplete="off" aria-label="Sua mensagem"><button type="submit" class="cb-send" aria-label="Enviar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button></form>`;
document.body.append(fab,panel);

function render(){
  const L=$('#cb-log',panel);
  L.innerHTML=LOG.map((m,i)=>`<div class="cb-msg ${m.f}">${fmt(m.t)}</div>${m.acts&&m.acts.length?`<div class="cb-acts">${m.acts.map((a,j)=>`<button type="button" class="${a.main?'main':''}" data-cb="act" data-i="${i}" data-j="${j}">${esc(a.l)}</button>`).join('')}</div>`:''}`).join('')+(busy?'<div class="cb-msg bot cb-typing" aria-label="Digitando"><i></i><i></i><i></i></div>':'');
  $('#cb-chips',panel).innerHTML=CHIPS.map(c=>`<button type="button" data-cb="chip">${esc(c)}</button>`).join('');
  L.scrollTop=L.scrollHeight;
}
function open(){
  if(!LOG.length)greet();else if(!CHIPS.length)CHIPS=baseChips();
  panel.hidden=false;fab.setAttribute('aria-expanded','true');document.body.classList.add('cb-open');render();
  setTimeout(()=>{if(!matchMedia('(pointer:coarse)').matches)$('#cb-txt',panel).focus()},30);
}
function close(){panel.hidden=true;fab.setAttribute('aria-expanded','false');document.body.classList.remove('cb-open');fab.focus({preventScroll:true})}
fab.addEventListener('click',()=>panel.hidden?open():close());
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden&&$('#modal').hidden)close()});
panel.addEventListener('click',e=>{
  const b=e.target.closest('[data-cb]');if(!b)return;
  if(b.dataset.cb==='close')return close();
  if(b.dataset.cb==='chip')return send(b.textContent);
  if(b.dataset.cb==='act'){const a=LOG[+b.dataset.i]?.acts?.[+b.dataset.j];if(a&&a.fn)a.fn()}
});
$('#cb-form',panel).addEventListener('submit',e=>{e.preventDefault();const i=$('#cb-txt',panel),t=i.value.trim();if(!t)return;i.value='';send(t)});

function bot(t,acts,chips){LOG.push({f:'bot',t,acts:acts||[]});CHIPS=chips||baseChips();save()}
async function send(text){
  if(busy)return;
  LOG.push({f:'me',t:String(text).slice(0,500)});busy=true;CHIPS=[];render();
  try{
    const r=await (PAINEL?answerPainel:answerSite)(text);
    await new Promise(r=>setTimeout(r,250));
    bot(r.t,r.acts,r.chips);
  }catch(e){console.error(e);bot('Tive um problema para responder agora. Tente de novo em instantes.',waAct())}
  busy=false;render();
}

/* ---------------- Datas e horários ditos em português ---------------- */
const WDN=['domingo','segunda','terca','quarta','quinta','sexta','sabado'];
function parseDay(t){
  const hoje=new Date();
  if(/depois de amanha/.test(t))return ymd(addDays(hoje,2));
  if(/\bamanha\b/.test(t))return ymd(addDays(hoje,1));
  if(/\bhoje\b|\bagora\b/.test(t))return ymd(hoje);
  const m=t.match(/\b(\d{1,2})\/(\d{1,2})\b/);
  if(m&&+m[2]>=1&&+m[2]<=12&&+m[1]>=1&&+m[1]<=31){let d=new Date(hoje.getFullYear(),+m[2]-1,+m[1]);if(d<new Date(hoje.getFullYear(),hoje.getMonth(),hoje.getDate()))d=new Date(hoje.getFullYear()+1,+m[2]-1,+m[1]);return ymd(d)}
  for(let i=0;i<7;i++){const w=WDN[i];if(new RegExp('\\b('+w+(i===0||i===6?'|'+w.slice(0,3):'')+')\\b').test(t)){const diff=(i-hoje.getDay()+7)%7;return ymd(addDays(hoje,diff))}}
  return null;
}
function parseHour(t){
  let m=t.match(/\b(\d{1,2})\s*(?:h|:)\s*(\d{2})?\b/)||t.match(/\bas (\d{1,2})\b/);
  if(!m)return null;let h=+m[1],mi=+(m[2]||0);
  if(h>=1&&h<=8&&/tarde|noite/.test(t))h+=12;
  return h>=6&&h<=23&&mi<60?h*60+mi:null;
}
const periodOf=t=>/\bmanha\b/.test(t)?[0,720]:/\btarde\b/.test(t)?[720,1080]:/\bnoite\b/.test(t)?[1080,1440]:null;

/* ---------------- Site do cliente ---------------- */
const wa=msg=>SETTINGS.whatsapp?`https://wa.me/55${digits(SETTINGS.whatsapp)}${msg?'?text='+encodeURIComponent(msg):''}`:null;
const waAct=msg=>wa(msg)?[{l:'Falar no WhatsApp',fn:()=>window.open(wa(msg),'_blank','noopener')}]:[];
const go=hash=>()=>{if(PAINEL)return;if(location.hash==='#'+hash)document.getElementById(hash)?.scrollIntoView({block:'start'});else location.hash=hash;if(matchMedia('(max-width:640px)').matches)close()};
const baseChips=()=>PAINEL?['Resumo de hoje','Fazer um encaixe','Fechar uma comanda','Lançar despesa','Dar folga para um barbeiro','Mudar preço de um serviço','Cobrar assinante atrasado']
  :['Agendar horário','Horários livres hoje','Preços','Endereço e horário',...(PLANS.length?['Clube de assinatura']:[]),'Cancelar ou remarcar','Falar com a barbearia'];
function greet(){
  if(PAINEL)bot(`Olá! Sou a ajuda do painel. Pergunte como fazer algo, por exemplo “como lanço uma despesa?”, ou peça o *resumo de hoje*.`);
  else bot('Olá! Sou o assistente da Barbearia Jogador Caro. Mostro preços e horários livres, agendo para você em poucos toques e tiro dúvidas sobre o site. Como posso ajudar?');
}
function matchService(t){
  let best=null,score=0;
  for(const s of SERVICES){
    const toks=norm(s.name).split(' ').filter(w=>w.length>=4&&!['com','para'].includes(w));
    const n=toks.filter(w=>t.includes(w)||(w.length>5&&t.includes(w.slice(0,5)))).length;
    const sc=n/Math.max(1,toks.length)+n;
    if(n&&sc>score){score=sc;best=s}
  }
  return best;
}
const matchBarber=t=>BARBERS.find(b=>{const f=norm(b.name).split(' ')[0];return f.length>=3&&new RegExp('\\b'+f+'\\b').test(t)})||null;
const defaultSvc=()=>(ctx.svc&&svcById(ctx.svc.id))||SERVICES.find(s=>!s.featured&&/corte/i.test(s.name))||SERVICES[0];
const whenTxt=ds=>{const i=Math.round((parseYmd(ds)-parseYmd(ymd(new Date())))/864e5);return i===0?'hoje':i===1?'amanhã':`em ${WD[parseYmd(ds).getDay()].toLowerCase()}, ${fmtShort(ds)}`};
const dayName=ds=>{const i=Math.round((parseYmd(ds)-parseYmd(ymd(new Date())))/864e5);return i===0?'Hoje':i===1?'Amanhã':`${WDS[parseYmd(ds).getDay()]} ${fmtShort(ds)}`};

function openBooking(svc,ds,t,barber){
  if(document.body.classList.contains('acct'))location.hash='agendar';
  stopPoll();bk=freshBk();bk.serviceId=svc.id;if(barber)bk.barberId=barber.id;
  if(ds){bk.date=ds;bk.time=fromMin(t);bk.step=4;delete BUSY[ds]}else bk.step=(SOLO()||barber)?3:2;
  renderWizard();setTimeout(scrollToBook,60);
  if(matchMedia('(max-width:640px)').matches)close();
}
async function findSlots(svc,q){
  const out=[],days=q.date?[q.date]:Array.from({length:14},(_,i)=>ymd(addDays(new Date(),i)));
  for(const ds of days){
    if(!hoursOf(ds))continue;
    if(ds>ymd(addDays(new Date(),+RULES().max_days_ahead||60)))break;
    try{await loadBusy(ds)}catch(e){break}
    let list=slots(ds,q.barber?q.barber.id:'any',svc.duration).filter(x=>x.ok);
    if(q.period)list=list.filter(x=>x.t>=q.period[0]&&x.t<q.period[1]);
    if(q.time!=null)list.sort((a,b)=>Math.abs(a.t-q.time)-Math.abs(b.t-q.time));
    list.slice(0,q.date?6:3).forEach(x=>out.push({ds,t:x.t}));
    if(out.length>=6||(!q.date&&out.length>=5))break;
  }
  if(q.time!=null&&q.date)out.sort((a,b)=>a.t-b.t);
  return out.slice(0,6);
}
async function booking(t,svc){
  if(!READY||!SERVICES.length)return{t:'O agendamento online ainda não está disponível. Fale com a barbearia pelo WhatsApp.',acts:waAct('Olá! Quero agendar um horário.')};
  svc=svc||defaultSvc();ctx.svc=svc;
  const q={date:parseDay(t),time:parseHour(t),period:periodOf(t),barber:matchBarber(t)};
  if(q.date&&!hoursOf(q.date))return{t:`A barbearia não abre ${whenTxt(q.date)}. Quer ver os próximos horários livres?`,acts:[{l:'Ver próximos horários',main:true,fn:()=>send('horários livres para '+svc.name)}],chips:['Endereço e horário','Preços']};
  let found=await findSlots(svc,q),moved=false;
  if(!found.length&&q.date){const nx=await findSlots(svc,{...q,date:null,time:null});if(nx.length){found=nx;moved=true}}
  const head=`*${svc.name}* · ${brl(svc.price)} · ${svc.duration} min${q.barber?` · com ${q.barber.name.split(' ')[0]}`:''}`;
  const others=SERVICES.filter(s=>s.id!==svc.id).slice(0,4).map(s=>'Horários para '+s.name);
  if(!found.length)return{t:`${head}\n\nNão encontrei horário livre${q.date?' '+whenTxt(q.date):' nos próximos dias'}${q.period?' nesse período':''}. Veja outros dias na agenda ou fale com a barbearia.`,acts:[{l:'Abrir a agenda',main:true,fn:()=>openBooking(svc,null,null,q.barber)},...waAct('Olá! Procuro um horário para '+svc.name+'.')],chips:['Horários livres amanhã',...others.slice(0,3)]};
  const exact=!moved&&q.time!=null&&q.date&&found.some(x=>x.t===q.time);
  const intro=moved?`Não tem mais vaga ${whenTxt(q.date)}${q.period?' nesse período':''}. Os próximos livres são:`:q.time!=null&&q.date?(exact?`Tem vaga às ${fromMin(q.time)}! Toque para reservar:`:`Às ${fromMin(q.time)} não tem vaga. Os mais próximos são:`):'Horários livres. Toque em um para reservar:';
  return{t:`${head}\n\n${intro}`,acts:[...found.map((x,i)=>({l:`${dayName(x.ds)} · ${fromMin(x.t)}`,main:exact&&x.t===q.time&&x.ds===q.date,fn:()=>openBooking(svc,x.ds,x.t,q.barber)})),{l:'Ver todos os horários',fn:()=>openBooking(svc,null,null,q.barber)}],chips:[...others.slice(0,3),'Como pagar?']};
}
function priceList(svc){
  if(!SERVICES.length)return{t:'A tabela de preços estará disponível em breve. Fale com a barbearia pelo WhatsApp.',acts:waAct()};
  if(svc){ctx.svc=svc;return{t:`*${svc.name}*: ${brl(svc.price)} · ${svc.duration} min${svc.description?`\n${svc.description}`:''}`,acts:[{l:'Ver horários livres',main:true,fn:()=>send('horários livres para '+svc.name)},{l:'Agendar '+svc.name,fn:()=>openBooking(svc)}],chips:['Outros preços','Como pagar?',...(PLANS.length?['Clube de assinatura']:[])]}}
  return{t:'*Serviços e preços*\n'+SERVICES.map(s=>`• ${s.name}: ${brl(s.price)} (${s.duration} min)`).join('\n'),acts:[{l:'Agendar horário',main:true,fn:go('agendar')},{l:'Ver a seção de serviços',fn:go('servicos')}],chips:SERVICES.slice(0,4).map(s=>'Horários para '+s.name)};
}
function hoursText(){
  const td=new Date().getDay(),RU=RULES();
  return [1,2,3,4,5,6,0].map(d=>{const h=SETTINGS.hours?.[String(d)],p=RU.breaks?.[String(d)];return `${d===td?'▸ ':'• '}${WD[d]}: ${h?`${h[0]} às ${h[1]}${Array.isArray(p)?` (pausa ${p[0]}–${p[1]})`:''}`:'fechado'}`}).join('\n');
}
function liveLine(){const el=$('#live-status');return el&&!el.hidden&&el.textContent.trim()?el.textContent.trim()+'\n\n':''}

async function answerSite(raw){
  const t=norm(raw),svc=matchService(t),RU=RULES();
  const bookWords=has(t,'agend','marc','reserv','vaga','livre','disponiv','horarios? (livre|para|pra)','tem horario','encaix');
  if(!t)return{t:'Pode escrever sua dúvida.'};
  if(t.length<30&&has(t,'obrigad','valeu','vlw','brigad','perfeito','beleza','show','otimo')&&!bookWords)return{t:'Por nada! Se precisar de mais alguma coisa, é só chamar.'};
  if(has(t,'atendente','humano','pessoa','falar com','whats','zap','telefone','ligar','contato')&&!bookWords)
    return{t:SETTINGS.whatsapp?`Fale direto com a barbearia pelo WhatsApp: *${maskPhone(SETTINGS.whatsapp)}*.`:'O contato da barbearia está no fim da página.',acts:waAct('Olá! Vim pelo site.'),chips:['Endereço e horário','Agendar horário']};
  if(has(t,'cancel','desmarc','remarc','adiar','mudar (o |meu )?horario','trocar (o |meu )?horario','nao vou poder','nao posso ir'))
    return{t:`Para cancelar ou remarcar: toque em *Entrar* no menu, entre com seu e-mail (enviamos um código de 6 números) e abra *Próximos horários*. Dá para cancelar *${hTxt(RU.cancel_hours)}*. Para remarcar, cancele e agende de novo.\n\nSe pagou online e cancelar no prazo, o valor é devolvido. Fora do prazo, fale com a barbearia.`,acts:[{l:'Entrar na minha conta',main:true,fn:go('minha-conta')},...waAct('Olá! Preciso remarcar meu horário.')],chips:['Agendar horário','Falar com a barbearia']};
  if(has(t,'clube','plano','assinat','mensalidade','mensal'))
    return PLANS.length?{t:'*Clube de assinatura*\n'+PLANS.map(p=>`• ${p.name}: ${brl(p.price)}/mês · ${p.uses_per_month?`${p.uses_per_month} atendimentos por mês`:'atendimentos ilimitados'}${(p.service_names||[]).length?` · ${joinPt(p.service_names)}`:''}${+p.product_discount?` · ${+p.product_discount}% off nos produtos`:''}`).join('\n')+'\n\nAssinante em dia agenda pelo site escolhendo *Usar meu plano*, sem pagar na hora.',acts:[{l:'Ver os planos',main:true,fn:go('clube')}],chips:['Como funciona a conta?','Agendar horário']}
      :{t:'A barbearia ainda não tem clube de assinatura no site. Pergunte pelo WhatsApp.',acts:waAct('Olá! Vocês têm plano mensal?')};
  if(has(t,'loja','produto','pomada','cera','gel','shampoo','oleo','balm','minoxidil','comprar','sacola','pedido'))
    return LOJA()?{t:'*Loja*: '+PRODUCTS.slice(0,6).map(p=>`${p.name} (${brl(p.price)})`).join(', ')+(PRODUCTS.length>6?` e mais ${PRODUCTS.length-6}.`:'.')+'\n\nColoque na sacola, faça o pedido e retire na barbearia, na hora ou no seu próximo horário. O pagamento é na retirada.',acts:[{l:'Ver a loja',main:true,fn:go('produtos')}],chips:['Endereço e horário','Agendar horário']}
      :{t:'Os produtos estão à venda na própria barbearia. Pergunte pelo WhatsApp o que tem disponível.',acts:waAct('Olá! Quais produtos vocês têm?')};
  if(has(t,'fila','sem horario','sem agendar','sem marcar','ordem de chegada','chegar ai'))
    return{t:'Chegou sem horário? Leia o QR Code da entrada ou toque abaixo para entrar na *fila pelo celular*. Avisamos quando for a sua vez. Se preferir garantir o horário, agende online.',acts:[{l:'Entrar na fila',fn:()=>{location.href='index.html?fila'+(DEMO_QS?'&demo':'')}},{l:'Agendar horário',main:true,fn:go('agendar')}]};
  if(has(t,'conta','login','entrar','codigo','senha','cadastr','meus horarios','historico','meus dados'))
    return{t:'Não precisa de senha: toque em *Entrar* no menu, digite seu e-mail e o código de 6 números que enviamos. Na sua conta você vê os próximos horários (Pix, agenda do celular, cancelar), o histórico com *Repetir este corte*, os pedidos da loja e o clube.',acts:[{l:'Entrar',main:true,fn:go('minha-conta')}],chips:['Cancelar ou remarcar','Agendar horário']};
  if(has(t,'endereco','onde fica','onde voces','onde e','localiza','como chego','como chegar','mapa','rua','estaciona'))
    return{t:`📍 *${SETTINGS.address||'Endereço em breve'}*\n\n${liveLine()}${hoursText()}`,acts:SETTINGS.address?[{l:'Abrir no mapa',main:true,fn:()=>window.open('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(SETTINGS.address),'_blank','noopener')},...waAct()]:waAct(),chips:['Agendar horário','Horários livres hoje']};
  if(!bookWords&&has(t,'abre','fecha','funciona','aberto','expediente','domingo','feriado','que horas'))
    return{t:`${liveLine()}*Horário de funcionamento*\n${hoursText()}`,acts:[{l:'Ver horários livres',main:true,fn:()=>send('horários livres hoje')}],chips:['Endereço e horário','Agendar horário']};
  if(has(t,'pag','pix','cartao','credito','debito','parcel','dinheiro','sinal'))
    return{t:`No agendamento online você paga por *Pix* (QR Code na hora) ou *cartão* de crédito ou débito, pelo Mercado Pago. No crédito, ${instTxt()}.`,acts:[{l:'Agendar horário',main:true,fn:go('agendar')}],chips:['Preços','Cancelar ou remarcar']};
  if(has(t,'barbeiro','equipe','profission','quem corta','quem atende'))
    return{t:BARBERS.length===1?`O atendimento é exclusivo com *${BARBERS[0].name}*${BARBERS[0].role?`, ${BARBERS[0].role}`:''}.`:'*Equipe*\n'+BARBERS.map(b=>`• ${b.name}${b.role?` · ${b.role}`:''}`).join('\n'),acts:BARBERS.slice(0,4).map(b=>({l:'Agendar com '+b.name.split(' ')[0],fn:()=>openBooking(defaultSvc(),null,null,b)})),chips:['Preços','Horários livres hoje']};
  if(bookWords||(svc&&(parseDay(t)||parseHour(t)!=null))||parseDay(t)&&t.split(' ').length<=4)return booking(t,svc);
  if(svc||has(t,'preco','quanto','valor','custa','tabela','servico','cardapio'))return priceList(has(t,'outros precos')?null:svc);
  if(t.split(' ').length<=4&&has(t,'oi','ola','bom dia','boa tarde','boa noite','e ai','opa','eae','hey'))return{t:'Olá! Como posso ajudar? Toque em uma opção abaixo ou escreva sua dúvida.'};
  // Fora do roteiro: tenta a IA (se ligada no painel)
  if(READY&&!DEMO){
    try{const r=await callFn('site-chat',{text:raw,history:LOG.slice(-8,-1).map(m=>({role:m.f==='me'?'user':'assistant',text:m.t}))});
      if(r&&r.reply)return{t:r.reply,acts:waAct()}}catch(e){}
  }
  return{t:'Não entendi bem. Eu sei ajudar com preços, horários livres, agendamento, endereço, pagamento, clube, loja e a sua conta. Escolha uma opção abaixo ou fale com a barbearia.',acts:waAct('Olá! Vim pelo site e tenho uma dúvida.')};
}

/* ---------------- Painel da equipe ---------------- */
const TAB_NAME={atendimento:'Atendimento',painel:'Painel',graficos:'Gráficos',agenda:'Agenda',caixa:'Caixa',pedidos:'Pedidos da loja',clientes:'Clientes',clube:'Clube',estoque:'Estoque',financeiro:'Financeiro',bloqueios:'Folgas e bloqueios',servicos:'Serviços',portfolio:'Portfólio',equipe:'Equipe',divulgacao:'Link e QR Code',whatsapp:'WhatsApp',config:'Configurações',seguranca:'Segurança'};
function openTab(k){
  const b=document.querySelector(`.side [data-act="adm-tab"][data-tab="${k}"]`);
  if(!b){bot('Entre no painel primeiro, com seu e-mail e senha de administrador. Depois toque de novo no botão.');render();return}
  b.click();window.scrollTo({top:0});if(matchMedia('(max-width:900px)').matches)close();
}
const tabAct=(k,main=true)=>({l:'Abrir '+TAB_NAME[k],main,fn:()=>openTab(k)});
const KB=[
  [['retorno'],'tab:agenda','Na *Agenda*, abra o atendimento e use *Agendar retorno*. O retorno tem data própria e fica ligado ao atendimento original.'],
  [['estorn','reembols','devolver (o )?dinheiro','devolver (o )?pagamento'],'tab:agenda','Abra na *Agenda* o horário pago online e toque em *Estornar*. O valor volta ao cliente pelo Mercado Pago e o horário é cancelado.'],
  [['encaix','fila de espera'],'tab:agenda','Em *Agenda*, use *Encaixe*. O encaixe pode ocupar um intervalo livre ou o mesmo horário de outro cliente. Quem está na *Fila de espera* (coluna ao lado da agenda) também pode ser encaixado direto dali.'],
  [['novo agendamento','agendar (um |o )?cliente','marcar (um |o )?cliente','marcar horario','agendamento manual','agendar'],'tab:agenda','Em *Agenda*, toque em *Novo agendamento*: serviço, profissional, data, horário, nome e celular do cliente. O horário some na hora do site e do WhatsApp, sem risco de marcar duas vezes.'],
  [['chegou','iniciar','cadeira','concluir','faltou','falta','atrasad(o|a) (o )?cliente','proximo cliente'],'tab:atendimento','Em *Atendimento*, a lista do dia segue *Chegou → Iniciar → Concluir e cobrar*. Se o cliente não veio, marque *Faltou*. O cartão do alto mostra quem está na cadeira ou o próximo, com as preferências da ficha.'],
  [['fila','qr da entrada','chegou sem horario','atender'],'tab:atendimento','Quem chega sem horário entra na fila pelo QR Code da entrada. A fila aparece em *Atendimento*; toque em *Atender* para chamar o próximo, e o cliente recebe o aviso no WhatsApp. O cartaz com o QR Code fica em *Link e QR Code*.'],
  [['caixa','comanda','vend','cobrar','pdv','troco','pelo plano'],'tab:caixa','Em *Caixa*, abra uma *Nova comanda*, inclua serviços e produtos e toque em *Fechar comanda*, escolhendo a forma de pagamento. Para assinante, o serviço do plano aparece com o botão *Pelo plano* (sai por R$ 0) e o desconto nos produtos entra sozinho.'],
  [['estoque','repor','reposicao','entrada de produto','chegou mercadoria','novo produto','produto acabando','acabando'],'tab:estoque','Em *Estoque*, use *Entrada de estoque* quando chegar mercadoria e *Novo produto* para cadastrar. A aba mostra em número quantos produtos estão abaixo do mínimo.'],
  [['pedido','retirada','loja'],'tab:pedidos','Os pedidos do site chegam em *Pedidos da loja*. Marque *Separado* quando estiver pronto e cobre no *Caixa* na retirada. As unidades já ficam reservadas.'],
  [['ficha','preferenc','aniversar','buscar cliente','novo cliente','clientes?'],'tab:clientes','Em *Clientes*, busque pelo nome ou celular e abra a *Ficha*: preferências de corte, histórico e contatos. *Novo cliente* cadastra quem ainda não agendou.'],
  [['clube','assinante','assinatura','plano','mensalidade','inadimpl','cobrar assinante'],'tab:clube','Em *Clube* você vê os assinantes ativos, os atrasados e quem renova em 7 dias. *Receber mensalidade* registra um pagamento no balcão, e o botão de cobrança envia o lembrete pelo WhatsApp. *Novo plano* cria ou altera planos.'],
  [['despesa','conta a pagar','contas a pagar','financeiro','aluguel','comiss','lucro'],'tab:financeiro','Em *Financeiro*, use *Lançar despesa* (aluguel, produtos, contas...). Ali também ficam as *Comissões da equipe*, o *Relatório por período* (com *Exportar CSV*) e o resumo do mês.'],
  [['grafico','relatorio','faturamento','receita','ticket','movimento','horario mais cheio'],'tab:graficos','Em *Gráficos*, escolha 7, 30 ou 90 dias ou 12 meses, sempre comparando com o período anterior: receita × despesas, atendimentos, horários mais movimentados, serviços que mais faturam, formas de pagamento e mais.'],
  [['dar folga','folga','bloque','ferias','feriado','fechar o dia','nao vou trabalhar','dia de folga'],'tab:bloqueios','Em *Folgas e bloqueios*, toque em *Novo bloqueio*: escolha o barbeiro (ou a barbearia toda), o dia e o horário. O site e o WhatsApp deixam de oferecer esses horários na hora.'],
  [['pausa','almoco','horario de funcionamento','abrir mais cedo','fechar mais tarde','funcionamento'],'tab:config','Em *Configurações* ficam o *Horário de funcionamento* de cada dia e as pausas, como o almoço. O site e o WhatsApp seguem a mudança na hora.'],
  [['regra','antecedencia','prazo de cancel','parcel','cancelamento','endereco','instagram','contato da barbearia'],'tab:config','Em *Configurações*, a parte *Barbearia e administrador* tem contato, endereço e Instagram. A parte *Para o cliente* tem as regras: antecedência mínima, até quantos dias dá para agendar, prazo de cancelamento e parcelamento. Uma prévia mostra como o cliente vê.'],
  [['preco','valor','duracao','servico','mudar preco'],'tab:servicos','Em *Serviços*, toque em *Editar* no serviço para mudar nome, preço, duração ou descrição, ou em *Novo serviço* para criar um. O site atualiza sozinho.'],
  [['video','youtube','filme','conheca a barbearia'],'tab:portfolio','Em *Portfólio*, no quadro *Vídeo do site*, cole um link do YouTube ou envie um arquivo de vídeo (MP4 de até 50 MB), escreva o título e toque em *Salvar vídeo*. Ele aparece no site na seção “Conheça a barbearia”. *Tirar do site* esconde a seção.'],
  [['portfolio','foto','galeria'],'tab:portfolio','Em *Portfólio*, use *Enviar fotos*. Cada foto pode ter um título e ser ligada a um serviço; elas aparecem no site do cliente.'],
  [['equipe','barbeiro','profissional','funcionario','contrat','avisos'],'tab:equipe','Em *Equipe*, *Novo profissional* cadastra um barbeiro. Em *Editar* ficam o WhatsApp e o e-mail de cada um, que recebem os avisos de agendamento e cancelamento.'],
  [['qr','link','divulg','cartaz','imprimir'],'tab:divulgacao','Em *Link e QR Code* ficam o seu link de agendamento e o QR Code da fila na entrada, com *Imprimir cartaz* e *Baixar imagem*.'],
  [['chat do site','assistente','ia no chat','inteligencia artificial'],'tab:whatsapp','Este assistente também aparece no site do cliente, com preços, horários livres e agendamento em poucos toques, mesmo sem IA. Em *WhatsApp*, a opção *Usar IA no chat do site* responde também as perguntas fora do roteiro, com limite de perguntas por dia.'],
  [['whatsapp','robo','lembrete','mensagem automatica','bot','simulador'],'tab:whatsapp','Em *WhatsApp* você liga o *Atendimento automático* e a IA opcional e testa tudo no *Simulador de conversa*. O lembrete enviado antes do horário pede a confirmação de presença.'],
  [['senha','seguranca','duas etapas','2fa','outros aparelhos','sair da conta'],'tab:seguranca','Em *Segurança* você troca a senha, ativa a *Verificação em duas etapas* e pode *Sair dos outros aparelhos*.'],
  [['demonstra','recomecar','zerar','apagar teste'],null,'Na demonstração, abra o atalho *ZERAR-DEMO.html* (ou o endereço com ?demo&zerar) para apagar tudo o que foi testado e voltar aos dados de exemplo.'],
];
function summary(){
  if(typeof admUser==='undefined'||!admUser)return{t:'Entre no painel para eu mostrar o resumo de hoje.'};
  const today=ymd(new Date()),now=nowStamp();
  const day=ADM.bookings.filter(b=>bkDate(b)===today&&b.status!=='cancelado');
  const done=day.filter(b=>b.status==='concluido').length,miss=day.filter(b=>b.status==='faltou').length;
  const next=day.filter(b=>b.status==='confirmado'&&String(b.starts_at).slice(0,16)>=now.slice(0,16)).sort((a,b)=>a.starts_at<b.starts_at?-1:1)[0];
  const fila=(ADM.queue||[]).filter(x=>x.status==='aguardando').length;
  const low=(ADM.products||[]).filter(p=>p.active&&+p.stock<=+p.min_stock);
  const novos=(ADM.orders||[]).filter(o=>o.status==='novo').length;
  const late=(ADM.subs||[]).filter(x=>['atrasada','inadimplente'].includes(clubState(x))).length;
  const L=[`*Hoje, ${fmtShort(today)}*`,`• ${day.length} agendamento${day.length===1?'':'s'}${done?` · ${done} concluído${done>1?'s':''}`:''}${miss?` · ${miss} falta${miss>1?'s':''}`:''}`];
  L.push(next?`• Próximo: *${bkTime(next)}* · ${next.client_name} · ${next.service_name}`:'• Nenhum cliente confirmado para o resto do dia');
  if(fila)L.push(`• ${fila} pessoa${fila>1?'s':''} na fila`);
  if(novos)L.push(`• ${novos} pedido${novos>1?'s':''} novo${novos>1?'s':''} da loja`);
  if(low.length)L.push(`• Estoque baixo: ${low.slice(0,3).map(p=>p.name).join(', ')}${low.length>3?` e mais ${low.length-3}`:''}`);
  if(late)L.push(`• ${late} assinante${late>1?'s':''} com pagamento atrasado`);
  const acts=[tabAct('atendimento'),tabAct('agenda',false)];
  if(novos)acts.push(tabAct('pedidos',false));if(low.length)acts.push(tabAct('estoque',false));if(late)acts.push(tabAct('clube',false));
  return{t:L.join('\n'),acts};
}
async function answerPainel(raw){
  const t=norm(raw);
  if(has(t,'resumo','como esta o dia','movimento de hoje')||(t.split(' ').length<=4&&has(t,'hoje')))return summary();
  if(t.length<30&&has(t,'obrigad','valeu','vlw','perfeito','beleza'))return{t:'Por nada! Bom trabalho.'};
  if(t.split(' ').length<=3&&has(t,'oi','ola','bom dia','boa tarde','boa noite','e ai'))return{t:'Olá! Pergunte como fazer algo no painel ou escolha uma opção abaixo.'};
  let best=null,score=0;
  for(const e of KB){const n=e[0].filter(k=>has(t,k)).reduce((a,k)=>a+k.length,0);if(n>score){score=n;best=e}}
  if(best){const k=best[1]&&best[1].slice(4);return{t:best[2],acts:k?[tabAct(k)]:[]}}
  return{t:'Não achei essa função. Tente com outras palavras, como “encaixe”, “comanda”, “despesa”, “folga”, “estoque”, “assinante” ou “QR Code”. O passo a passo completo está no LEIA-ME.md.'};
}
})();
