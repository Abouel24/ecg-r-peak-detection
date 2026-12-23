const {useState,useMemo,useEffect,useRef}=React;
const SC={'Repos':{d:.1,n:.02,s:.03,a:0,e:0},'Mouvement':{d:.8,n:.12,s:.08,a:0,e:0},'Secteur':{d:.2,n:.03,s:.35,a:0,e:0},'Arythmie':{d:.2,n:.03,s:.05,a:0,e:7},'Signal faible':{d:.35,n:.04,s:.08,a:45,e:4}};
SC['MIT-BIH 100 (réel)']={real:true};
const sigOf=p=>p.real?{x:Float64Array.from(REC.x,v=>v/1000),truth:REC.t}:make(p);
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
const fmt=i=>(i/360).toFixed(1)+' s';
function Trend({pts,pos,lo,hi,color,band}){const X=i=>i/N*600,Y=v=>112-(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)*104;
const vis=pts.filter(p=>p[0]<=pos);
return <><svg viewBox="0 0 600 120" preserveAspectRatio="none">{band&&<rect x="0" width="600" y={Y(band[1])} height={Y(band[0])-Y(band[1])} fill="#17332b" opacity=".6"/>}
<polyline fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" points={vis.map(p=>X(p[0])+','+Y(p[1])).join(' ')}/></svg>
<div className="ax"><span>0 s</span><span>échelle {lo} à {hi}</span><span>60 s</span></div></>}
function exporter(cur){const l=['numero;temps_s;rr_s'];cur.pics.forEach((p,i)=>l.push([i+1,(p/360).toFixed(3),i?cur.rr[i-1].toFixed(3):''].join(';')));
const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([l.join('\n')],{type:'text/csv'}));a.download='pics_R.csv';a.click()}
function Response(){const line=h=>{const p=[];for(let f=0;f<=60;f+=.5){const db=Math.max(-60,20*Math.log10(mag(h,f)/mag(h,10)+1e-9));p.push(f*10+','+(6-db*1.8))}return p.join(' ')};
return <><svg className="big" viewBox="0 0 600 120" preserveAspectRatio="none"><rect x="50" width="100" height="120" fill="#17332b" opacity=".7"/>
<polyline fill="none" stroke="#ff5d6c" strokeWidth="2" vectorEffect="non-scaling-stroke" points={line(OLD)}/><polyline fill="none" stroke="#3dff9a" strokeWidth="2" vectorEffect="non-scaling-stroke" points={line(NEW)}/></svg>
<div className="ax"><span>0 Hz</span><span>bande claire : 5-15 Hz ; échelle 0 à -60 dB</span><span>60 Hz</span></div></>}
function Poincare({rr}){const X=v=>(Math.max(300,Math.min(1500,v))-300)/1200*300;
return <><svg className="sq" viewBox="0 0 300 300"><path d="M0 300L300 0" stroke="#23403a"/>{rr.slice(1).map((v,i)=><circle key={i} cx={X(rr[i])} cy={300-X(v)} r="4" fill="#46d9ff" opacity=".7"/>)}</svg>
<div className="ax"><span>300 ms</span><span>RR(n) en abscisse, RR(n+1) en ordonnée</span><span>1500 ms</span></div></>}
function Compare({current}){const rows=useMemo(()=>Object.keys(SC).map(k=>{const p={...SC[k],q:12},g=sigOf(p);return[k,run(g,{...p,f:'old',t:'fix'}),run(g,{...p,f:'new',t:'ada'})]}),[]);
return <div className="box wide"><b>Les deux chaînes sur 60 s : cinq signaux synthétiques et un enregistrement réel</b><table><thead><tr><th>Scénario</th><th>Sensibilité, seuil fixe</th><th>Sensibilité, améliorée</th><th>Précision, seuil fixe</th><th>Précision, améliorée</th></tr></thead>
<tbody>{rows.map(([k,o,n])=><tr key={k} className={k===current?'sel':''}><td>{k}</td><td>{o.se} %</td><td>{n.se} %</td><td>{o.pp} %</td><td>{n.pp} %</td></tr>)}</tbody></table></div>}
const Btn=({a,f,children})=><button aria-pressed={a} onClick={f}>{children}</button>;
function App(){
const [sc,setSc]=useState('MIT-BIH 100 (réel)'),[imp,setImp]=useState(true),[on,setOn]=useState(true),[sp,setSp]=useState(1),[pos,setPos]=useState(WIN-1),[tab,setTab]=useState('Moniteur');
const R=useMemo(()=>{const p={...SC[sc],q:12},sig=sigOf(p);return{sig,old:run(sig,{...p,f:'old',t:'fix'}),neu:run(sig,{...p,f:'new',t:'ada'})}},[sc]);
const cur=imp?R.neu:R.old;
useEffect(()=>{if(!on)return;let id,last=performance.now();const f=t=>{const d=Math.min(.1,(t-last)/1000);last=t;setPos(v=>(v+Math.round(d*360*sp))%N);id=requestAnimationFrame(f)};id=requestAnimationFrame(f);return()=>cancelAnimationFrame(id)},[on,sp]);
const seen=cur.pics.filter(p=>p<=pos),last=seen.slice(-6),bpm=last.length>1?Math.round(60*360*(last.length-1)/(last[last.length-1]-last[0])):'--';
const beat=seen.length&&pos-seen[seen.length-1]<60;
const alarm=bpm==='--'?'Acquisition':bpm<60?'Fréquence basse':bpm>100?'Fréquence élevée':'Rythme dans la plage 60-100';
const zmax=useMemo(()=>{let m=1;for(let i=200;i<N;i++)m=Math.max(m,cur.z[i]);return m},[cur]);
const hr=cur.pics.slice(5).map((p,i)=>[p,60*360*5/(p-cur.pics[i])]);
const rrPts=cur.rr.map((v,i)=>[cur.pics[i+1],v*1000]);
const rrSeen=cur.rr.filter((v,i)=>cur.pics[i+1]<=pos).map(v=>v*1000);
const mean=rrSeen.reduce((s,v)=>s+v,0)/(rrSeen.length||1);
const sdnn=rrSeen.length>1?Math.round(Math.sqrt(rrSeen.reduce((s,v)=>s+(v-mean)**2,0)/(rrSeen.length-1))):'--';
const rmssd=rrSeen.length>1?Math.round(Math.sqrt(rrSeen.slice(1).reduce((s,v,i)=>s+(v-rrSeen[i])**2,0)/(rrSeen.length-1))):'--';
const events=[...cur.miss.map(p=>[p,'Battement manqué (par rapport à la référence)','#ff5d6c']),...cur.rr.map((v,i)=>[cur.pics[i+1],'Intervalle RR irrégulier : '+Math.round(v*1000)+' ms','#ffd866']).filter((e,i)=>!cur.ok[i])].filter(e=>e[0]<=pos).sort((a,b)=>b[0]-a[0]);
const ymax=useMemo(()=>{let m=.1;for(let i=400;i<N;i++)m=Math.max(m,Math.abs(cur.y[i]));return m*1.05},[cur]);
return <div className="m">
<header><h1>Moniteur ECG <small>{SC[sc].real?'ECG réel rejoué, MIT-BIH n° 100':'signal synthétique'}, pas un dispositif médical</small></h1>
<div><Btn a={!imp} f={()=>setImp(false)}>VHDL + seuil fixe</Btn><Btn a={imp} f={()=>setImp(true)}>Chaîne améliorée</Btn></div></header>
<div className="tabs">{['Moniteur','Analyse','Comparaison'].map(t=><Btn key={t} a={tab===t} f={()=>setTab(t)}>{t}</Btn>)}<em className={alarm.startsWith('Rythme')?'ok':'warn'}>● {alarm}</em></div>
<nav>{Object.keys(SC).map(k=><Btn key={k} a={sc===k} f={()=>{setSc(k);setPos(WIN-1)}}>{k}</Btn>)}<span/>
<Btn a={false} f={()=>setOn(!on)}>{on?'Pause':'Lecture'}</Btn>{[1,2,4].map(v=><Btn key={v} a={sp===v} f={()=>setSp(v)}>×{v}</Btn>)}</nav>
{tab==='Moniteur'&&<><section className="row"><div className="scr"><b className="g">ECG d’entrée (mV), fenêtre de 6 s</b><Sweep data={R.sig.x} color="#3dff9a" pos={pos} h={250} lo={-1} hi={1.8} peaks={cur.pics}/></div>
<div className="num g">Fréquence cardiaque<strong>{bpm}</strong>bpm <i className={beat?'on':''}>♥</i><p>{alarm}</p></div></section>
<section className="row"><div className="scr"><b className="c">Énergie intégrée et seuil (rouge)</b><Sweep data={cur.z} thr={cur.thr} color="#46d9ff" pos={pos} h={150} lo={0} hi={zmax*1.05}/></div>
<div className="num c">Détectés / manqués<strong>{seen.length}<em>/{cur.miss.filter(p=>p<=pos).length}</em></strong>depuis le début</div></section>
<section className="cards">{[['Sensibilité','se',' %'],['Précision','pp',' %'],['Fausses détections','fp',''],['FC moyenne filtrée','clean',' bpm']].map(([l,k,u])=><div key={k}>{l}<strong>{cur[k]}{u}</strong><small>{imp?'VHDL + seuil fixe : '+R.old[k]+u:'Chaîne améliorée : '+R.neu[k]+u}</small></div>)}</section>
</>}
{tab==='Analyse'&&<><section className="row2"><div className="box"><b className="g">Tendance de la fréquence cardiaque (bpm)</b><Trend pts={hr} pos={pos} lo={30} hi={150} color="#3dff9a" band={[60,100]}/></div>
<div className="box"><b className="c">Intervalles RR (ms)</b><Trend pts={rrPts} pos={pos} lo={300} hi={2000} color="#46d9ff"/></div></section>
<section className="row2"><div className="box"><b>Journal des événements ({events.length})</b><ul className="log">{events.length?events.map((e,i)=><li key={i}><time>{fmt(e[0])}</time><span style={{color:e[2]}}>{e[1]}</span></li>):<li>Aucun événement</li>}</ul></div>
<div className="box"><b>Variabilité des intervalles RR détectés</b><div className="st"><div>RR moyen (ms)<strong>{rrSeen.length?Math.round(mean):'--'}</strong></div><div>SDNN (ms)<strong>{sdnn}</strong></div><div>RMSSD (ms)<strong>{rmssd}</strong></div></div>
<p><small>Calculés sur tous les intervalles détectés : un battement manqué les fausse.</small></p><Btn a={false} f={()=>exporter(cur)}>Exporter les pics (CSV)</Btn></div></section>
<div className="box wide"><b className="g">Signal après filtre passe-bande</b><Sweep data={cur.y} color="#c58bff" pos={pos} h={150} lo={-ymax} hi={ymax}/></div>
<section className="row2"><div className="box"><b className="c">Diagramme de Poincaré</b><Poincare rr={rrSeen}/></div>
<div className="box"><b>Réponse des filtres : ancien (rouge), amélioré (vert)</b><Response/></div></section></>}
{tab==='Comparaison'&&<Compare current={sc}/>}
<footer>Temps : {(pos/360).toFixed(1)} s sur 60. Sensibilité et précision portent sur les 60 s. Données réelles : MIT-BIH Arrhythmia Database (PhysioNet, licence ODC-By), première minute de l’enregistrement 100. Projet de M. Azeddagh et Y. Abouelmahassine.</footer>
</div>}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>);
