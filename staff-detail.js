/* Optional confirmed employee transactions. The original report is never mutated. */
const StaffDetail69=(()=>{
 const key=v=>String(v??'').trim().toUpperCase().replace(/^G/,'').replace(/^0+(?=\d)/,'');
 const g=k=>'G'+k.padStart(14,'0');
 const integer=n=>Number.isSafeInteger(n)&&n>=0;
 function prepare(job,items){
  if(!items.length)return {job,restore:h=>h};
  const d=job.d,fail=s=>{throw Error('Zakupy pracownicze: '+s+' Możesz przejść na rozliczenie ręczne.');};
  if(d.hiddenReturns||d.pendingReturns)fail('szczegółowe odjęcie wymaga rozdzielonej sprzedaży i zwrotów.');
  if((d.overlapOther??0)>0||Number(job.fields.overlapRec)>0)fail('najpierw wyjaśnij wspólne wykluczenia.');
  const groups=new Map(),receipts=new Set(items.map(x=>x.receipt));let total=0,low=0,amount=0;
  const detailedReceipts=receipts.size;
  if(detailedReceipts>Number(job.fields.empRec)||detailedReceipts>=d.rec)fail('liczba szczegółowych paragonów jest nieprawidłowa.');
  for(const x of items){if(!/^\d+$/.test(key(x.id))||!integer(x.qty)||!x.qty||!integer(x.price)||!x.price)fail('nieprawidłowa cena lub liczba sztuk.');
   const k=key(x.id),a=groups.get(k)||{q:0,l:0,a:0,prices:new Map()};a.q+=x.qty;a.l+=x.price<1000?x.qty:0;a.a+=x.qty*x.price;a.prices.set(x.price,(a.prices.get(x.price)||0)+x.qty);groups.set(k,a);total+=x.qty;low+=x.price<1000?x.qty:0;amount+=x.qty*x.price;
  }
  if(total>d.empQty||d.empLow==null||low>d.empLow||total-low>d.empQty-d.empLow)fail('szczegóły nie zgadzają się z liczbą sztuk pracowniczych.');
  if(d.overlapLow!=null&&d.overlapLow<low)fail('liczba tanich sztuk we wspólnych wykluczeniach jest za mała.');
  if(job.rows.some(r=>r.emp&&groups.has(key(r.id))))fail('usuń oznaczenie całego indeksu jako pracowniczy w diagnostyce; szczegółowe sztuki są już odjęte.');
  for(const [k,a] of groups){const rr=job.rows.filter(r=>key(r.id)===k);if(rr.length!==1)fail(g(k)+(rr.length?' występuje w kilku dodatnich pozycjach.':' nie występuje w dodatniej sprzedaży.'));const r=rr[0];if(r.amount<a.a)fail(g(k)+' – kwota zakupu przekracza CSB raportu.');if(r.fixedQty!=null&&(r.fixedQty<a.q||((r.fixedQty===a.q)!==(r.amount===a.a))))fail(g(k)+' – liczba sztuk nie zgadza się z ręczną korektą.');if(r.amount===a.a&&r.fixedQty==null&&job.auditRows[r.rowKey].freeQty)fail('pozycja bezpłatna wymaga ręcznego rozliczenia.');a.original=r.rowKey;}
  const oldToNew=new Map(),newToOld=[],auditRows=[],rows=[],removed=new Map();
  const salesByKey=new Map(job.rows.map(r=>[r.rowKey,r]));
  for(let i=0;i<job.auditRows.length;i++){const raw=job.auditRows[i],r=salesByKey.get(i),a=r&&groups.get(key(r.id));if(a){removed.set(i,a);if(r.amount===a.a)continue;}
   const j=auditRows.length;oldToNew.set(i,j);newToOld.push(i);if(a){const rest=r.amount-a.a;const fixed=r.fixedQty==null?null:r.fixedQty-a.q;
    auditRows.push({...raw,amount:rest/100,csn:NaN,cz:NaN,override:fixed,emp:false,ev:null,cand:[]});rows.push({...r,rowKey:j,amount:rest,net:null,cost:null,fixedQty:fixed,emp:false});
   }else{auditRows.push({...raw,ev:null,cand:[]});if(r)rows.push({...r,rowKey:j});}
  }
  const nd={...d,qty:d.qty-total,rec:d.rec-detailedReceipts,empQty:d.empQty-total,empLow:d.empLow-low,overlapLow:d.overlapLow==null?null:d.overlapLow-low};
  if(nd.qty<rows.reduce((n,r)=>n+(r.fixedQty??1),0)||!rows.length)fail('pozostała pula sztuk nie zgadza się z raportem.');
  if(nd.qty<nd.empQty||nd.qty<nd.cardQty||nd.qty<nd.ret)fail('pozostała pula jest mniejsza od innych wykluczeń.');
  // The denominator was already reduced. Adjust gross receipts for promotion limits and residual audit only.
  const fields={...job.fields,qty:String(nd.qty),rec:String(nd.rec),empRec:String(Number(job.fields.empRec)-detailedReceipts),empQty:String(nd.empQty),empLowH3:String(nd.empLow),overlapLow:nd.overlapLow==null?'':String(nd.overlapLow)};
  const shift=x=>x==null?x:x+low;
  function restore(h){if(!h?.used)return h;
   const witness=(h.witness||[]).map(w=>({...w,rowKey:newToOld[w.rowKey]}));const by=new Map(witness.map(w=>[w.rowKey,w]));
   for(const [i,a] of removed){let w=by.get(i);const detailPrices=[...a.prices].map(([p,q])=>({p,q}));if(!w){if(oldToNew.has(i))continue;w={id:job.auditRows[i].id,rowKey:i,q:0,l:0,prices:[]};witness.push(w);}
    const had=w.q===0||w.prices?.length;w.q+=a.q;w.l+=a.l;w.prices=had?[...(w.prices||[]),...detailPrices]:[];w.staffDetail={q:a.q,low:a.l,amount:a.a,prices:detailPrices};
   }
   const plan={...h.plan,base:h.plan.base+total,overlap:h.plan.overlap+low,enteredLow:h.plan.enteredLow==null?null:h.plan.enteredLow+low,lo:shift(h.plan.lo),hi:shift(h.plan.hi)};
   const out={...h,plan,witness,low:shift(h.low),lowMin:shift(h.lowMin),lowMax:shift(h.lowMax),physicalLow:{...h.physicalLow,lo:shift(h.physicalLow.lo),hi:shift(h.physicalLow.hi)},conditionalLow:h.conditionalLow?.map(shift)??null,distribution:(h.distribution||[]).map(([l,s])=>[shift(l),s]),staffDetail:{qty:total,receipts:detailedReceipts,low,amount,remaining:nd.qty,rows:[...removed].map(([rowKey,a])=>({rowKey,q:a.q,low:a.l,amount:a.a}))}};
   if(h.qualification45)out.qualification45={...h.qualification45,lo:shift(h.qualification45.lo),hi:shift(h.qualification45.hi)};
   return out;
  }
  return {job:{...job,d:nd,fields,rows,auditRows},restore};
 }
 return {key,g,prepare};
})();
let staffCodesPromise;
function loadStaffCodes69(){if(window.UPT_BARCODES)return Promise.resolve(window.UPT_BARCODES);if(!staffCodesPromise)staffCodesPromise=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='upt-kody.js';s.onload=()=>window.UPT_BARCODES?resolve(window.UPT_BARCODES):reject(Error('Brak bazy kodów'));s.onerror=()=>reject(Error('Nie udało się wczytać bazy kodów. Wpisz indeks G ręcznie.'));document.head.append(s);}).catch(e=>{staffCodesPromise=null;throw e;});return staffCodesPromise;}
window.attachStaffDetail69=function(e,sync){
 const pane=document.createElement('details');pane.className='staff-detail69';pane.innerHTML=`<summary>Opcjonalnie · rozlicz konkretne produkty</summary><label class="sd69-toggle"><input type="checkbox" class="sd69-enabled"> Wprowadź wszystkie produkty z tego paragonu</label><div class="sd69-body" hidden><p class="small">Skanuj kod główny lub wpisz indeks G. Podaj cenę faktycznie zapłaconą za jedną sztukę. Pozycje zostaną odjęte od CSB i liczby sztuk przed analizą. Nie dodawaj zwróconych produktów ani sprzedanych kart.</p><div class="sd69-grid"><label>Kod kreskowy lub indeks<input class="sd69-code" autocomplete="off" placeholder="np. G00000000818647"></label><button type="button" class="btn sd69-find">Sprawdź</button></div><div class="sd69-status small" role="status">Gotowy do skanowania.</div><div class="sd69-manual" hidden><label>Indeks z etykiety<input class="sd69-index" autocomplete="off" placeholder="np. G00000000818647"></label><button type="button" class="btn sd69-use">Sprawdź indeks</button></div><div class="sd69-grid sd69-pricegrid"><label>Cena za sztukę (zł)<input class="sd69-price" type="number" min="0.01" step="0.01" placeholder="np. 39,00"></label><label>Ilość<input class="sd69-qty" type="number" min="1" step="1" value="1"></label><button type="button" class="btn primary sd69-add" disabled>Dodaj produkt</button></div><div class="sd69-items"></div></div>`;
 e.card.append(pane);const q=s=>pane.querySelector(s),enabled=q('.sd69-enabled'),body=q('.sd69-body'),status=q('.sd69-status'),code=q('.sd69-code'),manual=q('.sd69-manual'),idx=q('.sd69-index'),price=q('.sd69-price'),qty=q('.sd69-qty'),add=q('.sd69-add');let chosen=null,token=0;const items=[];
 e.detail={enabled,items};
 function redraw(){const list=q('.sd69-items');list.replaceChildren();items.forEach((x,i)=>{const row=document.createElement('div');row.className='sd69-item';const text=document.createElement('span');text.textContent=`${StaffDetail69.g(x.id)} · ${x.qty} × ${(x.price/100).toFixed(2).replace('.',',')} zł`;const del=document.createElement('button');del.type='button';del.className='btn sm';del.textContent='Usuń';del.onclick=()=>{items.splice(i,1);redraw();};row.append(text,del);list.append(row);});if(enabled.checked){e.low.value=items.reduce((n,x)=>n+(x.price<1000?x.qty:0),0);e.high.value=items.reduce((n,x)=>n+(x.price>=1000?x.qty:0),0);}sync();}
 function select(raw,{focus=true,keepManual=false}={}){const k=StaffDetail69.key(raw);chosen=null;add.disabled=true;status.dataset.state='pending';if(!/^\d+$/.test(k)){status.textContent='Wpisz poprawny indeks, np. G00000000818647.';return;}
  const all=state.rows.filter(r=>StaffDetail69.key(r.id)===k),matches=all.filter(r=>r.amount>0);if(matches.length!==1){status.dataset.state='missing';status.textContent=matches.length?'Indeks '+StaffDetail69.g(k)+' występuje w kilku dodatnich pozycjach raportu — użyj trybu ręcznego.':all.some(r=>r.amount<0)?'Indeks '+StaffDetail69.g(k)+' znaleziono tylko w zwrotach, bez dodatniej sprzedaży. Nie można go odjąć.':'Indeks '+StaffDetail69.g(k)+' nie występuje w sprzedaży wgranego raportu. Sprawdź etykietę.';manual.hidden=false;return;}
  chosen=k;const p=UPT_PRICES[k],r=matches[0];status.dataset.state='found';status.textContent='✓ Znaleziono indeks '+StaffDetail69.g(k)+' w raporcie sprzedaży · CSB '+money(r.amount)+' zł'+(p!=null?' · cena katalogowa '+money(p/100)+' zł':' · poza katalogiem')+'. Podaj faktyczną cenę.';manual.hidden=!keepManual;add.disabled=false;if(focus)price.focus();}
 async function lookup(){const v=code.value.trim(),t=++token;chosen=null;add.disabled=true;manual.hidden=true;if(/^G\d+$/i.test(v)){select(v);return;}if(!v){status.textContent='Zeskanuj kod kreskowy lub wpisz indeks G.';return;}status.dataset.state='pending';status.textContent='Sprawdzanie kodu…';try{const map=await loadStaffCodes69();if(t!==token)return;const found=map[v];if(typeof found==='string'){select(found);return;}status.textContent=Array.isArray(found)?'Kod niejednoznaczny. Wybierz właściwy indeks z etykiety: '+found.map(StaffDetail69.g).join(', '):'Nie znaleziono kodu '+v+'. Wpisz indeks z etykiety, np. G00000000818647.';}catch(err){if(t!==token)return;status.textContent=err.message;}status.dataset.state='missing';manual.hidden=false;idx.focus();}
 enabled.onchange=()=>{body.hidden=!enabled.checked;for(const control of e.card.querySelectorAll('.staff-receipt-fields input,.staff-receipt-fields button'))control.disabled=enabled.checked;redraw();if(enabled.checked){loadStaffCodes69().catch(()=>{});code.focus();}};
 q('.sd69-find').onclick=lookup;q('.sd69-use').onclick=()=>{++token;select(idx.value);};code.addEventListener('input',()=>{++token;chosen=null;add.disabled=true;status.dataset.state='pending';if(/^G\d+$/i.test(code.value.trim()))select(code.value,{focus:false});else status.textContent='Zeskanuj kod lub wpisz indeks G.';});idx.addEventListener('input',()=>{++token;select(idx.value,{focus:false,keepManual:true});});code.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key==='Tab'&&!ev.shiftKey&&code.value.trim()){ev.preventDefault();lookup();}});idx.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();++token;select(idx.value);}});
 add.onclick=()=>{if(!chosen)return;const p=Math.round(Number(price.value)*100),n=Number(qty.value);if(!price.value||!Number.isSafeInteger(p)||p<=0||Math.abs(Number(price.value)*100-p)>1e-6||!Number.isSafeInteger(n)||n<1){status.textContent='Podaj dodatnią cenę z dokładnością do grosza i całkowitą ilość.';return;}
 const found=items.find(x=>x.id===chosen&&x.price===p);if(found)found.qty+=n;else items.push({id:chosen,price:p,qty:n});redraw();chosen=null;code.value='';idx.value='';price.value='';qty.value='1';add.disabled=true;status.dataset.state='found';status.textContent='Dodano produkt. Zeskanuj następny.';code.focus();};price.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();add.click();}});
};
