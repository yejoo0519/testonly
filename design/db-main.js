(()=>{
'use strict';
const root=document.documentElement, $=(s,x=document)=>x.querySelector(s), $$=(s,x=document)=>[...x.querySelectorAll(s)], route=root.dataset.route, store=__previewStore, url=new URL(location.href),q=url.searchParams, list=window.DBList;
let look=root.dataset.look;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icon=(s,z=21)=>`<svg aria-hidden="true" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${s==='ChevronRight'?'<path d="m9 6 6 6-6 6"/>':DBIcon[s]||DBIcon.Sparkles}</svg>`
const cats=[
 ['info','정보','BookOpen','드래곤과 아이템의 능력치를 찾아보세요.'],
 ['guide','공략 & 가이드','ScrollText','육성부터 레이드 조합까지'],
 ['calc','계산기','Calculator','전투에 맞는 세팅을 비교하세요.'],
 ['tools','편의성','Layers','내 스펙과 길드를 관리하세요.'],
 ['sim','시뮬레이션','Dices','뽑기와 합성을 미리 체험하세요.']]
const links=[
 ['tier','초월 등급표','Trophy','속성과 타입별 등급 비교',1],['dex','드래곤 도감','BookOpen','이름·속성·진화 단계 검색',0],
 ['sss','SSS 랭킹','ChartNoAxesColumn','Lv.45와 Lv.21 능력치',2],['cham','챔대 / 루키 랭킹','Medal','SSS와 SS 등급별 랭킹',3],
 ['pkg','패키지 복각 주기','CalendarDays','마지막 복각일과 예상 일정',4],['pkgeff','패키지 효율','Package','구성품 가치와 이득률',5],
 ['item','아이템 모음','Gem','변신캡슐과 장식 검색',0],['raid_reward','레이드 보상 정리','Gift','드래곤별 보상과 획득 확률',3],
 ['guide','공략 & 가이드','ScrollText','입문자를 위한 필수 공략',1],['score-guide','비밸·TAR 설명서','ChartColumn','추천 기준과 계산 방법',2],
 ['raid_info','레이드 정보','Shield','보스별 패턴과 추천 스펙',3],['raid','아르하 입구','Swords','디데락과 평르하 조합',5],
 ['calculator','정령 계산·배분','Sparkles','정령별 세팅과 타입 배분',0,[['calculator','계산'],['calculator?mode=dist','배분']]],
 ['spirit-peak','정령 고점 계산기','Mountain','보유 제한 없이 최고점 찾기',2],
 ['pvp','길드전 계산기','Shield','3 대 3 드래곤 최적 조합',1,[['pvp','오리지널'],['noob','뉴비']]],
 ['colo','콜로세움 계산기','Swords','버프 없는 솔로·태그 세팅',3,[['colo','자동'],['colo_manual','수동']]],
 ['cham_auto','챔피언대전 계산기','Trophy','강림·등급용 세 팀 조합',4,[['cham_auto','자동'],['cham_manual','수동']]],
 ['rookie_auto','루키대전 계산기','Medal','루키 젬과 등급별 세팅',2,[['rookie_auto','자동'],['rookie_manual','수동']]],
 ['jorm','요르문간드 계산기','Crosshair','탱커·딜러와 정령 배치',5,[['jorm','세팅'],['jorm-place','배치'],['jorm-calc','수동']]],
 ['my','내 스펙 관리','UserRound','장신구·펜던트·젬·컬렉션',1],['guild-home','길드','ShieldHalf','길드 연동과 가입 신청',0],['aura-preview','오라 미리보기','Eye','오라와 동굴 배경 조합',2],['monster','보스·몬스터 미리보기','Flame','보스와 몬스터 움직임 보기',3],['essence','트스 정수량','FlaskConical','SS에서 SSS 진화까지',5],
 ['spirit-draw','정령 시뮬레이터','WandSparkles','정령 뽑기와 합성 확률',0,[['spirit-draw','뽑기'],['spirit-evo','합성']]],
 ['lucky-box','행운의 상자','Gift','행운의 열쇠로 상자 열기',4],['dragon-draw','드래곤 뽑기','Dices','픽업과 프리미엄 뽑기',2],['event-draw','이벤트 뽑기','CalendarDays','시즌별 이벤트 확률',3],
 ['patchnote','패치노트','Newspaper','최근 업데이트',1],['manual','사용설명서','CircleHelp','기능별 사용 방법',0],['guild','길드 홍보 & 모집','UsersRound','길드 찾기',2],
 ['admin','관리자 메뉴','Settings','시안 전용',3],['admin_users','회원 관리','UsersRound','관리자 전용',3],['gdgm','전체 길드 관리','Shield','관리자 전용',3],['account','계정 관리','UserRound','로그인 정보 관리',3]
]
const group=i=>i<8?'info':i<12?'guide':i<19?'calc':i<24?'tools':i<28?'sim':'etc'
const indexFor=key=>links.findIndex(e=>e[0]===key||e[5]?.some(m=>m[0]===key))
const ix=indexFor(route),isCalc=group(ix)==='calc',isHome=route==='index',tab=route==='directory'?(cats.find(c=>c[0]===q.get('tab'))||cats[0])[0]:route==='guide_view'?'guide':ix<0?'':group(ix);
let title=links[ix]?.[1]||({guide_view:'공략 읽기',login:'로그인',register:'회원가입',community:'커뮤니티',community_view:'커뮤니티',write:'글쓰기',collect_item:'컬렉션'}[route]||'디비룡');
const cat=cats.find(c=>c[0]===tab),link=k=>{let [n,params]=k.split('?');let us=new URLSearchParams(params);us.set('v',look);return n+'.html?'+us.toString()}
const dir=t=>'directory?tab='+t,href=k=>'href="'+link(k)+'"',pic=(id,st='adult')=>'dragon/'+id+'/'+st+'.webp',thumb=id=>'dragon/'+id+'/profile/4.png',img=(src,alt='',cl='')=>`<img class="${cl}" alt="${esc(alt)}" src="${src}">`
const short={0:'초월 등급표',1:'드래곤 도감',12:'정령 계산',13:'정령 고점',14:'길드전',15:'콜로세움',16:'챔피언대전',17:'루키대전',18:'요르문간드',19:'내 스펙',24:'정령 뽑기',10:'레이드',20:'길드'}
function color(i,n=22){if(plain())return "";return `<span class="db-tag db-t${links[i][4]}">${icon(links[i][2],n)}</span>`}
let fav=()=>{try{return JSON.parse(store.getItem('pins'))||[12,14,0,1]}catch{return [12,14,0,1]}}
function pin(i){return `<button type="button" class="db-pin" aria-label="${esc(links[i][1])} 즐겨찾기" data-pin="${i}" aria-pressed="${fav().includes(i)}">${icon('Star',19)}</button>`}
function section(t,r='',k=''){return `<div class="db-heading"><h2>${t}</h2>${r?k?`<a ${href(k)}>${r}</a>`:`<button data-do="pins">${icon('Pencil',14)} ${r}</button>`:''}</div>`}
function entry(i,compact=false){
 const [n,t,,s,,m]=links[i]
 return `<div class="db-entry${compact?' tiny':''}"><a class="db-entry-link" ${href(n)}>${color(i)}<span><strong>${t}${i===15&&!plain()?'<i class="db-new">NEW</i>':''}</strong>${compact?'':'<small>'+s+'</small>'}</span></a>${pin(i)}${!compact&&m?`<div class="db-modes">${m.map(([k,a])=>`<a ${href(k)}>${a}</a>`).join('')}</div>`:''}</div>`
}
let logo=`<a ${href('index')} class="db-logo" aria-label="디비룡 홈"><svg width="34" height="34" viewBox="0 0 36 36" fill="none" aria-hidden="true"><path fill="currentColor" d="M3 5Q3 2 7 3L19 5L29 1L28 8Q35 12 34 21L33 26Q31 32 23 33L12 32Q2 29 2 19Z"/><path d="M12 6L17 13L23 11L27 6L27 14Q31 18 30 22L27 27Q25 29 20 28L13 25L10 21L5 21L10 18L5 13L13 14Z" fill="var(--logoEye)"/><path d="M16 17L22 19L20 22L17 21Z" fill="currentColor"/><circle cx="26" cy="23" r="1.3" fill="currentColor"/></svg><b>디비룡</b></a>`
const tabs=()=>cats.map(([t,n,ic])=>`<a class="${tab===t?'is-current':''}" ${href(dir(t))}>${icon(ic,18)}${n}</a>`).join('')
const variant=()=>`<div class="db-design" aria-label="디자인 시안">${['a','b','c'].map((v,i)=>`<button type="button" title="${['검색형','계산기형','도감형'][i]}" data-look="${v}" aria-pressed="${look===v}">${v.toUpperCase()}</button>`).join('')}</div>`
const btn=(name,ic,action)=>`<button type="button" class="db-icon" aria-label="${name}" title="${name}" data-do="${action}">${icon(ic,22)}</button>`
const plain=()=>look==='d'||look==='e',inNav=isHome||route==='directory'
const stripName=i=>i===12?'정령':i===13?'정령 고점':links[i][1].replace(/ 계산기$/,'').replace(' 시뮬레이터','')
const flatName=t=>t==='공략 & 가이드'?'공략':t
const plainHead=()=>`<a class="s-logo" ${href('index')} aria-label="디비룡 홈">디비룡</a>`
function plainTop(){
 let sub=ix===12?'정령 계산기':title,choice=isCalc?`<button class="s-title" data-do="calcs" aria-label="${sub}, 다른 계산기 선택">${sub}${icon('ChevronDown',17)}</button>`:`<span class="s-title">${sub}</span>`
 return `<header class="db" id="db-head"><div class="db-inner">${plainHead()}${inNav?`<button class="s-q" data-do="search" aria-label="검색">${icon('Search',18)}<span>드래곤 · 메뉴 검색</span></button>`:`${choice}${btn('검색','Search','search')}`}${btn('전체 메뉴','Menu','menu')}</div></header>`
}
function optionLinks(i){
 const [key,label,,, ,modes]=links[i]
 return `<div class="s-row"><a ${href(key)} class="s-label">${stripName(i)}${!modes?icon('ChevronRight',16):''}</a>${modes?`<div class="s-modes">${modes.map(([k,a])=>`<a ${href(k)} aria-label="${stripName(i)} ${a}">${a}</a>`).join('')}</div>`:''}</div>`
}
let currentCat=inNav?(cats.find(c=>c[0]===q.get('tab'))?.[0]||tab||'calc'):'';
const idsBy=k=>links.map((_,i)=>i).filter(i=>group(i)===k);
function sGroup(k,all=false){
 let label=cats.find(c=>c[0]===k)[1],ids=idsBy(k);
 let items=ids.map(i=>{
 let [key,t,,caption,,m]=links[i]
 if(m||k==='calc')return optionLinks(i)
 return `<a class="s-row s-info" ${href(key)}><span>${t}${!all?`<small>${caption}</small>`:''}</span>${icon('ChevronRight',16)}</a>`
 }).join('')
 return `<section class="s-block s-${k}" id="part-${k}">${all||k==='calc'?`<div class="s-labels"><h2>${k==='calc'&&!all?'계산기':label}</h2>${k==='calc'?`<a ${href('my')}>내 스펙 관리 ${icon('ChevronRight',15)}</a>`:''}</div>`:''}<div class="s-rows">${items}</div></section>`
}
function sTabs(all){
 return `<nav class="s-tabs" aria-label="메뉴 분류">${cats.map(([k,t])=>`<a data-cat="${k}" ${all?`href="#part-${k}"`:href(dir(k))} ${k===currentCat?'aria-current="true"':''}>${flatName(t)}</a>`).join('')}</nav>`
}
function minimalHome(){
 let arr=fav(),all=look==='e'&&isHome
 if(all)currentCat='info'
 return `<div class="s-home">${sTabs(all)}
 <div class="s-fav"><div class="s-labels"><h2>즐겨찾기</h2><button data-do="pins">${icon('Pencil',14)}편집</button></div>
 <div class="s-quick">${arr.length?arr.map(i=>`<a ${href(links[i][0])}>${short[i]||links[i][1]}</a>`).join(''):`<button data-do="pins">자주 쓰는 메뉴 추가</button>`}</div></div>
 <div id="s-index">${all?cats.map(([k])=>sGroup(k,true)).join(''):sGroup(currentCat)}</div>
 <a class="s-log" ${href('patchnote')}><span>업데이트</span>콜로세움 계산기 추가<time>12.18</time></a></div>`
}
function minimalSheet(kind){
 let dlg=$('#db-dialog'),isMenu=kind==='menu'
 if(dlg.open)dlg.close()
 let controls=`<div class="s-select"><a ${href('simple')}>시안 비교</a><button data-look="d" aria-pressed="${look==='d'}">탭형</button><button data-look="e" aria-pressed="${look==='e'}">목록형</button></div>`
 dlg.innerHTML=`<div class="db-dh"><b>${isMenu?'전체 메뉴':'계산기 선택'}</b>${btn('닫기','X','close')}</div><div class="db-dbody">${isMenu?`<a class="s-row s-info" ${href('index')}>홈${icon('House',18)}</a>`:''}${sGroup('calc',false)}${isMenu?cats.filter(c=>c[0]!=='calc').map(([k])=>sGroup(k,true)).join('')+`<div class="s-rows">${[28,29,30,31].map(i=>optionLinks(i)).join('')}</div>`+controls:''}</div>`
 dlg.showModal();dlg.scrollTop=0
}
function setCat(k,save){
 currentCat=k
 $$('.s-tabs a').forEach(a=>{if(a.dataset.cat===k)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')})
 if(look==='e'&&isHome)return
 $('#s-index').innerHTML=sGroup(k)
 if(save){let u=new URL(location.href);u.searchParams.set('tab',k);history.pushState(null,'',u)}
 window.scrollTo(0,0)
}
if(inNav){
 document.addEventListener('click',e=>{let a=e.target.closest('.s-tabs a');if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
 e.preventDefault()
 if(look==='e'&&isHome){$('#part-'+a.dataset.cat).scrollIntoView({block:'start'});setCat(a.dataset.cat,false);return}
 setCat(a.dataset.cat,true)
 })
 addEventListener('popstate',()=>{if(plain()&&!(look==='e'&&isHome))setCat(new URL(location.href).searchParams.get('tab')||tab||'calc',false)})
 addEventListener('scroll',()=>{if(look!=='e'||!isHome)return;let k=cats.filter(([id])=>$('#part-'+id)?.getBoundingClientRect().top<135).at(-1)?.[0]||'info'
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-3&&scrollY>1)k='sim'
 if(k!==currentCat)setCat(k,false)},{passive:true})
}

function shell(){
 $('#db-head')?.remove();$('#db-bottom')?.remove();$('#db-intro')?.remove();
 document.body.insertAdjacentHTML('afterbegin',plain()?plainTop():`<header class="db" id="db-head"><div class="db-inner">${logo}<nav class="db-wide">${tabs()}</nav>${variant()}${btn('검색','Search','search')}${btn('전체 메뉴','Menu','menu')}</div></header>`)
 const bottom=[['index','홈','House',isHome],['dex','도감','BookOpen',route==='dex'],[dir('calc'),'계산기','Calculator',tab==='calc'],['my','내 스펙','UserRound',route==='my'],['#menu','전체','LayoutGrid',false]]
 if(!plain()||!inNav)document.body.insertAdjacentHTML('beforeend',`<nav class="db" id="db-bottom">${bottom.map(([k,t,ic,on])=>`<a ${k[0]==='#'?'href="#menu" data-do="menu"':href(k)} class="${on?'is-current':''}">${icon(ic,22)}<span>${t}</span></a>`).join('')}</nav>`)
 if(!isHome&&route!=='directory'){
 let it=links[ix],m=it?.[5],visual=({12:706,13:677,14:1,15:726,16:727,17:274,18:664,19:715,24:624,1:709,8:432})[ix]
 if(plain())visual=null
 let intro=`<div class="db" id="db-intro"><div class="db-intitle"><div>${cat?`<a class="db-crumb" ${href(dir(tab))}>${icon(cat[2],16)}${cat[1]}</a>`:'<span class="db-crumb">디비룡</span>'}<h1>${title}${ix>=0?pin(ix):''}</h1></div>${visual?img(pic(visual),'','db-emblem'):''}
 ${isCalc?`<button data-do="calcs" class="db-choose">${icon('LayoutGrid',16)} 계산기 변경</button>`:''}</div>
 ${m?`<div class="db-switch">${m.map(([k,t])=>`<a ${href(k)} class="${(ix===12?(k.includes('?')===(q.get('mode')==='dist')):k===route)?'is-current':''}">${t}</a>`).join('')}</div>`:''}</div>`
 if(plain()){let temp=document.createElement('template');temp.innerHTML=intro;temp.content.querySelector('.db-intitle').remove();$('#db-head').after(temp.content)}else $('#db-head').insertAdjacentHTML('afterend',intro)
 }
}
const topSearch=()=>`<button class="db-search" data-do="search">${icon('Search',21)}<span>드래곤 이름 또는 메뉴 검색</span><kbd>/</kbd></button>`
function pins(){
 let arr=fav(), ids=arr.length?arr:[12,14,0,1]
 return `<div class="db-pins">${section(arr.length?'즐겨찾기':'추천 바로가기','편집')}<div class="db-shortcuts">${ids.map(i=>`<a ${href(links[i][0])}>${color(i,25)}<b>${short[i]||links[i][1]}</b></a>`).join('')}</div></div>`
}
function hero(){
 if(look==='a')return `<div class="db-sky"><div><p>DRAGON VILLAGE 1</p><h1>드래곤빌리지<br>종합 정보</h1></div>${img(pic(727,'transcended'),'니드호그','db-art')}<i>✦</i><i>✧</i>${topSearch()}</div>`
 if(look==='b')return `<div class="db-night"><p>${icon('Zap',16)} QUICK PLAY</p><h1>오늘의 전투 준비</h1><span>내 스펙으로 최적 세팅 찾기</span><a ${href('my')}>${icon('SlidersHorizontal',16)} 내 스펙 관리</a>${img(pic(721,'transcended'),'에레보스','db-art')}</div>`
 return `<div class="db-forest"><div><p>DRAGON ARCHIVE</p><h1>드래곤 도감</h1><span>${list.length}마리의 드래곤을 만나보세요</span><a ${href('dex')}>${icon('BookOpen',17)} 도감 열기</a></div>${img(pic(1,'transcended'),'고대신룡','db-art')}</div>`
}
function recent(){return `<section>${section('도감 최신순','전체 보기','dex')}<div class="db-recent">${[727,726,725,724,723,722].map(id=>`<button data-dr="${id}">${img(pic(id))}<b>${list[id-1][1]}</b><span>${list[id-1][2]} · ${list[id-1][3]}</span></button>`).join('')}</div></section>`}
function news(){return `<a class="db-news" ${href('patchnote')}>${icon('Newspaper',18)}<b>업데이트</b><span>콜로세움 계산기 추가</span><time>12.18</time></a>`}
function cards(ids){return `<div class="db-card-grid">${ids.map(i=>entry(i)).join('')}</div>`}
function home(){
 let grid=`<section class="db-fast">${section('계산기 바로가기','전체 보기',dir('calc'))}<div class="db-fast-grid">${[12,13,14,15,16,17,18,19].map((i,j)=>`<a ${href(links[i][0])}>${look==='b'?color(i,23):img(j===0?'assets/spirits/3/6-1.png':pic([706,677,1,726,727,274,664,715][j]))}<span>${short[i]}</span></a>`).join('')}</div></section>`
 let ct=`<nav class="db-cats">${tabs()}</nav>`
 let strip=`<section>${section('정보 둘러보기','전체 보기',dir('info'))}${cards([0,1,2,3])}</section>`
 let art=`<a class="db-story" ${href('guide')}>${img(pic(432))}<span><small>공략 & 가이드</small><b>드래곤 육성 첫걸음</b></span></a>`
 return `<div class="db-home">${look==='a'?hero()+ct+pins()+news()+grid+recent()+strip+art:look==='b'?topSearch()+hero()+grid+ct+pins()+news()+strip+recent()+art:topSearch()+hero()+ct+recent()+art+pins()+grid+strip+news()}</div>`
}
function directory(){
 const a=cats.findIndex(c=>c[0]===tab), ids=links.map((_,i)=>i).filter(i=>group(i)===tab), id=[709,432,1,715,706][a]
 return `<nav class="db-cats">${tabs()}</nav><div class="db-dir-banner"><div><h1>${cat[1]}</h1><p>${cat[3]}</p></div>${img(pic(id))}</div>${tab==='calc'?`<a class="db-local" ${href('my')}>${icon('SlidersHorizontal',19)}<b>내 스펙 관리</b><span>이 기기에 저장</span></a>`:''}${cards(ids)}`
}
function guide(){
 const articles=[['드래곤빌리지 용어정리','기타',1],['증명의 탑 공략','시나리오',2],['이 드래곤 좋은건가요?','기타',3],['데삭작이란?','육성',4]]
 return `${plain()?'':`<a class="db-story db-bigstory" ${href('guide_view?id=1')}><span><small>입문 가이드</small><b>처음 만나는<br>드래곤빌리지 용어</b></span>${img(pic(21))}</a>`}
 <div class="db-pills">${['전체','기타','시나리오','육성'].map((g,j)=>`<button data-filter="${g}" class="${!j?'is-current':''}">${g}</button>`).join('')}</div><section class="db-lines">${articles.map(([s,t,i])=>`<a data-topic="${t}" ${href('guide_view?id='+i)}>${plain()?'':img(pic([1,274,726,9,6][i]))}<span><small>${t} · 기초</small><b>${s}</b></span><time>04.24</time></a>`).join('')}</section>${section('함께 보는 공략')}${cards([9,10,11])}`
}

function locked(){
 return `<div class="db-notice">${icon('Lock',17)}<span>관리자 권한이 필요한 기능입니다. 아래는 예시 화면이며 실제 계산과 계정 연동은 꺼져 있습니다.</span></div>
 <div class="db-pills">${['내 드래곤','자동 계산','정령 · 버프','정령 배분'].map((a,i)=>`<button data-sample="${i}" class="${i===0?'is-current':''}">${a}</button>`).join('')}</div><div id="db-sample">${champ(0)}</div>`
}
function champ(i){
 let labels=['강림 드래곤','자동 계산 설정','버프 지정','정령 배분 대상'],items=i===2?['체력','공격','방어']:['강림','등급 Lv.21','등급 Lv.45']
 return `<div class="db-box">${section(labels[i])}${items.map((label,j)=>`<div class="db-team">${img(i===3?'assets/spirits/'+(j+1)+'/6-1.png':pic([1,706,274][j]))}<span><small>${label}</small><b>${i===2?'버프 비율':i===1?'우선 기준':list[[0,705,273][j]][1]}</b></span><select aria-label="${label}">${(i===2?['0%','20%','40%']:i===1?['비밸','TAR']:i===3?['공격','체력','방어']:['사용','제외']).map(o=>'<option>'+o+'</option>').join('')}</select></div>`).join('')}</div>`
}
function custom(){
 let el=$('#db-page');if(!el)return;
 el.className='db'
 let isAdmin=route==='admin'||route==='admin_users'||route==='gdgm'
 let data=plain()&&inNav?minimalHome():isHome?home():route==='directory'?directory():route==='guide'?guide():route==='cham_auto'?locked():route==='patchnote'?
 `<div class="db-box"><small>2026.12.18 · v0.1.17</small><h2>콜로세움 계산기 추가</h2><p>솔로와 태그를 지원합니다. 버프 없이 자동으로 조합을 찾거나 직접 세팅을 입력할 수 있습니다.</p>${entry(15)}<br><small>2026.11.10 · v0.1.16</small><h2>정령 배분 방식 추가</h2><p>타입을 나누거나 고정한 뒤 버프를 직접 지정해 비교할 수 있습니다.</p>${entry(12)}</div>`:
 `<div class="db-notice">${icon('Lock',18)}이 시안에서는 계정 연동과 실제 데이터 변경이 꺼져 있습니다.</div>${isAdmin&&route==='admin'?cards([33,34,32]):isAdmin?'<div class="db-box"><b>검색</b><input placeholder="이름 또는 ID" disabled><p>표시할 테스트 데이터가 없습니다.</p></div>':cards([19,14,8,1])}`
 el.innerHTML=data+`<footer class="db-end">디비룡 · made by 닉스 <span>v0.1.17 &nbsp; ${plain()?(look==='d'?'탭형':'목록형'):'디자인 '+look.toUpperCase()}</span></footer>`
}
function sheet(kind){
 if(plain()&&['menu','calcs'].includes(kind))return minimalSheet(kind)
 let dlg=$('#db-dialog');if(dlg.open)dlg.close()
 let content='',heading=''
 if(kind==='search'){
 heading='통합 검색';content=`<label class="db-search">${icon('Search')}<input type="search" placeholder="드래곤 이름, 초성 또는 메뉴" autocomplete="off" id="db-query"></label><div id="db-matches"></div>`
 }else if(kind==='pins'){heading='즐겨찾기 편집';content=`<p class="db-tip">별을 눌러 최대 8개까지 고정할 수 있어요.</p>${links.slice(0,28).map((_,i)=>entry(i,true)).join('')}`}
 else if(kind==='calcs'){heading='계산기 선택';content=links.slice(12,19).map((_,i)=>entry(i+12)).join('')}
 else{heading='전체 메뉴';content=`<div class="db-style-options">${['A · 검색형','B · 계산기형','C · 도감형'].map((n,i)=>`<button data-look="${'abc'[i]}" aria-pressed="${look==='abc'[i]}">${n}</button>`).join('')}</div><p class="db-tip">디자인 시안 · 이 기기에만 저장됩니다.</p><a class="db-action" href="gallery.html">전체 시안 비교</a>${cats.map(([k,n])=>section(n,'전체 보기',dir(k))+links.map((e,i)=>group(i)===k?entry(i,true):'').join('')).join('')}${section('더보기')+[28,29,30,31].map(i=>entry(i,true)).join('')}`}
 dlg.innerHTML=`<div class="db-dh"><b>${heading}</b>${btn('닫기','X','close')}</div><div class="db-dbody">${content}</div>`
 dlg.showModal();dlg.scrollTop=0
 if(kind==='search'){$('#db-query').focus();$('#db-query').oninput=search;search()}
}
const normalize=t=>t.toLowerCase().replace(/\s/g,''),cho=t=>t.replace(/[가-힣]/g,m=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((m.charCodeAt(0)-44032)/588)])
function search(){
 let k=normalize($('#db-query').value), selected=links.map((_,i)=>i).filter(i=>normalize(links[i].slice(1,4).join(' ')+cho(links[i][1])).includes(k)), dragons=list.filter(d=>normalize(d[1]+d[4]+cho(d[1])).includes(k)).slice(0,40)
 let content= !k?section('바로가기')+fav().map(i=>entry(i,true)).join('')+section('최근 추가된 드래곤'):selected.map(i=>entry(i,true)).join('')
 content+=(k?dragons:list.slice(-5).reverse()).map(([id,n,el,tp])=>`<button class="db-match" data-dr="${id}">${img(thumb(id))}<b>${esc(n)}</b><small>${el} · ${tp}</small></button>`).join('')
 $('#db-matches').innerHTML=content||'<p class="db-tip">검색 결과가 없어요. 다른 이름으로 찾아보세요.</p>'
}
function detail(id){
 let d=list[id-1],dlg=$('#db-dialog')
 if(!dlg.open)dlg.showModal()
 dlg.innerHTML=`<div class="db-dh"><b>드래곤 도감</b>${btn('닫기','X','close')}</div><div class="db-dbody"><div class="db-dr">${img(pic(id),d[1])}<small>No. ${String(id).padStart(3,'0')}</small><h2>${d[1]}</h2><p>${d[2]} · ${d[3]}형${d[6]?' · 강림':''}</p></div><a class="db-action" ${href('dex?find='+encodeURIComponent(d[1]))}>도감에서 상세 정보 보기</a></div>`
 let im=$('.db-dr img');im.onerror=()=>{im.onerror=null;im.src=thumb(id)}
}
function change(v){
 let p=new URL(location.href);p.searchParams.set('v',v);history.replaceState(null,'',p);dbVersion(v);look=v;
 $('#db-dialog').close();shell();custom();refresh()
}
function refresh(){
 let active=$('.db-cats .is-current')
 if(active)active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-active.parentElement.clientWidth/2+active.clientWidth/2
 $$('a[href]').forEach(a=>{
 let raw=a.getAttribute('href');if(!raw||/^(?:https?:|#|mailto:|javascript:|blob:|data:)/.test(raw))return
 let u=new URL(raw,location.href);if(u.origin!==location.origin||!u.pathname.endsWith('.html'))return
 u.searchParams.set('v',look);a.href=u.href
 })
}
function native(){
 if(!$('.u-app'))return;
 for(let a of $$('a[href*="my.html"],button'))if(a.textContent.trim()==='my.html에서 수정 →')a.textContent='내 스펙에서 수정'
 if(route==='dex'&&q.get('find')){
 let box=$('input[type=search],input[placeholder*="이름"],#search-input,#searchInput')
 if(box){box.value=q.get('find');box.dispatchEvent(new Event('input',{bubbles:true})); if(typeof onFilter==='function')onFilter()}
 }
 if(route==='calculator'){
  if(window.UI)UI.task('spec')
  $('button[data-calc-mode="'+(q.get('mode')==='dist'?'dist':'calc')+'"]')?.click()
 }else if(['pvp','noob','colo'].includes(route)&&!location.hash&&window.UI){UI.task('sim')}
 if(q.get('task')&&$$('.u-taskbar button').some(b=>b.dataset.task===q.get('task')))UI.task(q.get('task'))
 if(route==='colo'){
  let mode=$('.calc-mode:has(#colo-mode-solo)'),holder=$('#setpane .sec-bd')
  if(mode&&holder)holder.prepend(mode)
  if(q.get('solo'))$(q.get('solo')==='tag'?'#colo-mode-tag':'#colo-mode-solo')?.click()
 }
 if(['cham_manual','rookie_manual'].includes(route)&&$('#team-tabs')&&$('#cards')){let dest=$('#mainpane'); if(dest)dest.prepend($('#team-tabs'))}
 if(route==='my'&&$('#hd-auth-btn')){$('#hd-auth-btn').textContent='기기 저장';$('#hd-auth-btn').disabled=true}
 if(route.startsWith('jorm')){
 for(let key of ['boss','role','panel','mode']){
 let b=$$('button[data-'+key+']').find(b=>b.dataset[key]===q.get(key))
 if(b&&!b.hidden)b.click()
 }}
 if(route==='cham_manual'||route==='rookie_manual'||route==='rookie_auto'){
 const team=q.get('team')
 if(team&&['1','2','3'].includes(team))$$('.team-tab')[+team-1]?.click()
 }
 for(let input of $$('input[type=number]'))input.inputMode=input.step==='any'||input.step?.includes('.')?'decimal':'numeric'

 
 if(isCalc){
 const primary=$('#sim-btn,#run-btn,#run')
 const main=$('.u-main')
 const dock=document.createElement('div');dock.className='db db-dock'
 if(primary){
 dock.innerHTML=`<button data-do="jump">${icon('SlidersHorizontal',17)} 설정</button><button class="db-run" data-do="run"></button>`
 const update=()=>{let run=$('.db-run',dock),visible=primary.getClientRects().length>0
   const step=!visible&&['calculator','pvp','colo','noob','rookie_auto'].includes(route)
   dock.hidden=!visible&&!step
   run.dataset.do=step?'next':'run'
   run.textContent=step?(route==='rookie_auto'?'자동 계산 설정':route==='pvp'||route==='noob'?'3vs3 세팅 열기':'계산 조건 설정'):primary.disabled?'입력 항목 확인':primary.textContent.trim()
 }
 document.body.append(dock);let mo=new MutationObserver(update)
 mo.observe(primary,{attributes:true,childList:true,subtree:true});for(let b=primary.parentElement;b&&b!==document.body;b=b.parentElement)mo.observe(b,{attributes:true,attributeFilter:['style','class','hidden']})
 update();window.addEventListener('resize',update)
 $('.u-taskbar')?.addEventListener('click',()=>requestAnimationFrame(update))
 }else if(main){
 dock.innerHTML=`<button data-do="jump">${icon('SlidersHorizontal',17)} 설정</button><button data-do="summary" class="db-run">${icon('ChartNoAxesColumn',18)} 결과 보기</button>`
 document.body.append(dock)
 }
 if(dock.parentNode){
 document.body.classList.add('db-docked')
 dock.insertAdjacentHTML('afterbegin',`<a class="db-short-home" ${href('index')} aria-label="홈">${icon('House',21)}</a>`)
 dock.insertAdjacentHTML('beforeend',btn('다른 계산기 선택','LayoutGrid','calcs'))
 }

 }
}
function jump(target){target?.scrollIntoView({behavior:'smooth',block:'start'})}
function run(){
 const trigger=$('#sim-btn,#run-btn,#run');if(!trigger)return
 if(trigger.disabled){jump($('#peak-spirit,.sp-input,.u-main,#config')||trigger);notify('필수 입력값과 설정을 확인해 주세요.');return}
 trigger.click()
 setTimeout(()=>{const result=$$('#results:not([hidden]),#peak-results,#spx-res:not([hidden]),#res-sec,#result-area,#result,.res-wrap').find(r=>r.getClientRects().length);jump(result||trigger)},240)
}
let timer;function notify(t){
 let m=$('#db-note');m.textContent=t;m.hidden=false;clearTimeout(timer);timer=setTimeout(()=>m.hidden=true,2300)
}
document.body.insertAdjacentHTML('beforeend','<dialog class="db" id="db-dialog"></dialog><div class="db" role="status" hidden id="db-note"></div>')
$('#db-dialog').addEventListener('click',e=>{if(e.target===$('#db-dialog')&&e.clientX<$('#db-dialog').getBoundingClientRect().left||e.target===$('#db-dialog')&&e.clientY<$('#db-dialog').getBoundingClientRect().top)$('#db-dialog').close()})
document.addEventListener('click',e=>{
 if(route==='calculator'&&e.target.closest('.db-switch a')){
  e.preventDefault()
  let a=e.target.closest('.db-switch a'),dist=a.href.includes('mode=dist');
  if(dist)q.set('mode','dist');else q.delete('mode')
  let p=new URL(location.href);p.searchParams.set('mode',dist?'dist':'calc');history.replaceState(null,'',p)
  $('button[data-calc-mode="'+(dist?'dist':'calc')+'"]')?.click();UI.task('spec')
  $$('.db-switch a').forEach(x=>x.classList.toggle('is-current',x===a));return
 }
 if(e.target.closest('.u-taskbar button')&&innerWidth<=900){requestAnimationFrame(()=>{let h=$('#db-intro')?.offsetHeight||0;if(scrollY>h)scrollTo({top:h})})}
 let el=e.target.closest('[data-do],[data-pin],[data-dr],button[data-look],[data-filter],[data-sample]');if(!el||!el.closest('.db'))return
 e.preventDefault();const d=el.dataset
 if(d.look){change(d.look);return}
 if(d.dr){detail(Number(d.dr));return}
 if(d.pin!==undefined){
 let pins=fav(),n=Number(d.pin)
 if(pins.includes(n))pins=pins.filter(p=>p!==n)
 else if(pins.length>=8){notify('최대 8개까지 선택할 수 있어요.');return}else pins.push(n)
 store.setItem('pins',JSON.stringify(pins));$$('.db [data-pin="'+n+'"]').forEach(b=>b.setAttribute('aria-pressed',pins.includes(n)));if(isHome||(plain()&&inNav))custom();return}
 if(d.filter||d.sample!==undefined){$$('button',el.parentElement).forEach(x=>x.classList.toggle('is-current',x===el));if(d.filter)$$('[data-topic]').forEach(r=>r.hidden=d.filter!=='전체'&&r.dataset.topic!==d.filter);else $('#db-sample').innerHTML=champ(+d.sample);return}
 if(d.do==='close')$('#db-dialog').close()
 else if(d.do==='jump'){if(scrollY<150&&$('.u-taskbar button[data-task="spec"]'))UI.task('spec');scrollTo({top:0,behavior:'smooth'})}
 else if(d.do==='next'){UI.task(route==='rookie_auto'?'calc':'sim');scrollTo({top:0,behavior:'smooth'})}
 else if(d.do==='run')run()
 else if(d.do==='summary')jump(($('#cm-sum')||$('#sum-table')||$('.cm-res-stats,.res-stats'))||$('.u-main')?.lastElementChild)
 else if(d.do)sheet(d.do)
})
document.addEventListener('keydown',e=>{if(e.key==='/'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)){e.preventDefault();sheet('search')}})
document.title=(route==='directory'?cat[1]:isHome?'드래곤빌리지 종합 정보':title)+' · 디비룡 시안'
shell();custom();refresh()
if(route==='cham_auto'&&['1','2','3'].includes(q.get('sample')))$('[data-sample="'+q.get('sample')+'"]')?.click()
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',native);else native()
})();
