'use strict';
const english=document.documentElement.lang==='en';
const tr=(ru,en)=>english?en:ru;
const languageLink=document.querySelector('.lang');
const alternate=languageLink.getAttribute('href');
function linkSection(){
  const section=location.hash.slice(1);
  languageLink.href=alternate+(document.getElementById(section)?location.hash:'');
}
window.addEventListener('hashchange',linkSection);
linkSection();
const byId=id=>document.getElementById(id);
const menu=document.querySelector('.menu'), nav=byId('nav');
function setMenu(open){
  nav.classList.toggle('on',open);
  menu.setAttribute('aria-expanded',String(open));
  menu.textContent=open?tr('Закрыть', 'Close'):tr('Меню', 'Menu');
}
menu.addEventListener('click',()=>setMenu(!nav.classList.contains('on')));
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('on')){setMenu(false);menu.focus()}});
const compact=window.matchMedia('(max-width:1000px)');
compact.addEventListener?.('change',()=>setMenu(false));
document.addEventListener('focusin',e=>{
  if(nav.classList.contains('on')&&!nav.contains(e.target)&&e.target!==menu)setMenu(false);
});
const links=Array.from(nav.querySelectorAll('a[href^="#"]'));
let activeLink;
function update(){
  const item=links.filter(a=>document.querySelector(a.hash).getBoundingClientRect().top<=145).at(-1);
  if(item===activeLink)return;
  activeLink=item;
  links.forEach(a=>{
    a.classList.toggle('active',a===item);
    if(a===item)a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
window.addEventListener('scroll',update,{passive:true});
update();
function bindGroup(id,handler){
  const btns=Array.from(byId(id).querySelectorAll('button'));
  const select=n=>{btns.forEach((b,j)=>b.setAttribute('aria-pressed',String(n===j)));handler(n)};
  btns.forEach((b,j)=>b.addEventListener('click',()=>select(j)));
  return select;
}
function download(name,text){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff',text],{type:'text/plain;charset=utf-8'}));
  a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function display(box,status,code,title,reason,detail){
  const el=byId(box);
  el.dataset.status=status;
  [code,title,reason,detail].forEach((value,i)=>el.children[i].textContent=value);
}
function checklist(file,title,items){
  const checks=byId('checks');checks.replaceChildren();
  const inputs=items.map(text=>{
    const label=document.createElement('label'),input=document.createElement('input');
    input.type='checkbox';label.append(input,document.createTextNode(text));checks.append(label);return input;
  });
  const count=()=>byId('count').textContent=tr('Готово ', 'Completed ')+inputs.filter(b=>b.checked).length+tr(' из ', ' of ')+items.length;
  count();checks.onchange=count;
  byId('save').onclick=()=>download(file,title+'\n\n'+items.map((s,i)=>(inputs[i].checked?'[x] ':'[ ] ')+s).join('\n')+'\n');
}

let centre=0,claim=0;
const issuers=[
 [tr('Яхтенный клуб', 'Yacht club'),tr('Членство подтверждено', 'Membership confirmed'),tr('Клуб подтверждает, что клиент состоит в нём. Сервис отдельно проверяет поручение и согласие клиента.', 'The club confirms membership. The service checks the mandate and the customer’s consent separately.'),tr('30 дней', '30 days'),tr('запись клуба об отзыве', 'the club’s revocation record')],
 [tr('Центр проверки', 'Verification centre'),tr('Участие подтверждено', 'Participation confirmed'),tr('Метод проверки дал положительный результат во время сеанса. Для нового действия может потребоваться новая проверка.', 'The check succeeded during this session. A new action may need a fresh check.'),tr('10 минут', '10 minutes'),tr('статус сеанса у центра', 'session status at the centre')],
 [tr('Сервис брони', 'Booking service'),tr('Условия подтверждены', 'Terms confirmed'),tr('Сервис подтверждает цену и срок своего предложения. Клиенту ещё предстоит согласовать конкретную заявку.', 'The service confirms the price and validity of its offer. The customer still has to approve this booking request.'),tr('15 минут', '15 minutes'),tr('статус предложения у сервиса', 'offer status at the service')]
];
function verify(){
 const [name,yes,explain,term,revocation]=issuers[centre];
 const blocked=byId('suspend').checked,ok=centre===claim&&!blocked;
 const why=blocked?tr('Принимающий домен временно приостановил признание этого центра. Для проверки требуется другое допустимое основание.', 'The receiving domain has suspended recognition of this centre. The service needs another acceptable source of evidence.'):
   claim===3?tr('Ни один из этих центров не может разрешить оплату за клиента. Для оплаты нужно его личное согласие.', 'None of these centres can authorise a payment on the customer’s behalf. Only the customer may consent.'):
   tr('Для этого факта в примере признан другой источник — «', 'The recognised source for this claim is the ')+issuers[claim][0]+tr('». Полномочия каждого источника ограничены.', '. Each issuer has limited authority.');
 display('recognition',ok?'allow':'deny',ok?tr('В пределах признания', 'Within scope'):blocked?tr('Признание приостановлено', 'Recognition suspended'):tr('Вне полномочий', 'Outside scope'),ok?yes:tr('Подтверждение не принято', 'Evidence declined'),ok?explain:why,name+tr(' · Срок подтверждения — ', ' · Valid for ')+term+tr('. Проверка отзыва — ', '. Check revocation via ')+revocation+'.');
}
bindGroup('issuer',n=>{centre=n;verify()});
bindGroup('claim',n=>{claim=n;verify()});
byId('suspend').addEventListener('change',verify);verify();
const appeals=[
 [tr('Владельцу сервиса', 'To the service owner'),tr('Прошу назвать применённое правило доступа и объяснить причину отказа. Если требуется дополнительное подтверждение, укажите, как его предоставить.', 'Please identify the access rule applied and explain the refusal. If you need further evidence, please tell me how to provide it.')],
 [tr('Центру, выдавшему удостоверение', 'To the credential issuer'),tr('Прошу проверить факт, указанный в удостоверении, и его текущий статус. В случае ошибки прошу исправить сведения и сообщить порядок повторной проверки.', 'Please check the claim in my credential and its current status. If it is inaccurate, please correct it and explain how to request a new check.')],
 [tr('Секретариату Федерации', 'To the Federation Secretariat'),tr('Прошу проверить, соблюдена ли процедура признания центра. Прошу указать, какие подтверждения и на какой срок входят в область признания.', 'Please check whether the recognition procedure was followed. Which claims does this recognition cover, and for how long?')],
 [tr('Независимой коллегии через секретариат', 'To the independent panel via the Secretariat'),tr('Прошу пересмотреть ответ по обращению либо отсутствие ответа. Первоначальное обращение от [дата]. Основания для пересмотра — [описание].', 'Please review the response to my complaint or the absence of a response. I first contacted you on [date]. My reasons for requesting review are [details].')]
];
const chooseIssue=bindGroup('issue',n=>{
 const [to,request]=appeals[n];
 byId('recipient').textContent=to;
 const txt=tr('Дата и номер решения — [указать]\n\n', 'Decision date and reference [enter here]\n\n')+request+tr('\n\nСпособ связи для ответа — [указать].', '\n\nHow to contact me [enter here].');
 byId('letter').textContent=txt;
 byId('letterSave').onclick=()=>download('HTF-review.txt',to+'\n\n'+txt);
});
chooseIssue(0);
byId('contest').addEventListener('click',()=>chooseIssue(byId('suspend').checked?2:centre===claim?1:0));
const tasks=[
 [tr('Домен', 'Domain'),tr('Определить операции и допустимые виды удостоверений.', 'Define operations and acceptable credential types.'),tr('Настроить независимую проверку ключей и статусов.', 'Set up independent checks of keys and status.'),tr('Испытать отказ, отзыв и работу без внешней аналитики.', 'Test refusal, revocation and operation without external analytics.')],
 [tr('Центр', 'Centre'),tr('Описать метод подтверждения и его пределы.', 'Describe the verification method and its limits.'),tr('Указать срок действия, адреса статусов и канал обжалования.', 'List validity periods, status endpoints and an appeals channel.'),tr('Подготовить контрольную выборку для независимого аудитора.', 'Prepare cases for independent sampling by an auditor.')],
 [tr('Аудитор', 'Auditor'),tr('Раскрыть связи и согласовать порядок отвода.', 'Disclose relationships and agree on a recusal procedure.'),tr('Описать независимый отбор случаев и условия доступа к сведениям.', 'Define independent case selection and information access.'),tr('Согласовать обезличенную сводку и перепроверку исправлений.', 'Agree on an anonymised summary and retesting of corrections.')],
 [tr('Представитель пользователей', 'User representative'),tr('Указать группу, интересы которой вы представляете.', 'Identify the group you represent.'),tr('Проверить понятность отказов и доступность альтернативного способа проверки.', 'Check that refusals are understandable and alternative checks accessible.'),tr('Предложить критерии пересмотра спорных решений.', 'Propose criteria for reviewing disputed decisions.')]
];
const chooseRole=bindGroup('role',n=>checklist('HTF-pilot.txt','HTF · '+tasks[n][0],tasks[n].slice(1)));
chooseRole(0);
