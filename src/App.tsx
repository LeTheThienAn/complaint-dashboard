import {useEffect,useMemo,useState} from 'react';
import {LayoutDashboard,Layers,Clock,Database,Download,Upload} from 'lucide-react';
import {ResponsiveContainer,LineChart,Line,BarChart,Bar,XAxis,YAxis,Tooltip,CartesianGrid} from 'recharts';
import {load,parseRows,grp,stat,insights,corr,download,R,Row} from './analytics';
const NAV=[['Overview',LayoutDashboard],['Breakdown',Layers],['Response & Satisfaction',Clock],['Data',Database]] as const;
const FIELDS=[['reg','Region'],['ch','Channel'],['type','Complaint type'],['prod','Product category'],['status','Status'],['q','Quarter'],['agent','Agent']] as const;
const ax={stroke:'#64748b',fontSize:11};const tip={contentStyle:{background:'#0a1628',border:'1px solid #1e2d45',borderRadius:8}};
const f1=(v:number)=>isNaN(v)?'N/A':v.toFixed(1);
const Card=({t,children}:any)=><div className="rounded-xl border border-[#1e2d45] bg-gradient-to-br from-[#111c2e] to-[#0d1522] p-4">{t&&<h3 className="mb-3 text-sm font-semibold text-cyan-300">{t}</h3>}{children}</div>;
const Kpi=({l,v,s}:any)=><Card><div className="text-xs text-slate-400">{l}</div><div className="mt-1 text-2xl font-bold">{v}</div><div className="mt-1 text-[10px] text-slate-500">{s}</div></Card>;
const H=({children,h=260}:any)=><div style={{height:h}}><ResponsiveContainer>{children}</ResponsiveContainer></div>;
const Table=({title,rows}:{title:string;rows:ReturnType<typeof grp>})=><Card t={title}><table className="w-full text-sm"><thead className="text-left text-slate-400"><tr><th>Group</th><th>Complaints</th><th className="w-1/3">Satisfied %</th><th>Avg score</th><th>Avg response (d)</th></tr></thead><tbody>{rows.map(r=><tr key={r.k} className="border-t border-[#1e2d45]"><td className="py-1">{r.k}</td><td>{r.n}</td><td><div className="flex items-center gap-2"><div className="h-2 rounded bg-cyan-400" style={{width:`${r.sat*0.6}%`}}/>{f1(r.sat)}</div></td><td>{f1(r.score)}</td><td>{f1(r.rt)}</td></tr>)}</tbody></table></Card>;
export default function App(){
 const [page,setPage]=useState(0);const [raw,setRaw]=useState<Row[]>([]);const [filt,setFilt]=useState<Record<string,string>>({});const [err,setErr]=useState('');
 useEffect(()=>{load(import.meta.env.BASE_URL+'complaints.csv').then(setRaw).catch(()=>setErr('Could not auto-load complaints.csv. Use Data → Upload.'))},[]);
 const P=useMemo(()=>parseRows(raw),[raw]);const all=P.data;
 const rows=useMemo(()=>all.filter(r=>FIELDS.every(([k])=>!filt[k]||(r as any)[k]===filt[k])),[all,filt]);
 const S=stat(rows);const mo=useMemo(()=>grp(rows,r=>r.m).sort((a,b)=>a.k<b.k?-1:1),[rows]);
 const opts=(k:string)=>[...new Set(all.map(r=>(r as any)[k]))].sort();
 const sel='rounded-lg border border-[#1e2d45] bg-[#111c2e] px-2 py-1 text-sm';
 const bk=[['≤1 d',0,1],['1–2 d',1,2],['2–3 d',2,3],['3–4 d',3,4],['4–5 d',4,5],['5–7 d',5,7],['>7 d',7,99]].map(([l,lo,hi]:any)=>{const g=rows.filter(r=>r.rt>lo-(lo===0?1:0)&&r.rt<=hi);return{k:`${l} (${g.length})`,score:g.length?stat(g).score:0}});
 const cnt=(s:string)=>rows.filter(r=>r.status===s).length;
 const body=()=>{
  if(P.missingCols.length)return<Card t="Missing columns">The file lacks: {P.missingCols.join(', ')}</Card>;
  if(page===3)return<div className="space-y-4"><Card t="Data source"><label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-cyan-500/20 px-3 py-2 text-cyan-200"><Upload size={14}/>Upload a different CSV/Excel with the same columns<input type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={async e=>{const f=e.target.files?.[0];if(f)setRaw(await load(f))}}/></label>
   <ul className="mt-3 text-sm text-slate-200"><li>Rows in file: {P.q.total} · used: {P.q.used}</li><li>Duplicate Complaint_IDs removed: {P.q.dup} · invalid dates: {P.q.badDate} · invalid numbers: {P.q.badNum}</li></ul></Card>
   <Card t="Columns & missing values"><table className="w-full text-sm"><tbody>{P.cols.map(c=><tr key={c} className="border-t border-[#1e2d45]"><td className="py-1">{c}</td><td>{P.q.miss[c]} missing</td></tr>)}</tbody></table></Card>
   <Card t="Preview (first 10 rows)"><div className="overflow-auto text-xs"><table><thead><tr>{P.cols.map(c=><th key={c} className="p-1 text-left">{c}</th>)}</tr></thead><tbody>{raw.slice(0,10).map((r,i)=><tr key={i}>{P.cols.map(c=><td key={c} className="p-1">{String(r[c]??'')}</td>)}</tr>)}</tbody></table></div></Card></div>;
  if(!all.length)return<Card>{err||'Loading data…'}</Card>;
  if(page===0)return<div className="space-y-4"><div className="grid grid-cols-4 gap-3">
   <Kpi l="Total Complaints" v={S.n} s="rows after filters"/><Kpi l="Customer Satisfied" v={f1(S.sat)+'%'} s="Customer_Satisfied = Yes ÷ complaints"/>
   <Kpi l="Avg Satisfaction Score" v={f1(S.score)} s="scale 1–5"/><Kpi l="Avg Response Time" v={f1(S.rt)+' days'} s="Response_Time_Days"/>
   <Kpi l="Resolved" v={cnt('Resolved')} s="Status = Resolved"/><Kpi l="Closed" v={cnt('Closed')} s="Status = Closed"/><Kpi l="Pending" v={cnt('Pending')} s="Status = Pending"/><Kpi l="Escalated" v={cnt('Escalated')} s="Status = Escalated"/></div>
   <div className="grid grid-cols-2 gap-3"><Card t="Complaints per Month"><H><BarChart data={mo}><CartesianGrid stroke="#1e2d45"/><XAxis dataKey="k" {...ax}/><YAxis {...ax}/><Tooltip {...tip}/><Bar dataKey="n" fill="#22d3ee"/></BarChart></H></Card>
   <Card t="Satisfied % per Month"><H><LineChart data={mo}><CartesianGrid stroke="#1e2d45"/><XAxis dataKey="k" {...ax}/><YAxis domain={[0,100]} {...ax}/><Tooltip {...tip}/><Line dataKey="sat" stroke="#14b8a6"/></LineChart></H></Card>
   <Card t="Complaints by Type"><H><BarChart data={grp(rows,r=>r.type)} layout="vertical"><XAxis type="number" {...ax}/><YAxis type="category" dataKey="k" width={110} {...ax}/><Tooltip {...tip}/><Bar dataKey="n" fill="#38bdf8"/></BarChart></H></Card>
   <Card t="Complaints by Status"><H><BarChart data={grp(rows,r=>r.status)}><XAxis dataKey="k" {...ax}/><YAxis {...ax}/><Tooltip {...tip}/><Bar dataKey="n" fill="#818cf8"/></BarChart></H></Card></div>
   <Card t="Key findings (computed from the data)"><ul className="list-disc space-y-2 pl-5 text-sm text-slate-200">{insights(rows).map((s,i)=><li key={i}>{s}</li>)}</ul></Card></div>;
  if(page===1)return<div className="grid grid-cols-2 gap-3"><Table title="By Complaint Type" rows={grp(rows,r=>r.type)}/><Table title="By Channel" rows={grp(rows,r=>r.ch)}/><Table title="By Region" rows={grp(rows,r=>r.reg)}/><Table title="By Product Category" rows={grp(rows,r=>r.prod)}/><Table title="By Agent" rows={grp(rows,r=>r.agent)}/><Table title="By Quarter" rows={grp(rows,r=>r.q).sort((a,b)=>a.k<b.k?-1:1)}/></div>;
  return<div className="space-y-4"><div className="grid grid-cols-3 gap-3"><Kpi l="Correlation: response time vs score" v={f1(corr(rows)).replace('N/A','N/A')} s="Pearson r; negative = slower, lower score"/><Kpi l="Low-efficiency share" v={f1(rows.filter(r=>r.eff==='Low').length/Math.max(1,rows.length)*100)+'%'} s="Response_Efficiency = Low"/><Kpi l="Escalated satisfied" v={f1(stat(rows.filter(r=>r.status==='Escalated')).sat)+'%'} s="Status = Escalated"/></div>
   <div className="grid grid-cols-2 gap-3"><Card t="Satisfied % by Response Efficiency"><H><BarChart data={grp(rows,r=>r.eff)}><XAxis dataKey="k" {...ax}/><YAxis domain={[0,100]} {...ax}/><Tooltip {...tip}/><Bar dataKey="sat" fill="#22d3ee"/></BarChart></H></Card>
   <Card t="Satisfied % by Status"><H><BarChart data={grp(rows,r=>r.status)}><XAxis dataKey="k" {...ax}/><YAxis domain={[0,100]} {...ax}/><Tooltip {...tip}/><Bar dataKey="sat" fill="#14b8a6"/></BarChart></H></Card>
   <Card t="Avg Satisfaction Score by Response Time (days in brackets: cases)"><H><BarChart data={bk}><CartesianGrid stroke="#1e2d45"/><XAxis dataKey="k" {...ax}/><YAxis domain={[0,5]} {...ax}/><Tooltip {...tip}/><Bar dataKey="score" fill="#38bdf8" label={{position:"top",fill:"#cbd5e1",fontSize:11,formatter:(v:number)=>v.toFixed(1)}}/></BarChart></H></Card>
   <Card t="Satisfaction Score Distribution"><H><BarChart data={[1,2,3,4,5].map(s=>({k:String(s),n:rows.filter(r=>r.score===s).length}))}><XAxis dataKey="k" {...ax}/><YAxis {...ax}/><Tooltip {...tip}/><Bar dataKey="n" fill="#818cf8"/></BarChart></H></Card></div></div>};
 return<div className="flex min-h-screen"><aside className="w-56 shrink-0 border-r border-[#1e2d45] bg-[#080f1c] p-4"><div className="mb-6 text-lg font-bold text-cyan-300">COMPLAINT INTELLIGENCE</div>{NAV.map(([n,I],i)=><button key={n} onClick={()=>setPage(i)} className={`mb-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm ${page===i?'bg-cyan-500/20 text-cyan-200':'text-slate-400 hover:bg-white/5'}`}><I size={16}/>{n}</button>)}</aside>
 <main className="flex-1 p-5"><header className="mb-4 flex flex-wrap items-center gap-2"><h1 className="mr-auto text-xl font-semibold">{NAV[page][0]}</h1>
  {page<3&&all.length>0&&FIELDS.map(([k,l])=><select key={k} className={sel} value={filt[k]||''} onChange={e=>setFilt({...filt,[k]:e.target.value})}><option value="">All {l}</option>{opts(k).map(o=><option key={o}>{o}</option>)}</select>)}
  {all.length>0&&<button className={sel} onClick={()=>download('filtered_complaints.csv',rows)}><Download size={12} className="inline"/> Export</button>}</header>{body()}</main></div>}
