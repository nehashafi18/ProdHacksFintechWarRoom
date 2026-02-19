import { useState, useRef, useCallback, useEffect } from "react";
import {
  BarChart, Bar, ComposedChart, Area, AreaChart,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine, Cell, Line,
} from "recharts";
import {
  TrendingDown, ShieldAlert, Megaphone,
  FileText, Download, AlertTriangle, Activity, Globe,
  BarChart2, Shield, ChevronRight, CheckCircle,
  XCircle, Clock, ArrowRight, Zap,
} from "lucide-react";

const C = {
  bgApp:"#EEF1F6", bgCard:"#FFFFFF", bgMuted:"#F7F8FA",
  border:"#E4E7EC", borderMd:"#C9CDD6",
  ink:"#0D1117", ink700:"#1E293B", ink500:"#64748B", ink400:"#94A3B8", ink300:"#CBD5E1",
  navy:"#1E3A5F", navyMd:"#2E5589", navyLt:"#EBF2FA", navyBd:"#93C5FD",
  red:"#DC2626", redLt:"#FEF2F2", redBd:"#FECACA",
  amber:"#D97706", amberLt:"#FFFBEB", amberBd:"#FDE68A",
  green:"#059669", greenLt:"#ECFDF5", greenBd:"#A7F3D0",
  chartBlue:"#2563EB", chartNavy:"#1E3A5F", chartRed:"#DC2626",
  chartAmber:"#D97706", chartGreen:"#059669",
};

const delay = ms => new Promise(r => setTimeout(r, ms));
const fmt$ = (v, d=2) => {
  const abs=Math.abs(v), s=v<0?"-":"";
  if(abs>=1e6) return `${s}$${(abs/1e6).toFixed(d)}M`;
  if(abs>=1e3) return `${s}$${(abs/1e3).toFixed(0)}K`;
  return `${s}$${abs}`;
};
const TTS = { background:"#fff", border:`1px solid #E4E7EC`, borderRadius:8, color:"#1E293B", fontSize:11, boxShadow:"0 4px 16px rgba(0,0,0,0.10)" };

function buildData() {
  let seed=7919;
  const lcg=()=>{ seed=(seed*1664525+1013904223)&0xffffffff; return (seed>>>0)/0xffffffff; };

  const waterfallRaw=[
    {category:"Gross Revenue",   amount:0,      type:"revenue"},
    {category:"Interchange",     amount:-22000, type:"cost"},
    {category:"Server & Infra",  amount:-87000, type:"cost"},
    {category:"KYC/Compliance",  amount:-43000, type:"cost"},
    {category:"Fraud Reserves",  amount:-16000, type:"cost"},
    {category:"Marketing",       amount:-62000, type:"cost"},
    {category:"Net Margin",      amount:-230000,type:"net"},
  ];
  let running=0;
  const waterfall=waterfallRaw.map(d=>{
    const bar={...d,base:running,absAmount:Math.abs(d.amount)};
    if(d.type!=="net") running+=d.amount;
    return bar;
  });

  const SEED_CASH=3000000; let cumBurn=0;
  const burnData=Array.from({length:13},(_,t)=>{
    const mb=Math.round(416000*Math.pow(1.055,t));
    cumBurn+=mb;
    const rem=SEED_CASH-cumBurn;
    return {month:`M${t}`,monthlyBurn:mb,remainingCash:Math.max(0,rem),insolvent:rem<0};
  });
  const deathMonth=burnData.findIndex(d=>d.insolvent);

  const monteCarlo=Array.from({length:13},(_,t)=>{
    const paths=Array.from({length:300},()=>{
      const vol=(lcg()-0.5)*90000*Math.sqrt(t+1);
      return -(416000*Math.pow(1.055,t))+vol;
    }).sort((a,b)=>a-b);
    return {month:`M${t}`,p10:Math.round(paths[30]),p50:Math.round(paths[150]),p90:Math.round(paths[270])};
  });

  const radarData=[
    {axis:"AML/KYC",risk:88,safe:40},{axis:"GDPR",risk:92,safe:40},
    {axis:"SEC/FINRA",risk:71,safe:40},{axis:"PCI-DSS",risk:85,safe:40},
    {axis:"Smart Contract",risk:62,safe:40},{axis:"Phishing",risk:78,safe:40},
  ];

  const jurisdictions=[
    {name:"United States",status:"grey",detail:"FinCEN required. SEC scrutiny high."},
    {name:"EU (MiCA)",status:"blocked",detail:"MiCA non-compliant. GDPR Day 1."},
    {name:"United Kingdom",status:"grey",detail:"FCA authorization needed."},
    {name:"Switzerland",status:"safe",detail:"FINMA sandbox eligible."},
    {name:"Singapore",status:"safe",detail:"MAS path exists. ~6 months."},
    {name:"Japan",status:"grey",detail:"FSA complex. 12-18 months."},
    {name:"UAE / Dubai",status:"safe",detail:"VARA framework. Feasible."},
    {name:"Australia",status:"grey",detail:"ASIC + DCE registration."},
    {name:"Canada",status:"grey",detail:"FINTRAC + MSB rules."},
    {name:"India",status:"blocked",detail:"RBI restrictions. High risk."},
    {name:"China",status:"blocked",detail:"PBOC ban. Prohibited."},
    {name:"Russia",status:"blocked",detail:"OFAC sanctions. No."},
  ];

  const shocks={0:50,1:15,3:-45,7:-30,12:18,15:-55,18:-10,22:-25,25:8,28:-20};
  const sentiment=Array.from({length:31},(_,day)=>{
    const base=50-day*1.5, shock=shocks[day]??0;
    const noise=Math.sin(day*1.9)*7+Math.cos(day*2.7)*4;
    return {day:`D${day}`,score:Math.max(-100,Math.min(100,Math.round(base+shock+noise))),hasShock:!!shocks[day]};
  });

  return {waterfall,burnData,deathMonth,monteCarlo,radarData,jurisdictions,sentiment,
    survivalProbability:8,monthlyBurn:416000,
    projectName:"CryptoPay Debit — Zero-Fee Model",
    reportDate:new Date().toLocaleDateString("en-US",{year:"numeric",month:"long",day:"numeric"})};
}

function useTypewriter(text,{speedMs=25,enabled=true}={}){
  const [disp,setDisp]=useState(""); const [done,setDone]=useState(false);
  const idx=useRef(0); const tmr=useRef(null);
  useEffect(()=>{
    clearInterval(tmr.current); idx.current=0;
    if(!enabled||!text){setDisp(text??"");setDone(true);return;}
    setDisp("");setDone(false);
    tmr.current=setInterval(()=>{
      idx.current+=1; setDisp(text.slice(0,idx.current));
      if(idx.current>=text.length){clearInterval(tmr.current);setDone(true);}
    },speedMs);
    return()=>clearInterval(tmr.current);
  },[text,speedMs,enabled]);
  return{displayed:disp,isDone:done};
}

function Card({children,style,title,badge}){
  return(
    <div style={{background:C.bgCard,border:`1px solid ${C.border}`,borderRadius:10,boxShadow:"0 1px 4px rgba(0,0,0,0.05)",overflow:"hidden",...style}}>
      {title&&<div style={{padding:"11px 16px",borderBottom:`1px solid ${C.border}`,display:"flex",alignItems:"center",justifyContent:"space-between"}}>
        <span style={{fontSize:10,fontWeight:700,color:C.ink500,letterSpacing:"0.08em",textTransform:"uppercase"}}>{title}</span>
        {badge}
      </div>}
      <div style={{padding:16}}>{children}</div>
    </div>
  );
}

function Pill({label,value,color,bg,border}){
  return(
    <div style={{padding:"9px 12px",background:bg||C.bgMuted,borderRadius:8,border:`1px solid ${border||C.border}`,flex:1,minWidth:0}}>
      <div style={{fontSize:9,color:C.ink400,fontWeight:600,letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:3,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{label}</div>
      <div style={{fontSize:16,fontWeight:800,color:color||C.ink,fontFamily:"monospace"}}>{value}</div>
    </div>
  );
}

// ── WAR ROOM TAB ─────────────────────────────────────────────────────────────
const SCRIPT=[
  {id:"t1",agentId:"CFO",type:"primary",roundLabel:"Round 1 — Opening Strikes",
   speech:`The unit economics of this product are terminal.\n\nZero-fee crypto debit means we absorb every cost in the payment stack. Blended cost: $0.74 per transaction against zero revenue. At 250,000 monthly transactions: $185,000 variable loss plus $231,000 fixed opex. Monthly burn: $416,000.\n\nAnnualise with 15% MoM growth and Year-1 P&L is negative $4.99 million. No Basel III Tier-1 compliance. No Series A.`,
   stressDelta:{CFO:10,CISO:5,PR:8},note:"$416k/mo burn · $4.99M Year-1"},
  {id:"t2",agentId:"CISO",type:"primary",roundLabel:null,
   speech:`That $416,000 burn includes zero for penetration testing, zero for WAF, zero for the PCI-DSS Level 1 audit legally required. Actual burn: $494,000.\n\nThe product's real monetization is user transaction metadata — GDPR Article 9 on day one. ISO 8583 Field 48 is unvalidated. I can drain every account in 90 seconds. KYC is a JPEG comparison.`,
   stressDelta:{CFO:5,CISO:15,PR:12},note:"$416k → $494k · GDPR/PCI flagged"},
  {id:"t3",agentId:"PR",type:"primary",roundLabel:null,
   speech:`Let me translate: the CFO admits we lose $4.99M in Year One. The CISO adds $78K/month. KYC is a JPEG bypass for $40.\n\nWhen this leaks — TechCrunch in six hours. FCA investigation Tuesday. SEC Section 21(a) Thursday. Class action Friday. We haven't processed a single transaction and we're already a catastrophe case study.`,
   stressDelta:{CFO:8,CISO:6,PR:20},note:"$4.99M + $494k cross-cited"},
  {id:"t4",agentId:"CFO",type:"interrupt",target:"CISO",roundLabel:"Round 2 — Cross-Examination",
   speech:`Fine. Price the CISO's requirements:\n\nPCI-DSS Level 1: $50K. WAF: $3,200/mo. Pen testing: $28K/yr. ISO 8583 validation: $180K + $60K/mo AWS.\n\nSecurity total: $78,200/month. New burn: $494,200. Year-1 hole: $5.72M.`,
   stressDelta:{CFO:8,CISO:18,PR:5},note:"Security priced → $5.72M"},
  {id:"t5",agentId:"CISO",type:"reaction",target:"CFO",roundLabel:null,
   speech:`$5.72M is the floor, not the ceiling.\n\nWithout layered identity verification, bot farms arrive in week four. By Week 24: 79,000 synthetic accounts vs 52,000 real users. Each farms $200 in perks. That's $15.8M in fraudulent redemptions.\n\n$5.72M + $15.8M = $21.52M Year-1 exposure.`,
   stressDelta:{CFO:15,CISO:10,PR:10},note:"$5.72M → $21.52M with fraud"},
  {id:"t6",agentId:"PR",type:"reaction",target:"both",roundLabel:null,
   speech:`Final tally:\n\nOperating loss: $5.72M. Bot fraud: $15.8M. GDPR fine: $21.8M. FCA review: $1.2M. SEC Wells Notice: $600K.\n\nTotal before our first legitimate transaction: $45.12 million. Against zero revenue.\n\nBury this idea. Every number is a future subpoena.`,
   stressDelta:{CFO:10,CISO:8,PR:25},note:"All figures → $45.12M"},
];
const AGENTS=[
  {id:"CFO",name:"Quant",title:"CFO · Unit Economics",color:C.navy,bgLight:C.navyLt,Icon:TrendingDown},
  {id:"CISO",name:"BlackHat",title:"CISO · Security",color:C.red,bgLight:C.redLt,Icon:ShieldAlert},
  {id:"PR",name:"Echo",title:"PR · Scrutiny",color:C.amber,bgLight:C.amberLt,Icon:Megaphone},
];
const INIT_S={CFO:35,CISO:55,PR:65};

function Bubble({agent,text,isInt}){
  const{displayed,isDone}=useTypewriter(text,{speedMs:25,enabled:!!text});
  if(!text) return null;
  return(
    <div style={{position:"absolute",bottom:"calc(100% + 10px)",left:"50%",transform:"translateX(-50%)",
      background:C.bgCard,border:`1px solid ${agent.color}44`,borderRadius:10,padding:"12px 14px",
      width:320,maxWidth:"min(320px,85vw)",maxHeight:240,overflowY:"auto",zIndex:200,
      boxShadow:`0 8px 28px rgba(0,0,0,0.12)`}}>
      {isInt&&<div style={{fontSize:9,fontWeight:700,color:agent.color,letterSpacing:"0.12em",textTransform:"uppercase",marginBottom:6,background:agent.bgLight,padding:"2px 7px",borderRadius:4,display:"inline-block"}}>⚡ Interrupt</div>}
      <p style={{margin:0,fontSize:11,lineHeight:1.7,color:C.ink700,whiteSpace:"pre-wrap"}}>
        {displayed}{!isDone&&<span style={{color:agent.color,fontWeight:700}}>|</span>}
      </p>
      <div style={{position:"absolute",bottom:-6,left:"50%",transform:"translateX(-50%) rotate(45deg)",width:10,height:10,background:C.bgCard,border:`1px solid ${agent.color}33`,borderTop:"none",borderLeft:"none"}}/>
    </div>
  );
}

function ACard({agent,activeTurn,stress}){
  const act=activeTurn?.agentId===agent.id;
  const sc=stress>80?C.red:stress>55?C.amber:C.green;
  const{Icon}=agent;
  return(
    <div style={{position:"relative",display:"flex",flexDirection:"column",alignItems:"center",gap:7,flex:1,padding:"12px 6px",borderRadius:10,border:`1px solid ${act?agent.color+"55":C.border}`,background:act?agent.bgLight:C.bgCard,transition:"all 0.3s"}}>
      {act&&activeTurn?.speech&&<Bubble agent={agent} text={activeTurn.speech} isInt={activeTurn.type==="interrupt"}/>}
      <div style={{width:48,height:48,borderRadius:11,border:`2px solid ${act?agent.color:C.border}`,background:act?agent.bgLight:C.bgMuted,display:"flex",alignItems:"center",justifyContent:"center",boxShadow:act?`0 0 0 4px ${agent.color}22`:"none",transition:"all 0.3s"}}>
        <Icon size={20} color={act?agent.color:C.ink400} strokeWidth={1.8}/>
      </div>
      <div style={{textAlign:"center"}}>
        <div style={{fontSize:10,fontWeight:700,color:act?agent.color:C.ink700}}>{agent.name}</div>
        <div style={{fontSize:8,color:C.ink400,marginTop:1}}>{agent.title.split(" · ")[1]}</div>
      </div>
      <div style={{width:"100%",maxWidth:80}}>
        <div style={{display:"flex",justifyContent:"space-between",marginBottom:2}}>
          <span style={{fontSize:7,color:C.ink400,textTransform:"uppercase",letterSpacing:"0.06em"}}>Stress</span>
          <span style={{fontSize:8,fontWeight:700,color:sc}}>{stress}%</span>
        </div>
        <div style={{height:3,background:C.bgMuted,borderRadius:2,overflow:"hidden"}}>
          <div style={{height:"100%",width:`${stress}%`,background:sc,borderRadius:2,transition:"width 0.7s"}}/>
        </div>
      </div>
    </div>
  );
}

function TEntry({entry}){
  if(entry.type==="divider") return(
    <div style={{display:"flex",alignItems:"center",gap:8,padding:"8px 0 4px"}}>
      <div style={{flex:1,height:1,background:C.border}}/><span style={{fontSize:8,color:C.ink400,fontWeight:600,letterSpacing:"0.12em",textTransform:"uppercase",whiteSpace:"nowrap"}}>{entry.text}</span><div style={{flex:1,height:1,background:C.border}}/>
    </div>
  );
  const ag=AGENTS.find(a=>a.id===entry.agentId);
  const{Icon}=ag;
  return(
    <div style={{padding:"9px 11px",borderRadius:8,border:`1px solid ${C.border}`,background:C.bgCard,marginBottom:7}}>
      <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:5}}>
        <div style={{width:22,height:22,borderRadius:6,background:ag.bgLight,display:"flex",alignItems:"center",justifyContent:"center"}}><Icon size={11} color={ag.color}/></div>
        <span style={{fontSize:10,fontWeight:700,color:ag.color}}>{ag.name}</span>
        {entry.isInt&&<span style={{fontSize:8,fontWeight:700,color:C.amber,background:C.amberLt,border:`1px solid ${C.amberBd}`,padding:"1px 5px",borderRadius:4}}>Interrupt</span>}
        {entry.note&&<span style={{fontSize:8,color:C.ink400,marginLeft:"auto"}}>{entry.note}</span>}
      </div>
      <p style={{margin:0,fontSize:10,color:C.ink500,lineHeight:1.6,whiteSpace:"pre-wrap",maxHeight:64,overflowY:"auto"}}>{entry.text}</p>
    </div>
  );
}

function WarRoomTab(){
  const[phase,setPhase]=useState("idle");
  const[active,setActive]=useState(null);
  const[stress,setStress]=useState(INIT_S);
  const[log,setLog]=useState([]);
  const logRef=useRef(null);
  useEffect(()=>{if(logRef.current) logRef.current.scrollTop=logRef.current.scrollHeight;},[log]);

  const runTurn=useCallback(async(i)=>{
    if(i>=SCRIPT.length){setActive(null);setPhase("done");return;}
    const t=SCRIPT[i];
    if(t.roundLabel) setLog(p=>[...p,{type:"divider",text:t.roundLabel}]);
    setActive({...t,speech:""});
    await delay(600);
    setActive({...t,speech:t.speech});
    await delay(Math.max(t.speech.length*25+1800,3200));
    setActive(null);
    setLog(p=>[...p,{type:"speech",agentId:t.agentId,text:t.speech,isInt:t.type==="interrupt",note:t.note}]);
    setStress(p=>({CFO:Math.min(100,p.CFO+(t.stressDelta?.CFO??0)),CISO:Math.min(100,p.CISO+(t.stressDelta?.CISO??0)),PR:Math.min(100,p.PR+(t.stressDelta?.PR??0))}));
    await delay(600);
    runTurn(i+1);
  },[]);

  const start=()=>{setPhase("sim");setStress(INIT_S);setLog([]);setActive(null);setTimeout(()=>runTurn(0),400);};
  const reset=()=>{setPhase("idle");setStress(INIT_S);setLog([]);setActive(null);};

  return(
    <div>
      <div style={{display:"flex",gap:8,marginBottom:14}}>
        {[{l:"Total Exposure",v:"$45.12M",c:C.red,bg:C.redLt,bd:C.redBd},{l:"Monthly Burn",v:"$416K",c:C.amber,bg:C.amberLt,bd:C.amberBd},{l:"Year-1 Loss",v:"$4.99M",c:C.red,bg:C.redLt,bd:C.redBd},{l:"Survival Score",v:"8/100",c:C.navy,bg:C.navyLt,bd:C.navyBd}].map(s=><Pill key={s.l} label={s.l} value={s.v} color={s.c} bg={s.bg} border={s.bd}/>)}
      </div>
      {phase==="idle"&&(
        <Card style={{textAlign:"center",padding:40}}>
          <div style={{width:56,height:56,borderRadius:14,background:C.navyLt,border:`2px solid ${C.navyBd}`,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 14px"}}><Activity size={26} color={C.navy}/></div>
          <h2 style={{fontSize:18,fontWeight:800,color:C.ink,marginBottom:8,marginTop:0}}>Red Team Session Ready</h2>
          <p style={{fontSize:12,color:C.ink500,maxWidth:380,margin:"0 auto 22px",lineHeight:1.7}}>3 specialist agents dissect the zero-fee model over 6 turns, citing each other's exact figures.</p>
          <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:24}}>
            {AGENTS.map(a=>{const{Icon}=a;return(
              <div key={a.id} style={{padding:"10px 14px",borderRadius:10,border:`1px solid ${a.color}33`,background:a.bgLight,flex:1,maxWidth:140,textAlign:"center"}}>
                <div style={{width:36,height:36,borderRadius:9,background:a.bgLight,border:`1px solid ${a.color}44`,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 7px"}}><Icon size={18} color={a.color} strokeWidth={1.8}/></div>
                <div style={{fontSize:10,fontWeight:700,color:a.color}}>{a.name}</div>
                <div style={{fontSize:8,color:C.ink400,marginTop:2}}>{a.title.split(" · ")[1]}</div>
              </div>
            );})}
          </div>
          <button onClick={start} style={{padding:"11px 28px",background:C.navy,color:"#FFF",border:"none",borderRadius:9,fontSize:12,fontWeight:700,cursor:"pointer",letterSpacing:"0.02em"}}>Begin Session →</button>
        </Card>
      )}
      {(phase==="sim"||phase==="done")&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 300px",gap:14}}>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            <Card><div style={{display:"flex",gap:7}}>{AGENTS.map(a=><ACard key={a.id} agent={a} activeTurn={active} stress={stress[a.id]}/>)}</div></Card>
            {phase==="done"&&(
              <div style={{padding:"12px 14px",background:C.redLt,border:`1px solid ${C.redBd}`,borderRadius:10,display:"flex",alignItems:"center",gap:12}}>
                <div style={{width:40,height:40,borderRadius:9,background:C.red,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><AlertTriangle size={20} color="#FFF"/></div>
                <div>
                  <div style={{fontSize:9,fontWeight:700,color:C.red,letterSpacing:"0.1em",textTransform:"uppercase",marginBottom:2}}>Kill Team Unanimous</div>
                  <div style={{fontSize:12,fontWeight:700,color:"#991B1B"}}>$45.12M exposure · Zero revenue · Project terminated</div>
                </div>
                <button onClick={reset} style={{marginLeft:"auto",padding:"6px 12px",background:"transparent",border:`1px solid ${C.redBd}`,color:C.red,borderRadius:7,fontSize:10,cursor:"pointer",fontWeight:600,whiteSpace:"nowrap"}}>Reset</button>
              </div>
            )}
          </div>
          <Card title="Live Transcript">
            <div ref={logRef} style={{maxHeight:420,overflowY:"auto"}}>
              {log.map((e,i)=><TEntry key={i} entry={e}/>)}
              {phase==="sim"&&active&&!active.speech&&<div style={{display:"flex",gap:4,padding:6}}>{[0,1,2].map(i=>{const a=AGENTS.find(x=>x.id===active.agentId);return <div key={i} style={{width:6,height:6,borderRadius:"50%",background:a?.color,opacity:0.7}}/>;})}</div>}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

// ── FINANCIAL TAB ─────────────────────────────────────────────────────────────
function Gauge({p}){
  const R=78,cx=100,cy=98;
  const rad=d=>(d*Math.PI)/180;
  const arc=(s,e,r)=>{const sx=cx+r*Math.cos(rad(s)),sy=cy+r*Math.sin(rad(s)),ex=cx+r*Math.cos(rad(e)),ey=cy+r*Math.sin(rad(e));return `M${sx},${sy} A${r},${r} 0 ${e-s>180?1:0} 1 ${ex},${ey}`;};
  const nd=180-p*1.8, nx=cx+66*Math.cos(rad(nd)), ny=cy+66*Math.sin(rad(nd));
  return(
    <div style={{textAlign:"center"}}>
      <svg width="200" height="116" viewBox="0 0 200 116">
        <path d={arc(180,0,R)} fill="none" stroke="#E4E7EC" strokeWidth={16}/>
        <path d={arc(180,180-40*1.8,R)} fill="none" stroke={C.red} strokeWidth={16} strokeOpacity={0.6}/>
        <path d={arc(180-40*1.8,180-70*1.8,R)} fill="none" stroke={C.amber} strokeWidth={16} strokeOpacity={0.5}/>
        <path d={arc(180-70*1.8,0,R)} fill="none" stroke={C.green} strokeWidth={16} strokeOpacity={0.4}/>
        <path d={arc(180,nd,R)} fill="none" stroke={C.red} strokeWidth={16} strokeLinecap="round"/>
        <line x1={cx} y1={cy} x2={nx} y2={ny} stroke={C.ink} strokeWidth={2.5} strokeLinecap="round"/>
        <circle cx={cx} cy={cy} r={5} fill={C.ink}/>
        <text x="20" y="106" fontSize="9" fill={C.red} fontWeight="700">0%</text>
        <text x="86" y="20" fontSize="9" fill={C.amber} fontWeight="700">50%</text>
        <text x="162" y="106" fontSize="9" fill={C.green} fontWeight="700">100%</text>
      </svg>
      <div style={{fontSize:30,fontWeight:900,color:C.red,fontFamily:"monospace",marginTop:-6}}>{p}%</div>
      <div style={{fontSize:10,color:C.ink500,marginTop:1}}>Survival Probability</div>
    </div>
  );
}

function FinancialTab({data}){
  return(
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"flex",gap:8}}>
        {[{l:"Monthly Burn",v:fmt$(data.monthlyBurn),c:C.red,bg:C.redLt,bd:C.redBd},
          {l:"Death Date",v:`Month ${data.deathMonth}`,c:C.red,bg:C.redLt,bd:C.redBd},
          {l:"Year-1 Net",v:"-$4.99M",c:C.red,bg:C.redLt,bd:C.redBd},
          {l:"Contribution/Txn",v:"-$0.74",c:C.amber,bg:C.amberLt,bd:C.amberBd},
          {l:"P50 M12",v:fmt$(data.monteCarlo[12].p50),c:C.red,bg:C.redLt,bd:C.redBd}
        ].map(s=><Pill key={s.l} label={s.l} value={s.v} color={s.c} bg={s.bg} border={s.bd}/>)}
      </div>

      <div style={{display:"grid",gridTemplateColumns:"1fr 260px",gap:14}}>
        <Card title="Unit Economics Waterfall — Monthly Cost Breakdown">
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={data.waterfall} margin={{top:4,right:12,left:4,bottom:4}} barCategoryGap="28%">
              <CartesianGrid strokeDasharray="3 6" stroke={C.border} vertical={false}/>
              <XAxis dataKey="category" tick={{fill:C.ink400,fontSize:8}} axisLine={false} tickLine={false} interval={0} angle={-15} textAnchor="end" height={44}/>
              <YAxis tickFormatter={v=>fmt$(v,0)} tick={{fill:C.ink400,fontSize:8}} axisLine={false} tickLine={false} width={50}/>
              <Tooltip contentStyle={TTS} formatter={v=>[fmt$(v),"Amount"]}/>
              <ReferenceLine y={0} stroke={C.borderMd} strokeDasharray="4 2"/>
              <Bar dataKey="base" stackId="w" fill="transparent" legendType="none"/>
              <Bar dataKey="absAmount" stackId="w" radius={[4,4,0,0]} name="Amount">
                {data.waterfall.map((e,i)=><Cell key={i} fill={e.type==="revenue"?C.chartGreen:e.type==="net"?C.chartNavy:i<=2?C.chartRed:C.chartAmber}/>)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Risk Tolerance Gauge">
          <Gauge p={data.survivalProbability}/>
          <div style={{marginTop:10,padding:"8px 10px",background:C.redLt,borderRadius:8,border:`1px solid ${C.redBd}`,textAlign:"center"}}>
            <div style={{fontSize:9,fontWeight:700,color:C.red,letterSpacing:"0.08em"}}>KILL PROJECT</div>
            <div style={{fontSize:9,color:"#991B1B",marginTop:1}}>Below 15% viability threshold</div>
          </div>
        </Card>
      </div>

      <Card title="Burn Rate vs. Runway — Cash Depletion Forecast" badge={<span style={{fontSize:8,fontWeight:700,color:C.red,background:C.redLt,border:`1px solid ${C.redBd}`,padding:"2px 7px",borderRadius:10}}>INSOLVENT M{data.deathMonth}</span>}>
        <ResponsiveContainer width="100%" height={200}>
          <ComposedChart data={data.burnData} margin={{top:4,right:12,left:4,bottom:4}}>
            <defs>
              <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.chartBlue} stopOpacity={0.18}/><stop offset="100%" stopColor={C.chartBlue} stopOpacity={0.02}/></linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" stroke={C.border} vertical={false}/>
            <XAxis dataKey="month" tick={{fill:C.ink400,fontSize:8}} axisLine={false} tickLine={false}/>
            <YAxis yAxisId="c" tickFormatter={v=>fmt$(v,1)} tick={{fill:C.ink400,fontSize:8}} axisLine={false} tickLine={false} width={54}/>
            <YAxis yAxisId="b" orientation="right" tickFormatter={v=>fmt$(v,0)} tick={{fill:C.ink400,fontSize:8}} axisLine={false} tickLine={false} width={48}/>
            <Tooltip contentStyle={TTS} formatter={(v,n)=>[fmt$(v),n]}/>
            <Legend wrapperStyle={{fontSize:9,color:C.ink500}}/>
            <ReferenceLine yAxisId="c" y={0} stroke={C.red} strokeDasharray="5 3" label={{value:"Insolvency",fill:C.red,fontSize:8,position:"insideTopLeft"}}/>
            <Area yAxisId="c" type="monotone" dataKey="remainingCash" fill="url(#cg)" stroke={C.chartBlue} strokeWidth={2} name="Remaining Cash"/>
            <Bar yAxisId="b" dataKey="monthlyBurn" fill={C.chartAmber} fillOpacity={0.7} name="Monthly Burn" radius={[3,3,0,0]}/>
          </ComposedChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Monte Carlo Simulation — P10 / P50 / P90 Net Income Fan">
        <ResponsiveContainer width="100%" height={200}>
          <ComposedChart data={data.monteCarlo} margin={{top:4,right:12,left:4,bottom:4}}>
            <defs>
              <linearGradient id="fg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.chartBlue} stopOpacity={0.14}/><stop offset="100%" stopColor={C.chartBlue} stopOpacity={0.02}/></linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 6" stroke={C.border} vertical={false}/>
            <XAxis dataKey="month" tick={{fill:C.ink400,fontSize:8}} axisLine={false} tickLine={false}/>
            <YAxis tickFormatter={v=>fmt$(v)} tick={{fill:C.ink400,fontSize:8}} axisLine={false} tickLine={false} width={56}/>
            <Tooltip contentStyle={TTS} formatter={(v,n)=>[fmt$(v),n]}/>
            <Legend wrapperStyle={{fontSize:9,color:C.ink500}}/>
            <ReferenceLine y={0} stroke={C.borderMd} strokeDasharray="4 2"/>
            <Area type="monotone" dataKey="p90" fill="url(#fg)" stroke={C.chartBlue} strokeWidth={0.5} strokeDasharray="4 2" strokeOpacity={0.5} name="P90 Best Case"/>
            <Area type="monotone" dataKey="p10" fill="#fff" stroke={C.chartBlue} strokeWidth={0.5} strokeDasharray="4 2" strokeOpacity={0.5} name="P10 Worst Case"/>
            <Line type="monotone" dataKey="p50" stroke={C.chartNavy} strokeWidth={2.5} dot={false} name="P50 Base Case" activeDot={{r:4,fill:C.chartNavy,stroke:"#fff",strokeWidth:2}}/>
          </ComposedChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

// ── RISK TAB ─────────────────────────────────────────────────────────────────
function RiskTab({data}){
  const[hov,setHov]=useState(null);
  const sm={safe:{label:"Safe",color:C.green,bg:C.greenLt,border:C.greenBd,Icon:CheckCircle},grey:{label:"Grey Zone",color:C.amber,bg:C.amberLt,border:C.amberBd,Icon:Clock},blocked:{label:"Blocked",color:C.red,bg:C.redLt,border:C.redBd,Icon:XCircle}};
  return(
    <div style={{display:"flex",flexDirection:"column",gap:14}}>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        <Card title="Regulatory Risk Radar — 6-Axis">
          <ResponsiveContainer width="100%" height={260}>
            <RadarChart data={data.radarData} margin={{top:10,right:20,left:20,bottom:10}}>
              <PolarGrid stroke={C.border}/>
              <PolarAngleAxis dataKey="axis" tick={{fill:C.ink700,fontSize:9,fontWeight:600}}/>
              <PolarRadiusAxis angle={30} domain={[0,100]} tick={{fill:C.ink400,fontSize:7}} tickCount={4}/>
              <Tooltip contentStyle={TTS}/>
              <Radar name="Safe Threshold" dataKey="safe" stroke={C.green} strokeWidth={1.5} fill={C.green} fillOpacity={0.08} strokeDasharray="5 3"/>
              <Radar name="Risk Score" dataKey="risk" stroke={C.red} strokeWidth={2} fill={C.red} fillOpacity={0.18}/>
              <Legend wrapperStyle={{fontSize:9,color:C.ink500}}/>
            </RadarChart>
          </ResponsiveContainer>
          <div style={{display:"flex",flexDirection:"column",gap:5,marginTop:6}}>
            {data.radarData.map(d=>(
              <div key={d.axis} style={{display:"flex",alignItems:"center",gap:7}}>
                <span style={{fontSize:9,color:C.ink500,width:100,flexShrink:0}}>{d.axis}</span>
                <div style={{flex:1,height:4,background:C.bgMuted,borderRadius:3,overflow:"hidden"}}>
                  <div style={{height:"100%",width:`${d.risk}%`,background:d.risk>75?C.red:d.risk>50?C.amber:C.green,borderRadius:3}}/>
                </div>
                <span style={{fontSize:9,fontWeight:700,color:d.risk>75?C.red:d.risk>50?C.amber:C.green,width:24,textAlign:"right"}}>{d.risk}</span>
              </div>
            ))}
          </div>
        </Card>
        <div style={{display:"flex",flexDirection:"column",gap:12}}>
          <Card title="Compliance Risk Summary">
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {[{l:"GDPR Violations",v:"3 breaches",c:C.red},{l:"PCI-DSS Status",v:"Non-compliant",c:C.red},{l:"AML/KYC Rating",v:"Inadequate",c:C.red},{l:"SEC Scrutiny",v:"Elevated",c:C.amber},{l:"FCA Position",v:"Auth. required",c:C.amber},{l:"Smart Contract",v:"Unaudited",c:C.amber}].map(r=>(
                <div key={r.l} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"6px 9px",background:C.bgMuted,borderRadius:7}}>
                  <span style={{fontSize:10,color:C.ink700,fontWeight:500}}>{r.l}</span>
                  <span style={{fontSize:10,fontWeight:700,color:r.c}}>{r.v}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Sentiment Volatility — 30-Day Launch">
            <ResponsiveContainer width="100%" height={155}>
              <ComposedChart data={data.sentiment} margin={{top:4,right:6,left:0,bottom:0}}>
                <defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={C.chartBlue} stopOpacity={0.2}/><stop offset="100%" stopColor={C.chartBlue} stopOpacity={0}/></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 6" stroke={C.border} vertical={false}/>
                <XAxis dataKey="day" tick={{fill:C.ink400,fontSize:7}} axisLine={false} tickLine={false} interval={5}/>
                <YAxis domain={[-100,100]} tick={{fill:C.ink400,fontSize:7}} axisLine={false} tickLine={false} width={22}/>
                <Tooltip contentStyle={TTS}/>
                <ReferenceLine y={0} stroke={C.borderMd} strokeDasharray="4 2"/>
                <Area type="monotone" dataKey="score" stroke={C.chartBlue} strokeWidth={2} fill="url(#sg)" name="Sentiment"
                  dot={props=>{const d=data.sentiment[props.index];if(!d?.hasShock)return null;return <circle key={props.index} cx={props.cx} cy={props.cy} r={3.5} fill={props.value<0?C.red:C.green} stroke="#fff" strokeWidth={1.5}/>;}}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>
      <Card title="Global Jurisdiction Heatmap — Regulatory Status by Market">
        <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:7}}>
          {data.jurisdictions.map(j=>{const s=sm[j.status];const{Icon}=s;const isH=hov===j.name;return(
            <div key={j.name} onMouseEnter={()=>setHov(j.name)} onMouseLeave={()=>setHov(null)}
              style={{padding:"9px 11px",borderRadius:8,border:`1px solid ${isH?s.border:C.border}`,background:isH?s.bg:C.bgMuted,cursor:"default",transition:"all 0.2s"}}>
              <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:3}}>
                <span style={{fontSize:10,fontWeight:700,color:C.ink700}}>{j.name}</span>
                <Icon size={11} color={s.color}/>
              </div>
              <div style={{fontSize:8,fontWeight:600,color:s.color,letterSpacing:"0.06em",textTransform:"uppercase"}}>{s.label}</div>
              {isH&&<div style={{fontSize:8,color:C.ink500,lineHeight:1.5,marginTop:3,borderTop:`1px solid ${s.border}`,paddingTop:3}}>{j.detail}</div>}
            </div>
          );})}
        </div>
        <div style={{display:"flex",gap:14,marginTop:12,justifyContent:"flex-end"}}>
          {Object.entries(sm).map(([k,{label,color,Icon}])=>(
            <div key={k} style={{display:"flex",alignItems:"center",gap:4}}>
              <Icon size={10} color={color}/><span style={{fontSize:9,color:C.ink500}}>{label} ({data.jurisdictions.filter(j=>j.status===k).length})</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ── REPORT TAB ────────────────────────────────────────────────────────────────
function ReportTab({data}){
  const printRef=useRef(null);
  const[loading,setLoading]=useState(false);
  const[done,setDone]=useState(false);

  const handleDownload=async()=>{
    setLoading(true);
    try{
      const el=printRef.current;
      const load=src=>new Promise((res,rej)=>{
        if(document.querySelector(`script[src="${src}"]`)){res();return;}
        const s=document.createElement("script");s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s);
      });
      await load("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
      await load("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
      el.style.left="0px";el.style.top="0px";el.style.zIndex="9999";
      await delay(200);
      const canvas=await window.html2canvas(el,{scale:2,useCORS:true,backgroundColor:"#FFFFFF",logging:false});
      el.style.left="-9999px";el.style.zIndex="-1";
      const{jsPDF}=window.jspdf;
      const pdf=new jsPDF({orientation:"portrait",unit:"px",format:[794,1123]});
      const img=canvas.toDataURL("image/png");
      const pw=pdf.internal.pageSize.getWidth();
      const ph=(canvas.height*pw)/canvas.width;
      pdf.addImage(img,"PNG",0,0,pw,ph);
      pdf.save(`board-brief-${Date.now()}.pdf`);
      setDone(true);setTimeout(()=>setDone(false),4000);
    }catch(e){alert("PDF generation failed. Ensure CDN scripts are accessible.");}
    setLoading(false);
  };

  const rStyle={display:"flex",justifyContent:"space-between",padding:"7px 0",borderBottom:"1px solid #E4E7EC"};
  const sh={fontSize:12,fontWeight:700,color:"#1E3A5F",borderBottom:"2px solid #1E3A5F",paddingBottom:5,marginBottom:12,letterSpacing:"0.03em"};

  return(
    <div style={{display:"flex",gap:16,alignItems:"flex-start"}}>
      {/* Hidden printable */}
      <div ref={printRef} style={{position:"fixed",left:-9999,top:0,width:794,background:"#FFF",padding:"52px 60px",fontFamily:"Georgia,serif",color:"#0D1117",zIndex:-1}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:32,paddingBottom:18,borderBottom:"3px solid #1E3A5F"}}>
          <div>
            <div style={{fontSize:9,fontWeight:700,color:"#1E3A5F",letterSpacing:"0.2em",textTransform:"uppercase",marginBottom:5,fontFamily:"system-ui"}}>Confidential — Internal Use Only</div>
            <h1 style={{fontSize:22,fontWeight:700,color:"#0D1117",margin:0,lineHeight:1.2}}>Project Risk Assessment</h1>
            <h2 style={{fontSize:14,fontWeight:400,color:"#64748B",margin:"5px 0 0"}}>{data.projectName}</h2>
          </div>
          <div style={{textAlign:"right"}}>
            <div style={{fontSize:10,color:"#64748B",marginBottom:3,fontFamily:"system-ui"}}>{data.reportDate}</div>
            <div style={{fontSize:10,color:"#64748B",fontFamily:"system-ui"}}>Risk Assessment Platform v3.0</div>
            <div style={{marginTop:7,padding:"5px 11px",background:"#FEF2F2",border:"1px solid #FECACA",borderRadius:6,fontSize:10,fontWeight:700,color:"#DC2626",fontFamily:"system-ui"}}>VERDICT: KILL PROJECT</div>
          </div>
        </div>
        <div style={{marginBottom:24}}><div style={sh}>I. Executive Summary</div>
          <p style={{fontSize:11,lineHeight:1.8,color:"#334155",margin:0}}>Following red-team analysis by three specialist agents, the proposed zero-fee cryptocurrency debit card has been unanimously assessed as non-viable. Aggregate first-year exposure: <strong>$45.12 million</strong> against <strong>zero projected revenue</strong>. The risk-return profile cannot be mitigated within the proposed 12-month timeline.</p>
        </div>
        <div style={{marginBottom:24}}><div style={sh}>II. Financial Risk Analysis</div>
          {[["Monthly Operating Burn","$416,000","Base; $494,200 with mandatory security"],["Year-1 Operating Loss","$4,990,000","15% MoM growth projection"],["Bot Fraud Exposure","$15,800,000","Synthetic account redemption losses"],["Total Year-1 Exposure","$45,120,000","Operating + fraud + regulatory fines"]].map(([k,v,n],i)=>(
            <div key={i} style={rStyle}>
              <span style={{fontSize:10,color:"#334155",fontFamily:"system-ui"}}>{k}</span>
              <div style={{textAlign:"right"}}><span style={{fontSize:11,fontWeight:700,color:"#DC2626",fontFamily:"monospace"}}>{v}</span><div style={{fontSize:8,color:"#94A3B8",fontFamily:"system-ui"}}>{n}</div></div>
            </div>
          ))}
        </div>
        <div style={{marginBottom:24}}><div style={sh}>III. Compliance & Regulatory Exposure</div>
          {[["GDPR Article 9","CRITICAL","Data monetisation without consent — ICO fine: 2% turnover"],["PCI-DSS Req. 6.3","CRITICAL","ISO 8583 Field 48 unvalidated — injection risk"],["FCA (UK)","HIGH","Section 166 review required. Est. $800K–$1.2M"],["AML/KYC","CRITICAL","JPEG verification fails Req. 8.2"]].map(([r,s,d],i)=>(
            <div key={i} style={{...rStyle,alignItems:"flex-start"}}>
              <div><div style={{fontSize:10,fontWeight:700,color:"#0D1117",fontFamily:"system-ui"}}>{r}</div><div style={{fontSize:9,color:"#64748B",fontFamily:"system-ui",marginTop:1}}>{d}</div></div>
              <span style={{fontSize:8,fontWeight:700,padding:"2px 7px",borderRadius:10,background:s==="CRITICAL"?"#FEF2F2":"#FFFBEB",color:s==="CRITICAL"?"#DC2626":"#D97706",border:`1px solid ${s==="CRITICAL"?"#FECACA":"#FDE68A"}`,whiteSpace:"nowrap",marginLeft:10,fontFamily:"system-ui"}}>{s}</span>
            </div>
          ))}
        </div>
        <div style={{marginBottom:24}}><div style={sh}>IV. Agent Verdicts</div>
          {[["CFO (Quant)","94/100","Do Not Proceed — negative unit economics at all volumes"],["CISO (BlackHat)","91/100","Critical Breach Risk — pre-launch compromise confirmed"],["PR (Echo)","88/100","Reputational Extinction — media cycle initiated at launch"]].map(([a,s,v],i)=>(
            <div key={i} style={{...rStyle,alignItems:"center"}}><span style={{fontSize:10,color:"#334155",fontFamily:"system-ui",width:140}}>{a}</span><span style={{fontSize:11,fontWeight:700,color:"#DC2626",fontFamily:"monospace",width:56}}>{s}</span><span style={{fontSize:9,color:"#64748B",fontFamily:"system-ui",flex:1,textAlign:"right"}}>{v}</span></div>
          ))}
        </div>
        <div style={{marginTop:32,paddingTop:14,borderTop:"1px solid #E4E7EC",display:"flex",justifyContent:"space-between"}}>
          <div style={{fontSize:8,color:"#94A3B8",fontFamily:"system-ui"}}>Fintech War Room · Risk Assessment Platform v3.0</div>
          <div style={{fontSize:8,color:"#94A3B8",fontFamily:"system-ui"}}>CONFIDENTIAL · NOT FOR EXTERNAL DISTRIBUTION</div>
        </div>
      </div>

      {/* Preview */}
      <div style={{flex:1}}>
        <Card style={{marginBottom:14}}>
          <div style={{display:"flex",gap:14,alignItems:"center"}}>
            <div style={{flex:1}}>
              <div style={{fontSize:9,fontWeight:700,color:C.ink400,letterSpacing:"0.12em",textTransform:"uppercase",marginBottom:5}}>Board Report Preview</div>
              <h2 style={{fontSize:18,fontWeight:800,color:C.ink,margin:"0 0 3px"}}>{data.projectName}</h2>
              <div style={{fontSize:11,color:C.ink500}}>Assessment Date: {data.reportDate}</div>
            </div>
            <div style={{padding:"10px 16px",background:C.redLt,border:`1px solid ${C.redBd}`,borderRadius:10,textAlign:"center",flexShrink:0}}>
              <div style={{fontSize:8,fontWeight:700,color:C.red,letterSpacing:"0.12em",textTransform:"uppercase"}}>Board Verdict</div>
              <div style={{fontSize:16,fontWeight:900,color:C.red,marginTop:1}}>KILL PROJECT</div>
            </div>
          </div>
        </Card>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:14}}>
          {[{Icon:AlertTriangle,color:C.red,bg:C.redLt,bd:C.redBd,title:"Financial",items:["$45.12M Year-1 exposure","$416K/mo burn · $0 revenue","Insolvency at Month 7","-$0.74 per transaction"]},
            {Icon:Shield,color:C.amber,bg:C.amberLt,bd:C.amberBd,title:"Regulatory",items:["GDPR Article 9 — Day 1","PCI-DSS Field 48 unpatched","FCA Section 166: $1.2M","SEC 21(a) within 72h"]},
            {Icon:Globe,color:C.navy,bg:C.navyLt,bd:C.navyBd,title:"Market Access",items:["4/12 jurisdictions blocked","EU/MiCA non-compliant","US path: 18-24 months","3 viable markets only"]}
          ].map(({Icon,color,bg,bd,title,items})=>(
            <Card key={title} style={{border:`1px solid ${bd}`,background:bg}}>
              <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:10}}>
                <div style={{width:28,height:28,borderRadius:7,background:"#fff",border:`1px solid ${bd}`,display:"flex",alignItems:"center",justifyContent:"center"}}><Icon size={13} color={color}/></div>
                <span style={{fontSize:11,fontWeight:700,color:C.ink}}>{title}</span>
              </div>
              {items.map((item,i)=><div key={i} style={{display:"flex",gap:6,alignItems:"flex-start",marginBottom:5}}><ArrowRight size={10} color={color} style={{marginTop:2,flexShrink:0}}/><span style={{fontSize:10,color:C.ink700,lineHeight:1.5}}>{item}</span></div>)}
            </Card>
          ))}
        </div>
        <Card title="Agent Risk Scorecards">
          <div style={{display:"flex",gap:10}}>
            {[{ag:"Quant (CFO)",sc:94,verdict:"Do Not Proceed",color:C.navy,Icon:TrendingDown,items:["$416K/mo burn","Y1: $4.99M loss","Basel III fail"]},
              {ag:"BlackHat (CISO)",sc:91,verdict:"Critical Breach",color:C.red,Icon:ShieldAlert,items:["Field 48 open","KYC: JPEG","Bots: Week 4"]},
              {ag:"Echo (PR)",sc:88,verdict:"Extinction Event",color:C.amber,Icon:Megaphone,items:["FCA T+2 days","Class action T+5","$45.12M headline"]}
            ].map(({ag,sc,verdict,color,Icon,items})=>(
              <div key={ag} style={{flex:1,padding:"12px",border:`1px solid ${C.border}`,borderRadius:9,background:C.bgMuted}}>
                <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:9}}><Icon size={14} color={color}/><span style={{fontSize:10,fontWeight:700,color:C.ink}}>{ag}</span></div>
                <div style={{fontSize:24,fontWeight:900,color,fontFamily:"monospace",marginBottom:1}}>{sc}<span style={{fontSize:11,fontWeight:400,color:C.ink400}}>/100</span></div>
                <div style={{fontSize:9,fontWeight:600,color,marginBottom:8}}>{verdict}</div>
                <div style={{height:3,background:C.bgCard,borderRadius:2,overflow:"hidden",marginBottom:8}}><div style={{height:"100%",width:`${sc}%`,background:`linear-gradient(90deg,${color}88,${color})`,borderRadius:2}}/></div>
                {items.map((item,i)=><div key={i} style={{fontSize:9,color:C.ink500,marginBottom:2,padding:"2px 0",borderBottom:i<items.length-1?`1px solid ${C.border}`:"none"}}>{item}</div>)}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Download sidebar */}
      <div style={{width:240,flexShrink:0}}>
        <Card style={{position:"sticky",top:72}}>
          <div style={{textAlign:"center",marginBottom:18}}>
            <div style={{width:52,height:52,borderRadius:13,background:C.navyLt,border:`2px solid ${C.navyBd}`,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto 11px"}}><FileText size={24} color={C.navy}/></div>
            <div style={{fontSize:13,fontWeight:800,color:C.ink,marginBottom:3}}>Board Brief PDF</div>
            <div style={{fontSize:10,color:C.ink500,lineHeight:1.6}}>A4-formatted McKinsey-style dossier with all findings and agent verdicts.</div>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:6,marginBottom:18}}>
            {["Executive Summary","Financial P&L","Compliance Risk Table","Agent Scorecards","Board Recommendation"].map((f,i)=>(
              <div key={i} style={{display:"flex",alignItems:"center",gap:7,padding:"5px 9px",background:C.bgMuted,borderRadius:6}}>
                <CheckCircle size={11} color={C.green}/><span style={{fontSize:10,color:C.ink700}}>{f}</span>
              </div>
            ))}
          </div>
          <button onClick={handleDownload} disabled={loading} style={{width:"100%",padding:"12px",display:"flex",alignItems:"center",justifyContent:"center",gap:7,background:done?C.green:loading?"#9CA3AF":C.navy,color:"#FFF",border:"none",borderRadius:9,fontSize:12,fontWeight:700,cursor:loading?"wait":"pointer"}}>
            {loading?<><div style={{width:14,height:14,border:"2px solid #ffffff44",borderTop:"2px solid #fff",borderRadius:"50%",animation:"spin 1s linear infinite"}}/> Generating…</>:done?<><CheckCircle size={13}/> Downloaded!</>:<><Download size={13}/> Download Board Brief</>}
          </button>
          <div style={{marginTop:8,fontSize:8,color:C.ink400,textAlign:"center",lineHeight:1.6}}>html2canvas + jsPDF · A4 format</div>
        </Card>
      </div>
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────────────────────
const TABS=[
  {id:"war",label:"The War Room",icon:Zap},
  {id:"fin",label:"Financial Stress Lab",icon:BarChart2},
  {id:"risk",label:"Compliance & Security",icon:Shield},
  {id:"report",label:"Executive Report",icon:FileText},
];

export default function App(){
  const[tab,setTab]=useState("war");
  const data=useRef(buildData()).current;
  const cur=TABS.find(t=>t.id===tab);
  return(
    <>
      <style>{`
        *,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:#F7F8FA}
        ::-webkit-scrollbar-thumb{background:#C9CDD6;border-radius:4px}
        .tbtn:hover{background:#F1F5F9!important}
        .tbtn.on{background:#fff!important;color:#1E3A5F!important;box-shadow:0 1px 4px rgba(0,0,0,0.08)!important}
      `}</style>
      <div style={{minHeight:"100vh",background:C.bgApp,color:C.ink,fontFamily:"system-ui,sans-serif"}}>
        {/* NAV */}
        <div style={{background:C.bgCard,borderBottom:`1px solid ${C.border}`,position:"sticky",top:0,zIndex:300,boxShadow:"0 1px 5px rgba(0,0,0,0.06)"}}>
          <div style={{maxWidth:1280,margin:"0 auto",padding:"0 20px",display:"flex",alignItems:"center",gap:20,height:54}}>
            <div style={{display:"flex",alignItems:"center",gap:9,flexShrink:0}}>
              <div style={{width:30,height:30,borderRadius:7,background:C.navy,display:"flex",alignItems:"center",justifyContent:"center"}}><ShieldAlert size={15} color="#FFF" strokeWidth={2}/></div>
              <div><div style={{fontSize:12,fontWeight:800,color:C.ink,lineHeight:1}}>Fintech War Room</div><div style={{fontSize:8,color:C.ink400,letterSpacing:"0.06em",textTransform:"uppercase"}}>Enterprise Risk Platform · v3.0</div></div>
            </div>
            <div style={{height:22,width:1,background:C.border}}/>
            <div style={{display:"flex",gap:2,flex:1,background:C.bgMuted,borderRadius:8,padding:3}}>
              {TABS.map(({id,label,icon:Icon})=>(
                <button key={id} className={`tbtn${tab===id?" on":""}`} onClick={()=>setTab(id)} style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",gap:6,padding:"6px 10px",background:"transparent",border:"none",borderRadius:6,cursor:"pointer",fontSize:11,fontWeight:tab===id?700:500,color:tab===id?C.navy:C.ink500,transition:"all 0.15s"}}>
                  <Icon size={12} strokeWidth={tab===id?2.2:1.8}/><span>{label}</span>
                </button>
              ))}
            </div>
            <div style={{display:"flex",alignItems:"center",gap:6,padding:"3px 10px",borderRadius:20,background:C.redLt,border:`1px solid ${C.redBd}`,flexShrink:0}}>
              <div style={{width:5,height:5,borderRadius:"50%",background:C.red}}/><span style={{fontSize:9,fontWeight:700,color:C.red,letterSpacing:"0.04em"}}>HIGH RISK</span>
            </div>
          </div>
        </div>
        {/* BREADCRUMB */}
        <div style={{background:C.bgCard,borderBottom:`1px solid ${C.border}`,padding:"7px 20px"}}>
          <div style={{maxWidth:1280,margin:"0 auto",display:"flex",alignItems:"center",gap:5}}>
            <span style={{fontSize:10,color:C.ink400}}>Dashboard</span>
            <ChevronRight size={10} color={C.ink300}/>
            <span style={{fontSize:10,color:C.ink,fontWeight:600}}>{cur?.label}</span>
            <div style={{marginLeft:"auto",fontSize:9,color:C.ink400,fontFamily:"monospace"}}>CryptoPay Debit · {data.reportDate}</div>
          </div>
        </div>
        {/* CONTENT */}
        <div style={{maxWidth:1280,margin:"0 auto",padding:"18px 20px"}}>
          <div key={tab} style={{animation:"fadeUp 0.22s ease"}}>
            {tab==="war"    && <WarRoomTab/>}
            {tab==="fin"    && <FinancialTab data={data}/>}
            {tab==="risk"   && <RiskTab data={data}/>}
            {tab==="report" && <ReportTab data={data}/>}
          </div>
        </div>
      </div>
    </>
  );
}
