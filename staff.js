
(()=>{
 const by=id=>document.getElementById(id),list=by('staffReceiptList'),legacy=by('staffLegacy'),editor=by('staffEditor'),toggle=by('staffToggle');let entries=[],seq=0,mode='cards';
 const count=v=>v!==''&&Number.isSafeInteger(Number(v))&&Number(v)>=0?Number(v):null;
 function sync(notify=true){let lo=0,hi=0,invalid=false;for(const e of entries){const a=count(e.low.value),b=count(e.high.value);invalid||=a===null||b===null||(a??0)+(b??0)===0;lo+=a??0;hi+=b??0;e.total.textContent=(a??0)+(b??0)+' szt.';e.card.classList.toggle('staff-invalid',a===null||b===null||(a??0)+(b??0)===0);}
  by('staffCount').textContent=entries.length;by('staffHigh').textContent=hi;by('staffLow').textContent=lo;by('staffEmpty').hidden=entries.length>0;
  entries.forEach((e,i)=>{e.name.textContent='Paragon '+(i+1);e.low.setAttribute('aria-label','Paragon '+(i+1)+': poniżej 10 zł');e.high.setAttribute('aria-label','Paragon '+(i+1)+': od 10 zł');});
  if(mode==='cards'){by('empRec').value=entries.length;by('empQty').value=lo+hi;by('empLowH3').value=lo;by('empDraftInvalid').value=invalid?'1':'0';by('staffValidation').textContent=invalid?'Uzupełnij każdy paragon. Łączna liczba sztuk musi być większa od zera.':'';}
  else{by('empLowH3').value='';by('empDraftInvalid').value='0';by('staffValidation').textContent='';}
  if(notify){by('empQty').dispatchEvent(new Event('input',{bubbles:true}));}
 }
 function add(){const key=++seq,card=document.createElement('article');card.className='staff-receipt';card.innerHTML=`<div class="staff-receipt-top"><span class="staff-receipt-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 3l2 2 3-2 2 2 2-2 3 2 2-2v18l-2-2-3 2-2-2-2 2-3-2-2 2z"/><path d="M9 10h6M9 14h6"/></svg></span><div class="staff-receipt-title"><strong></strong><span>Zakup pracowniczy</span></div><b class="staff-receipt-total">0 szt.</b><button type="button" class="staff-remove" title="Usuń paragon" aria-label="Usuń paragon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div><div class="staff-receipt-fields"><label for="staff-high-${key}"><span>Od 10,00 zł</span><small>Włącznie z 10 zł</small><div class="staff-stepper"><button type="button" data-step="-1" data-target="high" aria-label="Odejmij sztukę od 10 zł">−</button><input id="staff-high-${key}" type="number" min="0" step="1" inputmode="numeric" value="0"><button type="button" data-step="1" data-target="high" aria-label="Dodaj sztukę od 10 zł">+</button></div></label><label for="staff-low-${key}"><span>Poniżej 10,00 zł</span><small>Od 0 do 9,99 zł</small><div class="staff-stepper"><button type="button" data-step="-1" data-target="low" aria-label="Odejmij sztukę poniżej 10 zł">−</button><input id="staff-low-${key}" type="number" min="0" step="1" inputmode="numeric" value="0"><button type="button" data-step="1" data-target="low" aria-label="Dodaj sztukę poniżej 10 zł">+</button></div></label></div>`;
  const e={card,name:card.querySelector('.staff-receipt-title strong'),total:card.querySelector('.staff-receipt-total'),low:card.querySelector('#staff-low-'+key),high:card.querySelector('#staff-high-'+key)};
  e.low.addEventListener('input',()=>sync());e.high.addEventListener('input',()=>sync());card.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.classList.contains('staff-remove')){entries=entries.filter(x=>x!==e);card.remove();sync();return;}if(b.dataset.step){const input=e[b.dataset.target];input.value=Math.max(0,(count(input.value)??0)+Number(b.dataset.step));sync();}});entries.push(e);list.append(card);window.attachStaffDetail69?.(e,sync);sync();e.high.focus();
 }
 function setMode(next,notify=true){mode=next;const cards=mode==='cards';editor.hidden=!cards;legacy.hidden=cards;toggle.textContent=cards?'Wpisz sumy':'Wróć do osobnych paragonów';toggle.setAttribute('aria-expanded',String(!cards));sync(notify);}
 by('addStaffReceipt').addEventListener('click',add);toggle.addEventListener('click',()=>setMode(mode==='cards'?'legacy':'cards'));
 window.staffDetailSnapshot69=()=>mode==='cards'?entries.flatMap((e,i)=>e.detail?.enabled.checked?e.detail.items.map(x=>({...x,receipt:i})):[]):[];
 window.resetStaffReceipts=()=>{entries=[];seq=0;list.replaceChildren();for(const id of ['staffFold','advancedFold']){const d=by(id);if(d)d.open=false;}by('empRec').value='0';by('empQty').value='0';setMode('cards',false);};
 window.resetStaffReceipts();
 
})();

