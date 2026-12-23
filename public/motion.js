// All interface motion. Every render replaces the page's HTML, so snapshot() records what is on screen
// first and animate() moves from there to the new state: figures count, chart lines and bars travel,
// and the selected tab slides. Nothing runs when the device asks for reduced motion.
const EASE='cubic-bezier(.2,.7,.2,1)';
const FIGURES='.metric-value,.stat-value,.big-number,.bars strong,.bars small,.account-list b,.totals,table.plain .num';
const DIGITS=/\d[\d,]*(\.\d+)?/;
let running=[];

export const motionAllowed=()=>typeof document!=='undefined'&&!!globalThis.matchMedia&&!document.hidden&&!matchMedia('(prefers-reduced-motion: reduce)').matches;

function tween(duration,step,done=()=>{}){
  const start=performance.now(), job={finish(){ if(!job.over){ job.over=true; done(); } }};
  const frame=now=>{
    if(job.over) return;
    const t=Math.min(1,Math.max(0,(now-start)/duration));
    if(t===1) return job.finish();
    step(1-(1-t)**4);
    requestAnimationFrame(frame);
  };
  step(0);
  requestAnimationFrame(frame);
  running.push(job);
}
// Jumps to the final figures, so a printed page or a hidden tab never shows a half-counted amount.
export function finishMotion(){
  running.forEach(job=>job.finish());
  running=[];
}
globalThis.addEventListener?.('beforeprint',finishMotion);
globalThis.document?.addEventListener?.('visibilitychange',finishMotion);

/* ---------- Reading the page ---------- */
function figures(root){
  const seen={}, list=[];
  for(const el of root.querySelectorAll(FIGURES)){
    const label=(el.closest('.stat,.metric,.account-card,.account-list li,.bars li,tr')?.querySelector('.stat-label,h2,strong,span:not(.tile),td')?.textContent||el.className);
    const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    while(walker.nextNode()){
      const node=walker.currentNode, found=node.data.match(DIGITS);
      if(!found) continue;
      const base=`${el.closest('.card')?.querySelector('h2')?.textContent||''}|${label}|${el.tagName}`, key=`${base}|${seen[base]=(seen[base]||0)+1}`;
      const before=node.data.slice(0,found.index), sign=/[-−]\s*$/.test(before)?-1:1;
      list.push({key,node,text:node.data,value:sign*Number(found[0].replaceAll(',','')),decimals:found[1]?found[1].length-1:0,found});
    }
  }
  return list;
}
const points=d=>[...d.matchAll(/[ML]([\d.-]+),([\d.-]+)/g)].map(m=>[+m[1],+m[2]]);
function chart(root){
  const line=name=>root.querySelector(`.chart-line.${name}`);
  return line('income')&&{income:line('income').getAttribute('d'),expense:line('expense').getAttribute('d')};
}
const pills=root=>['.sidebar .nav a.active','.tabbar a.active',...[...root.querySelectorAll('.segment')].map((_,i)=>i)]
  .map(k=>[k,typeof k==='number'?root.querySelectorAll('.segment')[k].querySelector('.active'):root.querySelector(k)])
  .filter(([,el])=>el?.offsetParent);

export function snapshot(root){
  if(!motionAllowed()||!root.querySelector('.layout')) return null;
  return {
    figures:new Map(figures(root).map(f=>[f.key,f.value])),
    chart:chart(root),
    bars:new Map([...root.querySelectorAll('.bars li')].map(li=>[li.querySelector('span').textContent,li.querySelector('.bar span').getBoundingClientRect().width])),
    pills:new Map(pills(root).map(([k,el])=>[k,el.getBoundingClientRect()]))
  };
}

/* ---------- Moving to the new state ---------- */
function rise(elements,step=45){
  elements.slice(0,28).forEach((el,i)=>el.animate([{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],{duration:480,delay:i*step,easing:EASE,fill:'backwards'}));
}
function count(root,from){
  const moves=figures(root).map(f=>({...f,start:from?.get(f.key)??0})).filter(f=>f.start!==f.value);
  if(!moves.length) return;
  const show=f=>v=>{
    const n=Math.abs(v).toLocaleString('en-US',{minimumFractionDigits:f.decimals,maximumFractionDigits:f.decimals});
    f.node.data=f.text.slice(0,f.found.index)+n+f.text.slice(f.found.index+f.found[0].length);
  };
  tween(950,k=>moves.forEach(f=>show(f)(f.start+(f.value-f.start)*k)),()=>moves.forEach(f=>{ f.node.data=f.text; }));
}
function heightAt(pts,x){
  const i=pts.findIndex(p=>p[0]>=x);
  if(i<0) return pts.at(-1)[1];
  if(i===0) return pts[0][1];
  const [a,b]=[pts[i-1],pts[i]];
  return a[1]+(b[1]-a[1])*(x-a[0])/((b[0]-a[0])||1);
}
function moveChart(root,from){
  const svg=root.querySelector('.chart');
  if(!svg) return;
  const now=chart(root), areaEnd=svg.querySelector('.chart-area').getAttribute('d');
  if(from?.income===now.income&&from?.expense===now.expense) return;
  const floor=Number(areaEnd.match(/,([\d.]+)Z$/)?.[1]), left=points(now.income)[0][0], right=points(now.income).at(-1)[0], N=90;
  const xs=Array.from({length:N+1},(_,i)=>left+(right-left)*i/N);
  const lines=['income','expense'].map(name=>{
    const old=from?points(from[name]):[[left,floor]], next=points(now[name]);
    const area=svg.querySelector(`.chart-area.${name}`);
    return {name,area,areaEnd:area.getAttribute('d'),dots:[...svg.querySelectorAll(`.chart-dot.${name},.chart-halo.${name}`)],path:svg.querySelector(`.chart-line.${name}`),old:xs.map(x=>heightAt(old,x)),next:xs.map(x=>heightAt(next,x))};
  });
  tween(1000,k=>{
    for(const l of lines){
      const d=xs.map((x,i)=>`${i?'L':'M'}${x.toFixed(1)},${(l.old[i]+(l.next[i]-l.old[i])*k).toFixed(1)}`).join('');
      l.path.setAttribute('d',d);
      l.area.setAttribute('d',`${d}L${right},${floor}L${left},${floor}Z`);
      l.dots.forEach(c=>c.setAttribute('cy',l.old[N]+(l.next[N]-l.old[N])*k));
    }
  },()=>{ lines.forEach(l=>{ l.path.setAttribute('d',now[l.name]); l.area.setAttribute('d',l.areaEnd); l.dots.forEach(c=>c.setAttribute('cy',l.next[N])); }); });
  svg.querySelectorAll('.chart-text').forEach(t=>t.animate([{opacity:0},{opacity:1}],{duration:500}));
}
function moveBars(root,from){
  root.querySelectorAll('.bar span').forEach((bar,i)=>{
    const width=bar.getBoundingClientRect().width, old=from?.get(bar.closest('li')?.querySelector('span').textContent)??0;
    if(Math.abs(width-old)>1) bar.animate([{width:`${old}px`},{width:`${width}px`}],{duration:850,delay:from?0:i*70,easing:EASE,fill:'backwards'});
  });
}
function slidePills(root,from){
  for(const [key,el] of pills(root)){
    const a=from.get(key), b=el.getBoundingClientRect();
    if(!a||!b.width||Math.abs(a.left-b.left)+Math.abs(a.top-b.top)<1) continue;
    el.animate([{transform:`translate(${a.left-b.left}px,${a.top-b.top}px)`,width:`${a.width}px`},{transform:'none',width:`${b.width}px`}],{pseudoElement:'::before',duration:380,easing:EASE});
  }
}
// entering: a page was opened. changed: a filter, period or currency was switched on the same page.
export function animate(root,before,{entering=false,changed=false}={}){
  finishMotion();
  if(!motionAllowed()) return;
  const content=root.querySelector('.content');
  if(!content) return;
  if(entering) rise([...content.querySelectorAll('.page-intro,.filter-bar,.toolbar,.card,.note')]);
  // On the overview a filter only changes figures and charts, so its table stays still.
  if(entering||changed&&!content.querySelector('.metrics')) rise([...content.querySelectorAll(`table.cards tbody tr${changed?',.grid > .card':''}`)],28);
  const from=entering?null:before;
  if(!entering&&!before) return;
  count(content,from?.figures);
  moveChart(content,from?.chart);
  moveBars(content,from?.bars);
  if(before) slidePills(root,before.pills);
}
// Fades a removed element out: a copy stays on screen for a moment while the real one is already gone.
export function leave(el){
  if(!el||!motionAllowed()) return;
  const ghost=el.cloneNode(true);
  ghost.querySelectorAll('[id]').forEach(x=>x.removeAttribute('id'));
  ghost.classList.remove('enter');
  ghost.inert=true;
  ghost.setAttribute('aria-hidden','true');
  document.body.append(ghost);
  ghost.querySelector('.modal')?.animate([{transform:'none'},{transform:'translateY(14px)'}],{duration:200,easing:'ease-in',fill:'forwards'});
  const boot=ghost.classList.contains('boot');
  if(boot) ghost.querySelector('.boot-mark').animate([{transform:'none'},{transform:'scale(1.25)'}],{duration:450,easing:EASE,fill:'forwards'});
  ghost.animate([{opacity:1},{opacity:0}],{duration:boot?450:200,easing:'ease-in',fill:'forwards'}).finished.finally(()=>ghost.remove());
}
// The new theme opens as a circle from the bottom right corner until it covers the top left one.
// Browsers without view transitions switch at once.
export function revealTheme(change){
  if(!motionAllowed()||!document.startViewTransition) return change();
  const x=innerWidth, y=innerHeight, corner=`${x}px ${y}px`;
  document.startViewTransition(change).ready.then(()=>document.documentElement.animate(
    {clipPath:[`circle(0 at ${corner})`,`circle(${Math.ceil(Math.hypot(x,y))}px at ${corner})`]},
    {duration:850,easing:'cubic-bezier(.45,0,.2,1)',pseudoElement:'::view-transition-new(root)'}
  )).catch(()=>{}); // a second click skips the animation; the theme has changed anyway
}
