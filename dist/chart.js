// Cash flow chart: smooth lines and the details shown under the pointer.

// Draws a curve through [x,y] points that never rises above or dips below them (monotone cubic), so a
// running total never looks lower or higher than it was. It returns short straight steps because
// motion.js reads and moves the line point by point.
export function smoothPath(pts,steps=10){
  if(pts.length<2) return pts.length?`M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}h0.1`:'';
  const slope=pts.slice(1).map((p,i)=>(p[1]-pts[i][1])/(p[0]-pts[i][0]));
  const tangent=pts.map((_,i)=>{
    const a=slope[i-1], b=slope[i];
    if(a===undefined||b===undefined) return a??b;
    return a*b<=0?0:2*a*b/(a+b);
  });
  const out=[pts[0]];
  for(let i=1;i<pts.length;i++){
    const [x0,y0]=pts[i-1], [x1,y1]=pts[i], h=x1-x0;
    if(y0===y1){ out.push(pts[i]); continue; }
    for(let s=1;s<=steps;s++){
      const t=s/steps, u=1-t;
      out.push([x0+h*t,(1+2*t)*u*u*y0+t*u*u*h*tangent[i-1]+t*t*(3-2*t)*y1-t*t*u*h*tangent[i]]);
    }
  }
  return out.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(1)},${y.toFixed(1)}`).join('');
}

/* ---------- Details under the pointer ---------- */
const hide=box=>{ box.classList.remove('active'); delete box.dataset.at; };
function show(box,index){
  const {width,points}=JSON.parse(box.dataset.chart), i=Math.max(0,Math.min(points.length-1,index)), p=points[i];
  box.dataset.at=i;
  const line=box.querySelector('.chart-cursor');
  line.setAttribute('x1',p.x); line.setAttribute('x2',p.x);
  box.querySelectorAll('.chart-mark').forEach((c,n)=>{ c.setAttribute('cx',p.x); c.setAttribute('cy',p.y[n]); });
  const tip=box.querySelector('.chart-tip');
  tip.querySelector('strong').textContent=p.title;
  tip.querySelectorAll('b').forEach((b,n)=>{ b.textContent=p.values[n]; });
  // Beside the line, on the side with more room, and never outside the chart.
  const at=p.x/width*box.clientWidth, left=p.x>width/2?at-tip.offsetWidth-14:at+14;
  tip.style.left=`${Math.max(0,Math.min(box.clientWidth-tip.offsetWidth,left))}px`;
  box.classList.add('active');
}
function track(ev){
  const box=ev.target.closest?.('.chart-box');
  document.querySelectorAll('.chart-box.active').forEach(b=>{ if(b!==box) hide(b); });
  if(!box) return;
  const {width,points}=JSON.parse(box.dataset.chart), r=box.getBoundingClientRect(), x=(ev.clientX-r.left)/r.width*width;
  show(box,points.reduce((best,p,i)=>Math.abs(p.x-x)<Math.abs(points[best].x-x)?i:best,0));
}
const listen=(type,fn)=>globalThis.document?.addEventListener?.(type,fn);
listen('pointermove',track);
listen('pointerdown',track);
listen('focusin',ev=>{ if(ev.target.matches?.('.chart-box:focus-visible')) show(ev.target,Infinity); });
listen('focusout',ev=>{ if(ev.target.matches?.('.chart-box')) hide(ev.target); });
listen('keydown',ev=>{
  const box=ev.target.closest?.('.chart-box'), step={ArrowLeft:-1,ArrowRight:1}[ev.key];
  if(!box||!step) return;
  ev.preventDefault();
  show(box,Number(box.dataset.at??Infinity)+step);
});
