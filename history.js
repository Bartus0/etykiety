
(() => {
  const prefix = 'essentiali.upt.daily.v1:';
  const byId = id => document.getElementById(id);
  const results = byId('homeUptHistory');
  const note = byId('homeUptHistoryNote');
  const notice = byId('homeUptHistoryNotice');
  const number = new Intl.NumberFormat('pl-PL');
  const upt = new Intl.NumberFormat('pl-PL', {minimumFractionDigits:2,maximumFractionDigits:2});
  let midnightTimer;

  function isDay(day) {
    if(typeof day!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
    const date=new Date(day+'T00:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10)===day;
  }
  function isCount(value) {
    return Number.isSafeInteger(value) && value>=0;
  }
  function valid(record) {
    return record && isCount(record.contestUnits) && isCount(record.contestReceipts)
      && isCount(record.allUnits) && isCount(record.allReceipts) && record.contestReceipts>0
      && record.contestReceipts<=record.allReceipts && record.contestUnits<=record.allUnits;
  }
  function showMetric(id,units,receipts) {
    byId(id).textContent=upt.format(Number(units)/Number(receipts));
    byId(id+'Counts').textContent=`${number.format(units)} szt. / ${number.format(receipts)} par.`;
  }
  function render() {
    try {
      const today=localDate();
      const totals={contestUnits:0n,contestReceipts:0n,allUnits:0n,allReceipts:0n};
      let days=0,todaySaved=false;
      for(let index=0;index<localStorage.length;index++){
        const key=localStorage.key(index);
        if(!key?.startsWith(prefix))continue;
        const date=key.slice(prefix.length);
        if(!isDay(date) || date>today)continue;
        let record;
        try{record=JSON.parse(localStorage.getItem(key));}catch{continue;}
        if(!valid(record))continue;
        if(date===today){todaySaved=true;continue;}
        for(const count of Object.keys(totals))totals[count]+=BigInt(record[count]);
        days++;
      }
      results.hidden=days===0;
      if(days){
        showMetric('homeHistoryContest',totals.contestUnits,totals.contestReceipts);
        showMetric('homeHistoryGeneral',totals.allUnits,totals.allReceipts);
      }
      const summary=days ? (days===1?'Historia obejmuje 1 dzień.':`Historia obejmuje ${number.format(days)} dni.`)
        : 'Brak zapisów z zakończonych dni.';
      note.textContent=summary+(todaySaved?' Dzisiejszy zapis wliczy się od jutra.':'');
    }catch{
      results.hidden=true;
      note.textContent='Historia jest niedostępna w tej przeglądarce.';
    }
  }

  window.recordUptDay=({date,period,contestUnits,contestReceipts,allUnits,allReceipts})=>{
    if(period?.from && period?.to && period.from!==period.to){
      notice.textContent='Ostatni raport obejmuje kilka dni. Do historii trafiają raporty jednodniowe.';
      return;
    }
    const record={contestUnits,contestReceipts,allUnits,allReceipts};
    if(!isDay(date) || !valid(record))return;
    try{
      localStorage.setItem(prefix+date,JSON.stringify(record));
      notice.textContent='';
      render();
    }catch{
      notice.textContent='Nie udało się zapisać wyniku w historii przeglądarki.';
    }
  };

  function refreshAtMidnight() {
    clearTimeout(midnightTimer);
    render();
    const midnight=new Date();
    midnight.setHours(24,0,0,100);
    midnightTimer=setTimeout(refreshAtMidnight,midnight.getTime()-Date.now());
  }
  window.addEventListener('storage',event=>{
    if(event.key===null || event.key.startsWith(prefix))render();
  });
  window.addEventListener('focus',refreshAtMidnight);
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden)refreshAtMidnight();
  });
  refreshAtMidnight();
})();
