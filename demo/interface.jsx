const {useState,useMemo,useEffect,useRef}=React;
const SC={'Repos':{d:.1,n:.02,s:.03,a:0,e:0},'Mouvement':{d:.8,n:.12,s:.08,a:0,e:0},'Secteur':{d:.2,n:.03,s:.35,a:0,e:0},'Arythmie':{d:.2,n:.03,s:.05,a:0,e:7},'Signal faible':{d:.35,n:.04,s:.08,a:45,e:4}};
const WIN=2160;
function Sweep({data,color,pos,h,peaks,lo,hi,thr}){const ref=useRef();
useEffect(()=>{const c=ref.current,r=devicePixelRatio||1,w=c.clientWidth;if(c.width!==Math.round(w*r)){c.width=w*r;c.height=h*r}const g=c.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);
g.lineWidth=1;for(let i=0;i<=30;i++){g.strokeStyle=i%5?'#0c1a16':'#17332b';g.beginPath();g.moveTo(i*w/30,0);g.lineTo(i*w/30,h);g.stroke()}
for(let y=0;y<h;y+=w/30){g.strokeStyle='#0c1a16';g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke()}
const Y=v=>h-8-(v-lo)/(hi-lo)*(h-22),start=pos-pos%WIN,gap=90;
const idx=x=>x<=pos%WIN?start+x:start-WIN+x;
const trace=(a,col,lw)=>{g.strokeStyle=col;g.lineWidth=lw;g.beginPath();let pen=false;for(let x=0;x<WIN;x+=2){const i=idx(x);if(i<0||(x>pos%WIN&&x<pos%WIN+gap)){pen=false;continue}const px=x/WIN*w,py=Y(a[i]);pen?g.lineTo(px,py):g.moveTo(px,py);pen=true}g.stroke()};
if(thr)trace(thr,'#ff5d6c',1);g.shadowColor=color;g.shadowBlur=7;trace(data,color,1.8);g.shadowBlur=0;
if(peaks)for(const p of peaks){const x=p-(p>=start?start:start-WIN);if(x>=0&&x<WIN&&p<=pos&&p>pos-WIN+gap){g.fillStyle='#fff';g.fillText('R',x/WIN*w-3,Math.max(10,Y(data[p])-5))}}});
return <canvas ref={ref} style={{height:h}}/>}
const Btn=({a,f,children})=><button aria-pressed={a} onClick={f}>{children}</button>;
function App(){
const [sc,setSc]=useState('Signal faible'),[imp,setImp]=useState(true),[on,setOn]=useState(true),[sp,setSp]=useState(1),[pos,setPos]=useState(WIN-1);
const R=useMemo(()=>{const p={...SC[sc],q:12},sig=make(p);return{sig,old:run(sig,{...p,f:'old',t:'fix'}),neu:run(sig,{...p,f:'new',t:'ada'})}},[sc]);
const cur=imp?R.neu:R.old;
useEffect(()=>{if(!on)return;let id,last=performance.now();const f=t=>{const d=Math.min(.1,(t-last)/1000);last=t;setPos(v=>(v+Math.round(d*360*sp))%N);id=requestAnimationFrame(f)};id=requestAnimationFrame(f);return()=>cancelAnimationFrame(id)},[on,sp]);
const seen=cur.pics.filter(p=>p<=pos),last=seen.slice(-6),bpm=last.length>1?Math.round(60*360*(last.length-1)/(last[last.length-1]-last[0])):'--';
const beat=seen.length&&pos-seen[seen.length-1]<60;
const alarm=bpm==='--'?'Acquisition':bpm<60?'Fréquence basse':bpm>100?'Fréquence élevée':'Rythme dans la plage 60-100';
const zmax=useMemo(()=>{let m=1;for(let i=200;i<N;i++)m=Math.max(m,cur.z[i]);return m},[cur]);
return <div className="m">
<header><h1>Moniteur ECG <small>simulation, signal synthétique, pas un dispositif médical</small></h1>
<div><Btn a={!imp} f={()=>setImp(false)}>VHDL + seuil fixe</Btn><Btn a={imp} f={()=>setImp(true)}>Chaîne améliorée</Btn></div></header>
<nav>{Object.keys(SC).map(k=><Btn key={k} a={sc===k} f={()=>{setSc(k);setPos(WIN-1)}}>{k}</Btn>)}<span/>
<Btn a={false} f={()=>setOn(!on)}>{on?'Pause':'Lecture'}</Btn>{[1,2,4].map(v=><Btn key={v} a={sp===v} f={()=>setSp(v)}>×{v}</Btn>)}</nav>
<section className="row"><div className="scr"><b className="g">ECG d’entrée (mV), fenêtre de 6 s</b><Sweep data={R.sig.x} color="#3dff9a" pos={pos} h={250} lo={-1} hi={1.8} peaks={cur.pics}/></div>
<div className="num g">Fréquence cardiaque<strong>{bpm}</strong>bpm <i className={beat?'on':''}>♥</i><p>{alarm}</p></div></section>
<section className="row"><div className="scr"><b className="c">Énergie intégrée et seuil (rouge)</b><Sweep data={cur.z} thr={cur.thr} color="#46d9ff" pos={pos} h={150} lo={0} hi={zmax*1.05}/></div>
<div className="num c">Détectés / manqués<strong>{seen.length}<em>/{cur.miss.filter(p=>p<=pos).length}</em></strong>depuis le début</div></section>
<section className="cards">{[['Sensibilité','se',' %'],['Précision','pp',' %'],['Fausses détections','fp',''],['FC moyenne filtrée','clean',' bpm']].map(([l,k,u])=><div key={k}>{l}<strong>{cur[k]}{u}</strong><small>{imp?'VHDL + seuil fixe : '+R.old[k]+u:'Chaîne améliorée : '+R.neu[k]+u}</small></div>)}</section>
<footer>Temps simulé : {(pos/360).toFixed(1)} s sur 60. Les indicateurs du bas portent sur les 60 s. Projet de M. Azeddagh et Y. Abouelmahassine.</footer>
</div>}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
