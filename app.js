const $ = id => document.getElementById(id);
const M = ChemModel;
let s, samples, events, elapsed, paused, last, sampleClock;
const particles = Array.from({length:100}, () => ({x:Math.random(), y:Math.random(), vx:(Math.random()-.5)*.22, vy:(Math.random()-.5)*.3}));
function reset() {
  s = {t:298, v:1, ...M.target(.08,1,298), catalyst:false};
  samples=[]; events=[]; elapsed=0; sampleClock=0; paused=false; last=performance.now();
  $('temperature').value=298; $('volume').value=1; $('catalyst').checked=false;
  $('pause').textContent='Ⅱ 일시정지';
  $('direction').textContent='동적 평형';
  $('explain').textContent='정반응과 역반응이 같은 속도로 진행되어 농도가 일정합니다.';
  record(); render();
}
function record() {samples.push({t:elapsed,a:s.n4/s.v,b:s.n2/s.v});}
function change(kind, value) {
  record();
  if(kind==='t') s.t=value;
  if(kind==='v') s.v=value;
  if(kind==='n4') s.n4+=.01;
  if(kind==='n2') s.n2+=.01;
  events.push(elapsed); record();
  const q=M.q(s.n2,s.n4,s.v), k=M.K(s.t);
  const dir=q<k ? '정반응 → NO₂ 생성' : '역반응 ← N₂O₄ 생성';
  $('direction').textContent=Math.abs(q/k-1)<.001?'동적 평형':dir;
  const descriptions={t:'온도가 바뀌면 K가 변합니다. 가열 시 흡열 방향인 정반응, 냉각 시 역반응이 유리합니다.',v:'부피 변화 직후 두 농도가 함께 바뀝니다. 이후 압축 시 N₂O₄ 쪽, 팽창 시 NO₂ 쪽으로 반응합니다. K는 일정합니다.',n4:'N₂O₄ 첨가 직후 Q가 작아집니다. 첨가한 N₂O₄의 일부가 반응해 NO₂가 생성됩니다.',n2:'NO₂ 첨가 직후 Q가 커집니다. 첨가한 NO₂의 일부가 반응해 N₂O₄가 생성됩니다.'};
  $('explain').textContent=descriptions[kind]; render();
}
$('temperature').addEventListener('input', e=>change('t',+e.target.value));
$('volume').addEventListener('input', e=>change('v',+e.target.value));
$('add4').onclick=()=>change('n4'); $('add2').onclick=()=>change('n2');
$('catalyst').onchange=e=>{
  s.catalyst=e.target.checked;
  $('explain').textContent=s.catalyst?'촉매를 사용하면 정반응과 역반응이 모두 빨라집니다. K와 최종 평형 조성은 그대로입니다.':'촉매를 제거했습니다. 최종 조성은 같고 평형에 도달하는 시간만 길어집니다.';
};
$('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'▶ 계속하기':'Ⅱ 일시정지'; render();};
$('reset').onclick=reset;
function surface(id) {
  const c=$(id), r=c.getBoundingClientRect(), d=window.devicePixelRatio||1;
  if(c.width!==Math.round(r.width*d)||c.height!==Math.round(r.height*d)){c.width=Math.round(r.width*d);c.height=Math.round(r.height*d);}
  const ctx=c.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,r.width,r.height);
  return {ctx,w:r.width,h:r.height};
}
function vessel(dt=0) {
  const {ctx:c,w,h}=surface('particles');
  const width=w*(.48+.42*(s.v-.5)/1.5), left=(w-width)/2, top=15, height=h-28;
  c.save();c.beginPath();c.roundRect(left,top,width,height,16);c.clip();
  c.fillStyle=`rgba(169,91,39,${Math.min(.62, .03+s.n2/s.v*7)})`;c.fillRect(left,top,width,height);
  // Constant display count: particles illustrate mole fractions, not absolute amount.
  const fraction=s.n2/(s.n2+s.n4);
  particles.forEach((p,i)=>{
    p.x+=p.vx*dt*Math.sqrt(s.t/298);p.y+=p.vy*dt*Math.sqrt(s.t/298);
    if(p.x<0||p.x>1){p.vx*=-1;p.x=Math.max(0,Math.min(1,p.x));}
    if(p.y<0||p.y>1){p.vy*=-1;p.y=Math.max(0,Math.min(1,p.y));}
    const x=left+10+p.x*(width-20), y=top+10+p.y*(height-20);
    c.fillStyle=i<Math.round(fraction*100)?'#ac623c':'#d8e7df';c.strokeStyle=i<Math.round(fraction*100)?'#8e4e2c':'#739c89';
    c.beginPath();c.arc(x,y,4.3,0,Math.PI*2);c.fill();c.stroke();
    if(i>=Math.round(fraction*100)){c.beginPath();c.arc(x+5,y+2,3.5,0,Math.PI*2);c.fill();c.stroke();}
  });c.restore();c.strokeStyle='#8fa99d';c.lineWidth=2;c.beginPath();c.roundRect(left,top,width,height,16);c.stroke();
  c.font='11px system-ui';c.fillStyle='#527463';c.textAlign='center';c.fillText(`${s.v.toFixed(2)} L`,w/2,h-1);
}
function graph() {
  const {ctx:c,w,h}=surface('graph'), l=52,r=14,t=22,b=30, gw=w-l-r, gh=h-t-b;
  const start=Math.max(0,elapsed-60), end=Math.max(20,elapsed);
  const visible=samples.filter(p=>p.t>=start);
  const max=Math.max(.06,...visible.map(p=>Math.max(p.a,p.b)))*1.15;
  const x=v=>l+(v-start)/(end-start)*gw, y=v=>t+gh-v/max*gh;
  c.font='10px system-ui';c.lineWidth=1;
  for(let i=0;i<=4;i++){
    const val=max*i/4, yy=y(val);c.strokeStyle='#e9ede5';c.beginPath();c.moveTo(l,yy);c.lineTo(w-r,yy);c.stroke();
    c.fillStyle='#7a887d';c.textAlign='right';c.fillText(val.toFixed(3),l-8,yy+3);
    c.textAlign='center';c.fillText((start+(end-start)*i/4).toFixed(0),l+gw*i/4,h-12);
  }
  c.textAlign='left';c.fillText('농도 (mol/L)',l,11);c.textAlign='right';c.fillText('시간 (s)',w-r,h-1);
  c.save();c.beginPath();c.rect(l,t,gw,gh);c.clip();
  c.setLineDash([3,4]);c.strokeStyle='#c4cabc';events.filter(e=>e>=start).forEach(e=>{c.beginPath();c.moveTo(x(e),t);c.lineTo(x(e),t+gh);c.stroke();});c.setLineDash([]);
  for(const [key,color] of [['a','#348674'],['b','#b66a43']]){c.strokeStyle=color;c.lineWidth=2.5;c.beginPath();visible.forEach((p,i)=>{if(i===0)c.moveTo(x(p.t),y(p[key]));else c.lineTo(x(p.t),y(p[key]));});c.stroke();}
  c.restore();
}
function render() {
  const q=M.q(s.n2,s.n4,s.v), k=M.K(s.t), equilibrium=Math.abs(q/k-1)<.005;
  $('q').textContent=q.toFixed(4);$('k').textContent=k.toFixed(4);
  $('pressure').textContent=((s.n2+s.n4)*.082057*s.t/s.v).toFixed(2)+' atm';
  $('n4').textContent=(s.n4/s.v).toFixed(4)+' M';$('n2').textContent=(s.n2/s.v).toFixed(4)+' M';
  $('temp-value').textContent=s.t+' K · '+(s.t-273.15).toFixed(1)+' °C';$('vol-value').textContent=s.v.toFixed(2)+' L';
  $('status').textContent=paused?'일시정지':equilibrium?'평형 상태':q<k?'정반응 진행 중 →':'← 역반응 진행 중';
  vessel();graph();
}
function frame(now) {
  const dt=Math.min((now-last)/1000,.08);last=now;
  if(!paused){
    elapsed+=dt;
    const total=2*s.n4+s.n2, target=M.target(total,s.v,s.t), f=1-Math.exp(-dt*(s.catalyst?1.6:.35));
    s.n2+=(target.n2-s.n2)*f;s.n4=(total-s.n2)/2;
    sampleClock+=dt;if(sampleClock>=.1){record();sampleClock=0;}
    while(samples.length>1&&samples[1].t<elapsed-60)samples.shift();events=events.filter(e=>e>=elapsed-60);
  }
  render();vessel(paused?0:dt);requestAnimationFrame(frame);
}
reset();requestAnimationFrame(frame);
