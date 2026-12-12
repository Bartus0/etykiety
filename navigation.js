
/* v4.6.3: wizard navigation / desktop-form presentation layer. Calculation engine unchanged. */
(()=>{
 function canOpenStep(n){return n===1||n===activeStep||completed.has(n)||completed.has(n-1);} 
 setActive=function(i){activeStep=i;document.querySelectorAll('.step-link').forEach(b=>{const n=Number(b.dataset.step);b.classList.toggle('current',n===i);b.classList.toggle('done',completed.has(n)&&n!==i);const num=b.querySelector('.num');if(num)num.innerHTML=completed.has(n)&&n!==i?TICK:String(n);b.disabled=!canOpenStep(n);});document.querySelectorAll('.step').forEach(p=>{p.classList.add('hidden');p.classList.remove('wizard-active');});const active=document.getElementById('step'+i);if(active){active.classList.remove('hidden');active.classList.add('wizard-active');}};
 complete=function(i){completed.add(i);setActive(activeStep);};
 showStep=function(i,scroll=true){const el=document.getElementById('step'+i);if(!el)return;el.classList.remove('hidden');setActive(i);};
 hideAfter=function(i){for(let n=i+1;n<=4;n++){const p=document.getElementById('step'+n);if(p)p.classList.add('hidden');completed.delete(n);}setActive(i);};
 const headingP=document.querySelector('#tab-calc .heading p'); if(headingP) headingP.textContent='Kreator analizy sprzedaży · przechodzenie etapami bez przewijania.';
 const railNote=document.querySelector('.rail-note'); if(railNote) railNote.remove();
 const visible=[...document.querySelectorAll('.step')].findIndex(x=>!x.classList.contains('hidden'));
 setActive(visible>=0?visible+1:1);
})();
