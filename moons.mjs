import {bodies} from './catalog.mjs'
const {cos,sin,PI,sqrt}=Math, rad=PI/180
export const satellites=[], groups=Array.from({length:15},()=>[])
const russian={
 Dysnomia:'Дисномия',Hiʻiaka:'Хииака',Namaka:'Намака',Phobos:'Фобос',Deimos:'Деймос',Io:'Ио',Europa:'Европа',Ganymede:'Ганимед',Callisto:'Каллисто',Amalthea:'Амальтея',Thebe:'Фива',Metis:'Метида',Adrastea:'Адрастея',Himalia:'Гималия',Elara:'Элара',Pasiphae:'Пасифе',Sinope:'Синопе',Lysithea:'Лиситея',Carme:'Карме',Ananke:'Ананке',Leda:'Леда',
 Mimas:'Мимас',Enceladus:'Энцелад',Tethys:'Тефия',Dione:'Диона',Rhea:'Рея',Titan:'Титан',Hyperion:'Гиперион',Iapetus:'Япет',Phoebe:'Феба',Helene:'Елена',Telesto:'Телесто',Calypso:'Калипсо',Janus:'Янус',Epimetheus:'Эпиметей',Atlas:'Атлас',Prometheus:'Прометей',Pandora:'Пандора',Pan:'Пан',Daphnis:'Дафнис',Pallene:'Паллена',
 Ariel:'Ариэль',Umbriel:'Умбриэль',Titania:'Титания',Oberon:'Оберон',Miranda:'Миранда',Puck:'Пак',Cordelia:'Корделия',Ophelia:'Офелия',Bianca:'Бьянка',Cressida:'Крессида',Desdemona:'Дездемона',Juliet:'Джульетта',Portia:'Порция',Rosalind:'Розалинда',Belinda:'Белинда',Perdita:'Пердита',Mab:'Маб',Cupid:'Купидон',Caliban:'Калибан',Sycorax:'Сикоракса',
 Triton:'Тритон',Nereid:'Нереида',Naiad:'Наяда',Thalassa:'Таласса',Despina:'Деспина',Galatea:'Галатея',Larissa:'Ларисса',Proteus:'Протей',Hippocamp:'Гиппокамп',Charon:'Харон',Styx:'Стикс',Nix:'Никта',Kerberos:'Кербер',Hydra:'Гидра'
}
const poles={6:[40.59,83.54],7:[257.31,-15.18],8:[299.36,43.46],10:[132.99,-6.16]}
let samples
export async function loadMoons(){
 const [catalog,tracks]=await Promise.all([fetch('./moons.json').then(r=>r.json()),fetch('./assets/orbits.bin').then(r=>r.arrayBuffer())])
 initMoons(catalog,new Int16Array(tracks))
}
export function initMoons(catalog,tracks){
 samples=tracks
 groups[3].push(9)
 for(const m of catalog){
  m.index=15+satellites.length
  m.title=russian[m.name]||m.name
  groups[m.parent].push(m.index)
  satellites.push(m)
  const pole=m.pole||poles[m.parent]
  function basis(t){
   const u=rad*(m.w+t),i=rad*m.i,o=rad*m.node
   const x=cos(o)*cos(u)-sin(o)*sin(u)*cos(i),y=sin(o)*cos(u)+cos(o)*sin(u)*cos(i),z=sin(u)*sin(i)
   if(m.frame==='ecliptic'||m.frame==='illustrative')return [x,y,z]
   const a=pole[0]*rad,b=pole[1]*rad,eps=23.439291*rad
   const X=-sin(a)*x-cos(a)*sin(b)*y+cos(a)*cos(b)*z
   const Y=cos(a)*x-sin(a)*sin(b)*y+sin(a)*cos(b)*z
   const Z=cos(b)*y+sin(b)*z
   return [X,Y*cos(eps)+Z*sin(eps),Z*cos(eps)-Y*sin(eps)]
  }
  m.u=basis(0);m.v=basis(90)
 }
}
export const moon=i=>satellites[i-15]
export const host=i=>i===9?3:moon(i)?.parent??i
export const nameOf=i=>moon(i)?.title??bodies[i][0]
export function ellipse(m,E){
 const x=m.a*(cos(E)-m.e),y=m.a*sqrt(1-m.e*m.e)*sin(E)
 return m.u.map((u,j)=>u*x+m.v[j]*y)
}
export function position(m,t){
 if(m.track){
  // Cubic Hermite interpolation with position and velocity in the parent frame.
  const [offset,n,s,v]=m.track,q=t*n/1826,k=Math.min(n-1,Math.floor(q)),h=q-k,g=1-h,b=offset+6*k
  return [0,1,2].map(j=>s*(g*g*(1+2*h)*samples[b+j]+h*h*(1+2*g)*samples[b+6+j])+v*g*h*(g*samples[b+j+3]-h*samples[b+j+9]))
 }
 const M=(m.M*rad+t*2*PI/m.P)%(2*PI)
 let E=m.e>.8?PI:M
 for(let k=0;k<10;k++)E-=(E-m.e*sin(E)-M)/(1-m.e*cos(E))
 return ellipse(m,E)
}
export function orbitalDistance(i,t){return Math.hypot(...position(moon(i),t))}
