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
  [tr('Сервис проверки участия','Participation service'),tr('Есть признаки участия','Evidence of participation'),
   tr('Во время проверки сервис обнаружил признаки участия человека. Подтверждение отправки точного текста потребуется отдельно.','The check found signs of human participation. The person must still confirm the exact text to send.'),
   tr('Только в этом сеансе. Проверить статус у сервиса.','This session only. Check status with the service.')],
  [tr('Местный центр','Local centre'),tr('Право голоса подтверждено','Eligibility confirmed'),
   tr('После очной проверки центр сообщил о праве участия в одном опросе. Имя и копия документа остались за пределами опроса.','After an in-person check the centre attests to eligibility for this poll. The organiser receives neither a name nor a copy of the document.'),
   tr('До закрытия опроса или отзыва центром.','Until the poll closes or the centre revokes its attestation.')],
  [tr('Организатор голосования','Poll organiser'),tr('Бюллетень пока свободен','Ballot still available'),
   tr('Организатор проверяет использование бюллетеня в одном опросе. Сам номер бюллетеня не доказывает уникальность человека.','The organiser checks whether a ballot has been used in this poll. Its number alone does not establish a unique voter.'),
   tr('До первой подачи или закрытия опроса.','Until first use or the end of the poll.')]
];
function verify(){
 const [name,yes,explain,term]=issuers[centre];
 const show=(status,label,title,message,detail)=>display('recognition',status,label,title,message,detail);
 if(claim===3){
   return show('deny','Human Only',tr('Агент остаётся программой','The agent remains software'),
     tr('Никакой центр не может передать агенту право участвовать в личной беседе как человек.','No centre may give an agent the right to participate as a person in a human-only conversation.'),
     tr('Поручение можно рассмотреть в режиме Mixed.','A mandate can be evaluated in Mixed.'));
 }
 if(byId('refuse').checked){
   return show('review',tr('Выбор человека','Your choice'),tr('Нужен другой способ','Try another method'),
     tr('Остановлена только эта проверка. Отказ не делает вас ботом. Попросите альтернативу без передачи биометрии.','Only this check is on hold. Declining a method does not make you a bot. Ask for a non-biometric alternative.'),
     tr('Ни один образец не был запрошен.','No sample was requested.'));
 }
 if(byId('suspend').checked){
   return show('deny',tr('Признание приостановлено','Recognition suspended'),tr('Подтверждение не принято','Evidence declined'),
     tr('Выберите другой признанный источник или запросите пересмотр приостановки.','Choose another recognised source or ask for a review of the suspension.'),name);
 }
 if(centre!==claim){
   return show('deny',tr('Вне полномочий','Outside scope'),tr('Нужен другой источник','A different issuer is needed'),
     tr('В этой модели данный факт может проверить другой источник.','In this example, the community recognises a different issuer for this claim.'),issuers[claim][0]);
 }
 show('allow',tr('В пределах признания','Within scope'),yes,explain,term);
}
bindGroup('issuer',n=>{centre=n;verify()});
bindGroup('claim',n=>{claim=n;verify()});
for (const id of ['suspend','refuse']) byId(id).addEventListener('change',verify);
verify();
const appeals=[
 [tr('Владельцу сервиса', 'To the service owner'),tr('Прошу назвать применённое правило доступа и объяснить причину отказа. Если требуется дополнительное подтверждение, укажите, как его предоставить.', 'Please identify the access rule applied and explain the refusal. If you need further evidence, please tell me how to provide it.')],
 [tr('Центру, выдавшему удостоверение', 'To the credential issuer'),tr('Прошу проверить факт, указанный в удостоверении, и его текущий статус. В случае ошибки прошу исправить сведения и сообщить порядок повторной проверки.', 'Please check the claim in my credential and its current status. If it is inaccurate, please correct it and explain how to request a new check.')],
 [tr('Секретариату Федерации', 'To the Federation Secretariat'),tr('Прошу проверить, соблюдена ли процедура признания центра. Прошу указать, какие подтверждения и на какой срок входят в область признания.', 'Please check whether the recognition procedure was followed. Which claims does this recognition cover, and for how long?')],
 [tr('Независимой коллегии через секретариат', 'To the independent panel via the Secretariat'),tr('Прошу пересмотреть ответ по обращению либо отсутствие ответа. Первоначальное обращение от [дата]. Основания для пересмотра — [описание].', 'Please review the response to my complaint or the absence of a response. I first contacted you on [date]. My reasons for requesting review are [details].')],
 [tr('Владельцу сервиса','To the service owner'),tr('Прошу предложить доступный способ проверки без биометрии. Укажите, что требуется подтвердить, кто получит сведения, каков срок хранения и как отозвать согласие.','Please offer an accessible non-biometric check. Explain what you need to verify, who will receive the data, how long it will be retained and how to withdraw consent.')]
];
const chooseIssue=bindGroup('issue',n=>{
 const [to,request]=appeals[n];
 byId('recipient').textContent=to;
 const txt=tr('Дата и номер решения — [указать]\n\n', 'Decision date and reference [enter here]\n\n')+request+tr('\n\nСпособ связи для ответа — [указать].', '\n\nHow to contact me [enter here].');
 byId('letter').textContent=txt;
 byId('letterSave').onclick=()=>download('HTF-review.txt',to+'\n\n'+txt);
});
chooseIssue(0);
byId('contest').addEventListener('click',()=>chooseIssue(claim===3?0:byId('refuse').checked?4:byId('suspend').checked?2:centre===claim?1:0));
const tasks=[
 [tr('Домен', 'Domain'),tr('Определить операции и допустимые виды удостоверений.', 'Define operations and acceptable credential types.'),tr('Настроить независимую проверку ключей и статусов.', 'Set up independent checks of keys and status.'),tr('Испытать отказ, отзыв и работу без внешней аналитики.', 'Test refusal, revocation and operation without external analytics.')],
 [tr('Центр', 'Centre'),tr('Описать метод подтверждения и его пределы.', 'Describe the verification method and its limits.'),tr('Указать срок действия, адреса статусов и канал обжалования.', 'List validity periods, status endpoints and an appeals channel.'),tr('Подготовить контрольную выборку для независимого аудитора.', 'Prepare cases for independent sampling by an auditor.')],
 [tr('Аудитор', 'Auditor'),tr('Раскрыть связи и согласовать порядок отвода.', 'Disclose relationships and agree on a recusal procedure.'),tr('Описать независимый отбор случаев и условия доступа к сведениям.', 'Define independent case selection and information access.'),tr('Согласовать обезличенную сводку и перепроверку исправлений.', 'Agree on an anonymised summary and retesting of corrections.')],
 [tr('Представитель пользователей', 'User representative'),tr('Указать группу, интересы которой вы представляете.', 'Identify the group you represent.'),tr('Проверить понятность отказов и доступность альтернативного способа проверки.', 'Check that refusals are understandable and alternative checks accessible.'),tr('Предложить критерии пересмотра спорных решений.', 'Propose criteria for reviewing disputed decisions.')]
];
const chooseRole=bindGroup('role',n=>checklist('HTF-pilot.txt','HTF · '+tasks[n][0],tasks[n].slice(1)));
chooseRole(0);
