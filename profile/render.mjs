import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import sharp from "sharp";
import * as icons from "simple-icons";
import subsetFont from "subset-font";

const root = new URL("../", import.meta.url);
const cfg = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8"));
let data = null;
try { data = JSON.parse(await readFile(new URL("./data/github.json", import.meta.url), "utf8")); } catch {}
const sample = !data;
if (sample) {
  const days = []; const start = new Date(Date.now() - 364*864e5);
  for (let i=0;i<365;i++){ const d=new Date(start.getTime()+i*864e5); days.push({date:d.toISOString().slice(0,10), contributionCount: (i*7)%5===0?0:(i*13)%9}); }
  data = { commits: 342, prs: 48, issues: 21, stars: 12, repos: 9, followers: 34,
    languages: { Python: 72000, Jupyter: 18000, HTML: 6000, CSS: 2500, Shell: 1500 }, days,
    totalContributions: days.reduce((a,d)=>a+d.contributionCount,0) };
}
const THEMES = {
  light: { card:"#FBF3EC", border:"#EAD3CC", text:"#1E0B0C", sub:"#7A5E5A", sq:["#F1E2DD","#F7C6BF","#F08A80","#E1141A","#9A0B10"] },
  dark:  { card:"#140A0B", border:"#2E1A1C", text:"#FBF3EC", sub:"#A98F8B", sq:["#24100F","#5A0D12","#9A1218","#E1141A","#FF5A5E"] }
};
const fontBuf = await readFile(new URL("../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2", import.meta.url));
const fontCache = new Map();
async function fontCSS(text){
  const chars = [...new Set(text)].sort().join("");
  if (!fontCache.has(chars)) {
    const sub = await subsetFont(fontBuf, chars || " ", { targetFormat: "woff2" });
    fontCache.set(chars, `@font-face{font-family:'JBM';src:url(data:font/woff2;base64,${sub.toString("base64")}) format('woff2');font-weight:700}`);
  }
  return fontCache.get(chars);
}
const esc = s => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");
function hash(s){ let h=0; for(const c of s) h=(h*31+c.charCodeAt(0))>>>0; return h.toString(16).padStart(7,"0").slice(0,7); }
async function svg(w,h,theme,inner,extraCSS=""){
  const t = THEMES[theme];
  const css = await fontCSS(inner.replace(/<[^>]+>/g,""));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<style>${css}
text{font-family:'JBM',monospace}
@keyframes pop{0%{opacity:0;transform:scale(.4)}6%{opacity:1;transform:scale(1)}88%{opacity:1}96%,100%{opacity:0}}
@keyframes rise{0%{opacity:0;transform:translateY(14px)}7%{opacity:1;transform:none}88%{opacity:1}96%,100%{opacity:0}}
@keyframes sweep{0%{transform:translateX(-260px)}22%,100%{transform:translateX(760px)}}
.pop{transform-origin:center;transform-box:fill-box;animation:pop 12s ease-in-out infinite}
.rise{animation:rise 12s ease-in-out infinite}
@media (prefers-reduced-motion: reduce){*{animation:none!important;opacity:1!important;transform:none!important}}
${extraCSS}</style>
<rect width="${w}" height="${h}" rx="18" fill="${t.card}" stroke="${t.border}" stroke-width="2"/>
${inner}</svg>`;
}
const sq = (x,y,s,fill,delay=0,cls="pop") => `<rect class="${cls}" style="animation-delay:${delay}s" x="${x}" y="${y}" width="${s}" height="${s}" rx="${Math.max(2,s*0.22)}" fill="${fill}"/>`;
const txt = (x,y,str,size,fill,delay=0,anchor="start",weight=700) => `<text class="rise" style="animation-delay:${delay}s" x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(str)}</text>`;
const sampleTag = (t,x,y) => sample ? txt(x,y,"Sample data",13,t.sub,0.4,"end") : "";

// photo pixels 40x40
let pixels = null;
try {
  const { data: raw, info } = await sharp(new URL("./"+cfg.photo.replace("profile/",""), import.meta.url).pathname)
    .resize(40,40,{fit:"cover"}).grayscale().raw().toBuffer({resolveWithObject:true});
  pixels = [...raw];
} catch { pixels = Array.from({length:1600},(_,i)=> (i*37)%255); }

const PIXEL = { A:["01110","10001","10001","11111","10001","10001","10001"], Y:["10001","10001","01010","00100","00100","00100","00100"],
 N:["10001","11001","10101","10011","10001","10001","10001"], M:["10001","11011","10101","10101","10001","10001","10001"],
 U:["10001","10001","10001","10001","10001","10001","01110"], R:["11110","10001","10001","11110","10100","10010","10001"],
 H:["10001","10001","10001","11111","10001","10001","10001"], D:["11100","10010","10001","10001","10001","10010","11100"],
 L:["10000","10000","10000","10000","10000","10000","11111"], I:["01110","00100","00100","00100","00100","00100","01110"] };

async function header(theme){
  const t=THEMES[theme]; let s="";
  const shades = theme==="light" ? ["#F1E2DD","#F7C6BF","#F08A80","#E85A50","#E1141A","#B50E14","#9A0B10"]
                                 : ["#3A1512","#5A0D12","#7A1016","#9A1218","#C0131A","#E1141A","#FF5A5E"];
  for(let y=0;y<40;y++) for(let x=0;x<40;x++){
    const v=pixels[y*40+x]; const idx=Math.min(6,Math.floor((theme==="light"?255-v:v)/256*7));
    s+=sq(46+x*8.4,42+y*8.4,7.2,shades[idx],(x+y)*0.012);
  }
  // name pixel grid
  const name=cfg.shortName.toUpperCase().slice(0,8); const cell=17, gap=6;
  const nameW=name.length*(5*(cell+gap))+40;
  let seed=42; const rnd=()=> (seed=(seed*1103515245+12345)%2147483648)/2147483648;
  for(let r=0;r<7;r++) for(let c=0;c<name.length*6-1;c++){
    const letter=name[Math.floor(c/6)], col=c%6;
    const on = col<5 && PIXEL[letter] && PIXEL[letter][r][col]==="1";
    const x=470+c*(cell+gap), y=92+r*(cell+gap);
    s+=sq(x,y,cell,on?t.sq[3]:t.sq[Math.floor(rnd()*2)], on?0.5+c*0.05:rnd()*0.4);
  }
  s+=`<rect x="450" y="80" width="90" height="180" fill="#FFFFFF" opacity="0.14" style="animation:sweep 12s ease-in-out infinite"/>`;
  s+=txt(470,300,cfg.fullName,30,t.text,0.8);
  s+=txt(470,340,cfg.role,17,t.sub,1.0);
  s+=txt(470,372,"📍 "+cfg.location+"  ·  @"+cfg.username,16,t.sub,1.15);
  return svg(1280,420,theme,s);
}
async function about(theme){
  const t=THEMES[theme]; let s=txt(56,58,"$ git log --graph --oneline",20,t.text,0.1);
  s+=`<line x1="86" y1="92" x2="86" y2="${92+cfg.about.length*64}" stroke="${t.sq[3]}" stroke-width="3" stroke-dasharray="6 6"/>`;
  cfg.about.forEach((a,i)=>{
    const y=118+i*64;
    s+=`<circle class="pop" style="animation-delay:${0.3+i*0.35}s" cx="86" cy="${y-7}" r="11" fill="${t.sq[3]}"/>`;
    s+=txt(122,y,hash(a.message),17,t.sq[3],0.35+i*0.35);
    s+=txt(232,y,(i===0?"(HEAD -> main) ":"")+a.message,17,t.text,0.4+i*0.35);
    s+=txt(1224,y,a.date,15,t.sub,0.45+i*0.35,"end");
  });
  return svg(1280,120+cfg.about.length*64,theme,s);
}
function iconPath(name){
  const key="si"+name.replace(/[^a-zA-Z0-9]/g,"").replace(/^./,c=>c.toUpperCase());
  const map={Python:"siPython",scikitlearn:"siScikitlearn",XGBoost:null,Pandas:"siPandas",NumPy:"siNumpy",Streamlit:"siStreamlit",Dash:"siPlotly",Plotly:"siPlotly",Matplotlib:null,GitHub:"siGithub",GoogleColab:"siGooglecolab",ReportLab:null,Jupyter:"siJupyter",Git:"siGit",VSCode:"siVisualstudiocode",Linux:"siLinux",LinkedIn:"siLinkedin",Instagram:"siInstagram",Mail:null};
  const k=map[name.replace(/ /g,"")]||key;
  return k && icons[k] ? icons[k].path : null;
}
async function stack(theme){
  const t=THEMES[theme]; let s=txt(56,58,"Stack",24,t.text,0.1);
  cfg.stack.slice(0,16).forEach((name,i)=>{
    const x=56+(i%8)*150, y=92+Math.floor(i/8)*150;
    s+=`<g class="pop" style="animation-delay:${0.15+i*0.12}s"><rect x="${x}" y="${y}" width="132" height="132" rx="18" fill="${t.sq[0]}" stroke="${t.border}"/>`;
    const p=iconPath(name);
    if(p) s+=`<path transform="translate(${x+38},${y+24}) scale(2.35)" fill="${t.sq[3]}" d="${p}"/>`;
    else s+=`<rect x="${x+42}" y="${y+30}" width="48" height="48" rx="10" fill="none" stroke="${t.sq[3]}" stroke-width="4"/><text x="${x+66}" y="${y+63}" font-size="24" fill="${t.sq[3]}" text-anchor="middle">${esc(name[0])}</text>`;
    s+=`<text x="${x+66}" y="${y+112}" font-size="15" fill="${t.text}" text-anchor="middle">${esc(name)}</text></g>`;
  });
  return svg(1280,420,theme,s);
}
async function stats(theme){
  const t=THEMES[theme]; let s=txt(40,54,"Stats",23,t.text,0.1)+sampleTag(t,590,54);
  const rows=[["Commits",data.commits],["PRs",data.prs],["Issues",data.issues],["Stars",data.stars],["Repos",data.repos]];
  const max=Math.log10(Math.max(...rows.map(r=>r[1]))+1);
  rows.forEach(([lab,v],i)=>{
    const blocks=Math.max(1,Math.round(Math.log10(v+1)/max*6)); const x=52+i*112;
    for(let b=0;b<blocks;b++) s+=sq(x+8,300-(b+1)*30,48,t.sq[Math.min(4,1+Math.floor(b/2))],0.2+i*0.15+b*0.09);
    s+=txt(x+32,268-blocks*30,String(v),20,t.text,0.5+i*0.15,"middle");
    s+=txt(x+32,332,lab,15,t.sub,0.55+i*0.15,"middle");
  });
  return svg(630,360,theme,s);
}
async function languages(theme){
  const t=THEMES[theme]; let s=txt(40,54,"Languages",23,t.text,0.1)+sampleTag(t,590,54);
  const total=Object.values(data.languages).reduce((a,b)=>a+b,0);
  const entries=Object.entries(data.languages).sort((a,b)=>b[1]-a[1]).slice(0,7);
  let cell=0;
  entries.forEach(([name,size],ei)=>{
    const n=Math.round(size/total*100);
    for(let i=0;i<n && cell<100;i++,cell++) s+=sq(44+(cell%10)*30,86+Math.floor(cell/10)*26,24,t.sq[Math.max(1,4-ei)],0.15+cell*0.02);
    s+=txt(380,112+ei*36,`${name} ${Math.round(size/total*100)}%`,17,t.text,0.4+ei*0.15);
    s+=sq(348,96+ei*36,18,t.sq[Math.max(1,4-ei)],0.35+ei*0.15);
  });
  return svg(630,360,theme,s);
}
function streaks(days){
  const today=new Date().toISOString().slice(0,10);
  const past=days.filter(d=>d.date<=today);
  let best=0,cur=0,bestEnd="";
  past.forEach(d=>{ if(d.contributionCount>0){cur++; if(cur>best){best=cur;bestEnd=d.date;}} else cur=0; });
  let i=past.length-1;
  if(i>=0 && past[i].contributionCount===0) i--; // today not over yet: streak can still continue
  let current=0; for(;i>=0;i--){ if(past[i].contributionCount>0) current++; else break; }
  return {best,bestEnd,current};
}
async function streak(theme){
  const t=THEMES[theme]; const st=streaks(data.days);
  let s=txt(56,56,"Contribution streak",24,t.text,0.1)+sampleTag(t,1224,56);
  const weeks=Math.ceil(data.days.length/7);
  data.days.forEach((d,i)=>{
    const x=56+Math.floor(i/7)*17, y=92+(i%7)*19;
    const lvl=d.contributionCount===0?0:Math.min(4,1+Math.floor(d.contributionCount/3));
    s+=sq(x,y,13,t.sq[lvl],0.1+Math.floor(i/7)*0.02);
  });
  const bx=1010;
  s+=txt(bx,130,String(data.totalContributions),44,t.text,0.5);
  s+=txt(bx,162,"total contributions",16,t.sub,0.55);
  s+=txt(bx,220,String(st.current)+" days",30,t.sq[3],0.7);
  s+=txt(bx,248,"current streak",16,t.sub,0.75);
  s+=txt(bx,300,String(st.best)+" days",30,t.sq[3],0.9);
  s+=txt(bx,328,"longest streak",16,t.sub,0.95);
  return svg(1280,370,theme,s);
}
async function heading(theme){
  const t=THEMES[theme];
  return svg(1280,120,theme,txt(56,72,"Projects — proof, not claims",30,t.text,0.2)+txt(1224,72,"▦ ▦ ▦",22,t.sq[3],0.4,"end"));
}
async function project(p,theme){
  const t=THEMES[theme]; let s="";
  s+=txt(40,62,p.name,24,t.sq[3],0.2);
  const words=p.description.split(" "); let line="",y=104;
  for(const w of words){ if((line+" "+w).length>52){ s+=txt(40,y,line,16,t.text,0.35); y+=26; line=w; } else line=(line+" "+w).trim(); }
  if(line) s+=txt(40,y,line,16,t.text,0.4);
  s+=`<circle class="pop" cx="52" cy="238" r="9" fill="${t.sq[3]}"/>`+txt(72,245,p.language,16,t.sub,0.55);
  p.tags.forEach((tag,i)=>{ const x=210+i*138; s+=`<rect class="pop" style="animation-delay:${0.6+i*0.12}s" x="${x}" y="222" width="126" height="34" rx="17" fill="${t.sq[0]}" stroke="${t.border}"/>`+txt(x+63,245,tag,13,t.text,0.65+i*0.12,"middle"); });
  return svg(630,280,theme,s);
}
async function linkBtn(l,theme){
  const t=THEMES[theme]; const p=iconPath(l.icon==="mail"?"Mail":l.label);
  let s="";
  if(p) s+=`<path class="pop" transform="translate(34,34) scale(1.5)" fill="${t.sq[3]}" d="${p}"/>`;
  else s+=`<rect class="pop" x="34" y="34" width="36" height="28" rx="6" fill="none" stroke="${t.sq[3]}" stroke-width="4"/><path d="M34 38 L52 54 L70 38" fill="none" stroke="${t.sq[3]}" stroke-width="4"/>`;
  s+=txt(92,62,l.label,20,t.text,0.3);
  return svg(305,104,theme,s);
}
async function footer(theme){
  const t=THEMES[theme]; let s=txt(56,62,"$ git push origin main",20,t.text,0.1);
  for(let i=0;i<40;i++) s+=sq(56+i*24,86,19,t.sq[3],0.3+i*0.07);
  s+=txt(1040,104,"Everything up-to-date ✓",18,t.sq[3],3.4);
  return svg(1280,150,theme,s);
}

await mkdir(new URL("./cards", import.meta.url), {recursive:true});
const cards = [
  ["header", header, "100%"], ["about", about, "100%"], ["stack", stack, "100%"],
  ["stats", stats, "49%"], ["languages", languages, "49%"], ["streak", streak, "100%"],
  ["projects-heading", heading, "100%"]
];
let md = "";
const pic = (name,alt,width) => `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg?v=7"><img alt="${alt}" src="profile/cards/${name}-light.svg?v=7" width="${width}"></picture>`;
for (const [name,fn,width] of cards){
  for (const theme of ["light","dark"]) await writeFile(new URL(`./cards/${name}-${theme}.svg`, import.meta.url), await fn(theme));
  md += pic(name, name+" card", width) + "\n";
  if (name==="stats") md = md; // languages follows on same row visually
}
for (let i=0;i<cfg.projects.length;i++){
  for (const theme of ["light","dark"]) await writeFile(new URL(`./cards/project-${i}-${theme}.svg`, import.meta.url), await project(cfg.projects[i],theme));
  md += `<a href="${cfg.projects[i].link}">${pic("project-"+i, cfg.projects[i].name, "49%")}</a>\n`;
}
for (let i=0;i<cfg.links.length;i++){
  for (const theme of ["light","dark"]) await writeFile(new URL(`./cards/link-${i}-${theme}.svg`, import.meta.url), await linkBtn(cfg.links[i],theme));
  md += `<a href="${cfg.links[i].url}">${pic("link-"+i, cfg.links[i].label, "23%")}</a> `;
}
md += "\n";
for (const theme of ["light","dark"]) await writeFile(new URL(`./cards/footer-${theme}.svg`, import.meta.url), await footer(theme));
md += pic("footer","git push origin main — everything up-to-date","100%") + "\n";
await writeFile(new URL("README.md", root), md);
await writeFile(new URL("preview.html", root), `<!doctype html><meta charset="utf-8"><title>Profile preview</title>
<body style="font-family:monospace;background:#888"><h2>Light</h2><div style="width:896px;background:#fff;padding:16px">${md.replaceAll("profile/cards/","profile/cards/").replaceAll("-dark.svg","-light.svg")}</div>
<h2>Dark</h2><div style="width:896px;background:#0d1117;padding:16px">${md.replace(/-light\.svg/g,"-dark.svg")}</div></body>`);
console.log("Rendered cards + README.md + preview.html", sample ? "(sample data)" : "");
