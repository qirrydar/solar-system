import {System,epoch,limit,AU} from './gravity.mjs'
import {moon,groups,host,nameOf,loadMoons,orbitalDistance} from './moons.mjs'
import {bodies} from './catalog.mjs'
import {setup} from './scene.mjs?v=moons1'
import {makeSky} from './stars.mjs?v=moons1'
import {makeMeshes} from './meshes.mjs?v=moons1'
const $=id=>document.getElementById(id)
const paths={
 settings:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 full:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
 plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 reset:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v5m0 12v5M1 12h5m12 0h5M12 11v2',
 layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 back:'M11 6l-7 6 7 6zM20 6l-7 6 7 6z',forward:'M4 6l7 6-7 6zM13 6l7 6-7 6z',
 restart:'M4 10a8 8 0 1 1 2 8M4 4v6h6',
 play:'M7 4l12 8-12 8z',pause:'M7 5h3v14H7zM14 5h3v14h-3z',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4',
 close:'M6 6l12 12M6 18L18 6',prev:'M15 6l-6 6 6 6',next:'M9 6l6 6-6 6',down:'M6 9l6 6 6-6',arrow:'M4 12h16m-6-6 6 6-6 6'
}
function icon(name,size=20){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+(['back','forward','play','pause'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
}
for(const key in paths)if($(key))$(key).innerHTML=icon(key)
const [drawSky,seed,meshes]=await Promise.all([makeSky($('sky')),fetch('./initial.json').then(r=>r.json()),makeMeshes($('models')).catch(error=>{
 $('card').textContent=error.message
 throw error
}),loadMoons()])
const system=new System(seed)
const initial={yaw:.22,pitch:.49,roll:-.2,zoom:1,focus:0,x:0,y:0}
const view={...initial,orbitCamera:!matchMedia('(prefers-reduced-motion: reduce)').matches,selected:3,hover:-1,real:false,labels:true,orbits:true,belt:true,dwarfs:false}
const scene=setup(view,meshes,system,drawSky)
const article=document.querySelector('article'),modal=$('modal'),card=$('card'),space=$('space')
const {thumbs}=meshes
const fmt=x=>x.toLocaleString('ru-RU',{maximumFractionDigits:2})
const parents=[3,4,5,6,7,8,10,12,13,14]
const source=m=>m.name==='MK2'?'Предварительная орбита':m.track?'JPL Horizons':m.id?'Средние элементы JPL':'Оценочная орбита'
function moonStats(m,more){
 const rows=[['Диаметр',m.r?(m.id?'':'≈ ')+fmt(2*m.r)+' км':'Нет данных'],['Период',m.P<1?fmt(m.P*24)+' ч':fmt(m.P)+' сут.'],['До центра планеты','<span class="distance"></span>']]
 if(more)rows.push(['Большая полуось',fmt(m.a)+' км'],['Эксцентриситет',String(m.e).replace('.',',')],['Наклонение',m.frame==='illustrative'||!m.id?'Условное':fmt(m.i)+'°'],['Открытие',m.year])
 return '<dl>'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
}
function stats(i,more=false){
 if(moon(i))return moonStats(moon(i),more)
 const [,,r,a,p]=bodies[i],v=system.b[i],c=system.b[i===9?3:0]
 const rows=[['Диаметр',fmt(2*r)+' км']]
 if(i){
  rows.push(['Период обращения',fmt(p)+' сут.'],[i===9?'От Земли':'От Солнца','<span class="distance"></span>'])
  if(more)rows.push(['Орбитальная скорость',fmt(Math.hypot(...v.slice(3).map((x,k)=>x-c[k+3])))+' км/с'],['Большая полуось',fmt(a*AU/1e6)+' млн км'])
 }else rows.push(['Возраст','≈ 4,6 млрд лет'],['Температура поверхности','≈ 5 500 °C'])
 return '<dl>'+rows.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'
}
function distanceText(i){
 if(i<1)return
 if(moon(i))return fmt(Math.round(orbitalDistance(i,system.t)))+' км'
 const b=system.b,d=Math.hypot(...b[i].slice(0,3).map((x,k)=>x-b[i===9?3:0][k]))
 return i===9?fmt(Math.round(d))+' км':fmt(d/1e6)+' млн км'
}
function distance(i){
 if(i<1)return
 const val=distanceText(i)
 card.querySelectorAll('.distance').forEach(el=>{if(el.textContent!==val)el.textContent=val})
}
function related(i){
 if(moon(i)||i===9)return '<button class="satlink" data-parent="'+host(i)+'">← '+nameOf(host(i))+'</button>'
 if(!groups[i]?.length)return i===1||i===2||i===11?'<div class="type">Нет естественных спутников</div>':''
 return '<button class="satlink" data-list="'+i+'">Спутники · '+groups[i].length+icon('next',16)+'</button>'
}
function bindLinks(root){
 root.querySelectorAll('[data-list]').forEach(el=>el.onclick=()=>directory(+el.dataset.list))
 root.querySelectorAll('[data-parent]').forEach(el=>el.onclick=()=>{modal.close();choose(+el.dataset.parent)})
}
function info(i){
 const m=moon(i)
 if(!m)return bodies[i]
 if(!thumbs[i]){thumbs[i]=meshes.portrait(m);frame.state=null}
 return [m.title,null,null,null,null,'Спутник · '+nameOf(m.parent),source(m)+(m.title!==m.name?' · '+m.name:'')+'.', 'Орбита относительно '+({ecliptic:'эклиптики',Laplace:'плоскости Лапласа',equatorial:'экватора планеты',illustrative:'условной плоскости'})[m.frame]+'. Форма и окраска условны.'+(!m.r?' Диаметр в таблице JPL не указан. В физическом масштабе виден только маркер.':'')+(m.parent>10?' Размер оценочный, фаза и ориентация условны.':!m.id?' Начальная фаза условна, радиус орбиты оценён по наблюдениям «Кассини».':'')]
}
function select(i){
 view.selected=i
 card.hidden=i<0
 if(i<0){card.innerHTML='';return}
 const [name,,,,,type,desc]=info(i)
 card.innerHTML='<div class="hero">'+thumbs[i]+'<button id="hide" title="Скрыть карточку">'+icon('close',17)+'</button></div><div class="row"><h1>'+name+'</h1><div class="small"><button class="circle" id="prev" title="Предыдущий объект">'+icon('prev',16)+'</button><button class="circle" id="next" title="Следующий объект">'+icon('next',16)+'</button></div></div><div class="type">'+type+'</div><p>'+desc+'</p>'+stats(i)+related(i)+'<button class="cta" id="more">Подробнее '+icon('arrow',17)+'</button>'
 bindLinks(card)
 card.scrollTop=0
 $('hide').onclick=()=>select(-1)
 const order=moon(i)?groups[host(i)]:bodies.map((_,j)=>j)
 const step=d=>choose(order[(order.indexOf(i)+order.length+d)%order.length])
 $('prev').onclick=()=>step(-1)
 $('next').onclick=()=>step(1)
 $('more').onclick=()=>details(i)
 distance(i)
}
function choose(i){
 select(i)
 focusOn(i)
 if(innerHeight<=550)details(i)
}
function focusOn(i){
 Object.assign(view,{focus:i,x:0,y:0,zoom:scene.closeZoom(i)})
 if(i){
  const v=system.b[moon(i)?host(i):i],sun=system.b[0]
  view.yaw=-.85-Math.atan2(sun[1]-v[1],sun[0]-v[0])
  view.pitch=groups[i]?.length ? .72 : .34
 }
}
function openPanel(title,html){
 article.innerHTML='<h2>'+title+'</h2>'+html
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
$('close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal&&!article.contains(e.target))modal.close()}
function details(i){
 const [name,,,,,type,desc,extra]=info(i)
 openPanel(name,thumbs[i]+'<div class="type">'+type+'</div><p>'+desc+' '+extra+'</p>'+stats(i,true)+related(i)+(i>=10&&i<15?'<p>Условная текстура. Размеры карликовых планет оценочные.</p>':'')+'<button class="cta" id="visit">Приблизить объект</button>')
 bindLinks(article)
 if(i)article.querySelector('.distance').textContent=distanceText(i)
 $('visit').onclick=()=>{modal.close();select(i);focusOn(i)}
}
function directory(parent=0){
 openPanel('Спутники','<div class="satfilters"><select aria-label="Планета" id="parent"><option value="0">Все · 465</option>'+parents.map(p=>'<option value="'+p+'">'+nameOf(p)+' · '+groups[p].length+'</option>').join('')+'</select><input id="query" type="search" placeholder="Имя или S/2023 S 1" aria-label="Поиск спутника"></div><div id="systemLink"></div><div id="matches"></div>')
 const filter=$('parent'),query=$('query'),list=$('matches')
 filter.value=String(parent)
 function update(){
  const p=+filter.value
  const norm=s=>s.toLowerCase().replace(/[^a-zа-яё0-9]/g,'')
  const q=norm(query.value)
  const ids=(p?groups[p]:parents.flatMap(x=>groups[x])).filter(i=>{
   const m=moon(i)
   return norm([nameOf(i),m?.name||'Moon',m?.alias,m?.id,nameOf(host(i))].join(' ')).includes(q)
  })
  $('systemLink').innerHTML=p?'<button class="cta" data-parent="'+p+'">'+nameOf(p)+' · Показать систему</button>':''
  bindLinks($('systemLink'))
  list.innerHTML=ids.map(i=>'<button data-id="'+i+'"><span>'+nameOf(i)+'<small>'+nameOf(host(i))+' · '+fmt(moon(i)?.P||27.322)+' сут.</small></span>'+icon('next',17)+'</button>').join('')||'<p>Совпадений нет</p>'
 }
 list.onclick=e=>{
  const btn=e.target.closest('button')
  if(btn){modal.close();choose(+btn.dataset.id)}
 }
 query.oninput=update;filter.onchange=update;update()
}
$('satnav').onclick=()=>directory()
$('atlas').onclick=()=>{
 openPanel('Атлас объектов','<button class="satlink" data-list="0">Все спутники · 465 →</button><div class="grid">'+bodies.map(([name],i)=>'<button>'+thumbs[i]+name+'</button>').join('')+'</div>')
 bindLinks(article)
 article.querySelectorAll('.grid button').forEach((el,i)=>el.onclick=()=>details(i))
}
$('about').onclick=()=>openPanel('О модели','<p>Перетаскивание отключает автоматический облёт. Вернуть его можно в настройках. Потяните сцену для поворота, используйте колесо или два пальца для масштаба. Правая кнопка мыши сдвигает вид. Пробел ставит время на паузу.</p><p>Движок вычисляет взаимное притяжение 15 тел по закону Ньютона. Метод Верле, шаг до 30 минут. Начальные условия на 1 января 2026 года по шкале TDB. Доступны 2026–2030 годы.</p><p>В сравнении с JPL Horizons каждые 10 суток максимальные ошибки векторов положения и скорости меньше 0,45%. Для Луны отсчёт от Земли, для остальных тел от Солнца. Гиганты и Плутон представлены центрами масс их систем.</p><p>Спутники открываются при выборе планеты. Луна входит в основной расчёт. Для 23 других спутников интерполируются векторы Horizons, остальные движутся приближённо по <a href="https://ssd.jpl.nasa.gov/sats/elem/">элементам JPL</a> или оценочной орбите. Эти траектории не включены в проверку 15 тел. Форма и текстуры спутников условны. В обзоре расстояния сжаты, а в физическом масштабе объекты с неизвестными размерами указаны маркерами.</p><p>В обзоре размеры увеличены, у диска Солнца планеты уменьшаются, у каждой орбиты свой масштаб. В настройках доступен единый физический масштаб. Орбиты — мгновенные кеплеровы эллипсы. Сферы WebGL вращаются вокруг оси и освещаются со стороны Солнца. Начальные долготы, ориентации осей и яркость условны. Звёзды взяты из каталога <a href="https://github.com/astronexus/HYG-Database">HYG 4.0</a> (CC BY-SA 4.0), координаты J2000. Для Луны использованы высоты <a href="https://svs.gsfc.nasa.gov/4720/">NASA LOLA</a>. Пояс астероидов и микрорельеф других каменных тел схематичны.</p><p><a href="https://ssd.jpl.nasa.gov/horizons/" target="_blank">NASA JPL Horizons</a> · <a href="https://ssd.jpl.nasa.gov/planets/phys_par.html" target="_blank">Радиусы JPL</a> · Текстуры <a href="https://www.solarsystemscope.com/textures/" target="_blank">Solar System Scope</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>')
$('settings').onclick=$('layers').onclick=()=>{
 openPanel('Настройки сцены',Object.entries({real:'Физический масштаб 1:1',orbitCamera:'Плавный облёт камеры',orbits:'Орбиты',labels:'Названия',belt:'Пояс астероидов',dwarfs:'Карликовые планеты'}).map(([k,v])=>'<label>'+v+'<input type="checkbox" id="'+k+'" '+(view[k]?'checked':'')+'></label>').join('')+'<p>В физическом масштабе радиусы и расстояния соразмерны. Чтобы рассмотреть планету, выберите её в атласе. Условный пояс доступен только в обзоре.</p><button class="cta">Готово</button>')
 $('belt').disabled=view.real
 article.querySelectorAll('input').forEach(el=>el.onchange=()=>{
  view[el.id]=el.checked
  if(el.id==='real'){if(view.focus)focusOn(view.focus);else reset();$('belt').disabled=view.real}
 })
 article.querySelector('button').onclick=()=>modal.close()
}
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
function reset(){if(moon(view.selected))select(host(view.selected));Object.assign(view,initial);if(view.real)view.zoom=.65}
$('reset').onclick=reset
$('home').onclick=()=>{reset();select(3)}
function zoom(m){view.zoom=Math.min(view.real?5e7:3000,Math.max(view.real&&groups[host(view.focus)]?.length ? .00001 : .15,view.zoom*m))}
$('plus').onclick=()=>zoom(1.38)
$('minus').onclick=()=>zoom(1/1.38)
space.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015))}
const pointers=new Map()
let drag=false
const span=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
space.onpointerdown=e=>{space.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);drag=pointers.size>1}
space.oncontextmenu=e=>e.preventDefault()
space.onpointermove=e=>{
 const old=pointers.get(e.pointerId)
 if(!old){view.hover=scene.hit(e.x,e.y);space.style.cursor=view.hover>=0?'pointer':'grab';return}
 const dist=pointers.size===2?span():0
 pointers.set(e.pointerId,e)
 const x=e.x-old.x,y=e.y-old.y
 if(dist){zoom(span()/dist);return}
 if(x||y){drag=true;view.orbitCamera=false}
 if(e.buttons===2){view.x+=x;view.y+=y}
 else{view.yaw+=x*.006;view.pitch=Math.max(-1.57,Math.min(1.57,view.pitch+y*.006))}
}
space.onpointercancel=e=>pointers.delete(e.pointerId)
space.onpointerup=e=>{
 pointers.delete(e.pointerId)
 const i=scene.hit(e.x,e.y)
 if(!drag&&i>=0&&e.button===0)choose(i)
}
let running=false,rate=.25,previous=performance.now()
function play(on){
 running=on
 $('play').title=on?'Пауза':'Запустить'
 $('play').innerHTML=icon(on?'pause':'play')
}
$('play').onclick=()=>play(!running)
function seek(t){
 play(false)
 system.reset();system.advance(Math.max(0,Math.min(limit-1,t)))
}
$('back').onclick=()=>seek(Math.floor(system.t)-1)
$('forward').onclick=()=>seek(Math.floor(system.t)+1)
$('restart').onclick=()=>seek(235)
const rates=['1 ч / с','6 ч / с','1 сут / с','7 сут / с','30 сут / с','90 сут / с']
function speed(i){rate=[1/24,.25,1,7,30,90][i];$('speed').innerHTML=rates[i]+icon('down',16)}
$('speed').onclick=()=>{
 openPanel('Скорость времени',rates.map(label=>'<button>'+label+'</button>').join(''))
 article.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{speed(i);modal.close()})
}
const date=()=>new Date(epoch+Math.floor(system.t)*86400000)
$('calendar').onclick=()=>{
 openPanel('Дата симуляции','<form><label>Дата (TDB)<input type="date" required min="2026-01-01" max="2030-12-31" value="'+date().toISOString().slice(0,10)+'"></label><p>Доступны даты с 2026 по 2030 год.</p><button class="cta">Перейти</button></form>')
 article.querySelector('form').onsubmit=e=>{e.preventDefault();seek((article.querySelector('input').valueAsNumber-epoch)/86400000);modal.close()}
}
addEventListener('keydown',e=>{
 if(modal.open)return
 if(e.code==='Space'){e.preventDefault();play(!running)}
 if(e.key==='Escape')reset()
})
let lastDay=-1
function frame(now){
 if(running&&!modal.open){
  if(view.orbitCamera&&!pointers.size&&view.hover<0)
   view.yaw+=Math.min(.1,Math.max(0,(now-previous)/1000))*.009
  system.advance(Math.min(limit-system.t,Math.max(0,Math.min(.1,(now-previous)/1000))*rate))
  if(system.t>=limit){seek(limit-1)}
 }
 previous=now
 if(Math.floor(system.t)!==lastDay){
  lastDay=Math.floor(system.t)
  $('calendar').innerHTML=icon('calendar',18)+date().toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).replace(' г.','')
 }
 distance(view.selected)
 const state=[innerWidth,innerHeight,system.t,...Object.values(view)].join()
 if(state!==frame.state){scene.draw();frame.state=state}
 requestAnimationFrame(frame)
}
seek(235);select(3);speed(1);play(!matchMedia('(prefers-reduced-motion: reduce)').matches);frame(performance.now())
