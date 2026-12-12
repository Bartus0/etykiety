
/* v4.6.4: presentation adapter. Original engine above is unchanged. */
(()=>{
 const oldChart=chart, by=id=>document.getElementById(id), write=(id,t)=>{by(id).textContent=t;};
 const rounded=v=>v>1e-10&&v<.005?'(<0,01)':fmt2(Math.max(0,v)), margin=(b,l,h)=>'−'+rounded(b-l)+' / +'+rounded(h-b);
 const count=(b,l,h,n)=>'−'+Math.max(0,Math.round((b-l)*n))+' / +'+Math.max(0,Math.round((h-b)*n))+' szt.';
 const empty=()=>{for(const id of ['marginUnits','uptGap','nearUnits','wideUnits','eligibleShare','summaryStability','summaryStabilityText'])write(id,'–');by('shareRing').style.background='conic-gradient(#e6edf7 0% 100%)';by('stabilityFill').style.width='0%';};
 function redraw(best,min,max,general,nearMin,nearMax){
  if(![best,min,max,general].every(Number.isFinite)){empty();return;}
  const n=intVal('rec')-intOr0('empRec')-intOr0('cardRec')+intOr0('overlapRec'),qty=intVal('qty');
  const near=Number.isFinite(nearMin)&&Number.isFinite(nearMax), single=near&&Math.abs(nearMax-nearMin)<1e-10, broad=max-min>1e-10;
  const useWide=!near||(single&&broad&&!modelContext.range570?.display?.used), lo=useWide?min:nearMin,hi=useWide?max:nearMax;
  // Round the actual deltas, not the endpoints; no change to either model range.
  write('uptErr',margin(best,lo,hi));write('nearMargin',near?margin(best,nearMin,nearMax):'Niedostępny');write('wideMargin',margin(best,min,max));
  write('marginUnits',n>0?count(best,lo,hi,n)+' · zmiana licznika':'–');write('nearUnits',near&&n>0?count(best,nearMin,nearMax,n)+' względem szacunku':'–');write('wideUnits',n>0?count(best,min,max,n)+' względem szacunku':'–');


  write('uptGap',(general-best>=0?'−':'+')+fmt2(Math.abs(general-best)));const share=qty>0&&n>0?Math.max(0,Math.min(100,100*Math.round(best*n)/qty)):null;
  write('eligibleShare',share===null?'–':share.toLocaleString('pl-PL',{maximumFractionDigits:1})+'%');by('shareRing').style.background=share===null?'#e6edf7':`conic-gradient(#397bd7 0% ${share}%, #e6edf7 ${share}% 100%)`;
  // Draw two separate lanes, with a shared, linear axis and exact solver endpoints.
  const svg=by('resultChart'), low=Math.max(0,Math.min(min,best,general)-.04),high=Math.max(low+.1,Math.max(max,best,general)+.04),x=v=>96+(v-low)/(high-low)*486;
  const lane=(l,h,y,color)=>Math.abs(h-l)<1e-10?`<circle cx="${x(l)}" cy="${y+8}" r="5" fill="${color}"/>`:`<rect x="${x(l)}" y="${y}" width="${Math.max(1,x(h)-x(l))}" height="16" rx="5" fill="${color}"/>`;
  let ticks='';for(let i=0;i<5;i++){const value=low+(high-low)*i/4,pos=x(value);ticks+=`${i>0&&i<4?`<line x1="${pos}" y1="29" x2="${pos}" y2="119" stroke="#e7edf5"/>`:``}<text x="${pos}" y="140" text-anchor="middle" font-size="11" fill="#66768b">${fmt2(value)}</text>`;}
  svg.innerHTML=`${ticks}<text x="3" y="53" font-size="11" fill="#47617f">Główny</text><text x="3" y="90" font-size="11" fill="#66768b">Szerszy</text><rect x="96" y="39" width="486" height="16" rx="5" fill="#f0f4f9"/><rect x="96" y="76" width="486" height="16" rx="5" fill="#f0f4f9"/>${near?lane(nearMin,nearMax,39,'#6ba2ed'):'<text x="105" y="50" fill="#66768b" font-size="10">Niedostępny</text>'}${lane(min,max,76,'#b9d1f6')}<line x1="${x(general)}" x2="${x(general)}" y1="27" y2="111" stroke="#8795a7" stroke-width="1.5" stroke-dasharray="4 4"/><line x1="${x(best)}" x2="${x(best)}" y1="25" y2="110" stroke="#2868d9" stroke-width="2.5"/><circle cx="${x(best)}" cy="84" r="5" fill="#2868d9" stroke="white" stroke-width="1.5"/>${near?`<circle cx="${x(best)}" cy="47" r="5" fill="#2868d9" stroke="white" stroke-width="1.5"/>`:''}<text x="${x(best)}" y="17" font-size="13" font-weight="700" text-anchor="middle" fill="#215dbe">${fmt2(best)}</text>`;
 }
 chart=function(...args){oldChart.apply(this,args);redraw(...args);};
 function syncStability(){if(by('uptMain').textContent==='–'){empty();return;}const val=by('stabilityDiag').textContent, detail=by('stabilityText').textContent;write('summaryStability',val);write('summaryStabilityText',detail);const num=Number(val.replace(',','.'));by('stabilityFill').style.width=Number.isFinite(num)?Math.max(0,Math.min(100,num*1000))+'%':'0%';}
 const observer=new MutationObserver(syncStability);for(const id of ['uptMain','stabilityDiag','stabilityText'])observer.observe(by(id),{childList:true,subtree:true,characterData:true});
})();
