
  const loginEl = document.getElementById('login');
  const passwordEl = document.getElementById('password');
  const fullNameEl = document.getElementById('fullName');
  const positionEl = document.getElementById('position');
  const footerColorEl = document.getElementById('footerColor');

  const generateCardBtn = document.getElementById('generateCardBtn');
  const generateQrBtn = document.getElementById('generateQrBtn');
  const downloadQrBtn = document.getElementById('downloadQrBtn');
  const printBtn = document.getElementById('printBtn');
  const clearBtn = document.getElementById('clearBtn');

  const nameFront = document.getElementById('nameFront');
  const roleFront = document.getElementById('roleFront');
  const nameBack = document.getElementById('nameBack');
  const roleBack = document.getElementById('roleBack');

  const logoFrontBox = document.getElementById('logoFrontBox');
  const logoBackBox = document.getElementById('logoBackBox');
  const bottomBarFront = document.getElementById('bottomBarFront');
  const bottomBarBack = document.getElementById('bottomBarBack');

  const cardQr = document.getElementById('cardQr');
  const printEnlarged = document.getElementById('printEnlarged');
  const standaloneQr = document.getElementById('standaloneQr');
  const standaloneQrWrap = document.getElementById('standaloneQrWrap');

  const encodingStatus = document.getElementById('encodingStatus');

  const logoStatus = document.getElementById('logoStatus');
  const cardBack = document.querySelector('.card-back');
  const badgeHolders = [...document.querySelectorAll('.badge-holder')];
  const badgeCards = badgeHolders.map(holder => holder.closest('.cut-wrap'));
  let badgeAnimations = [];
  let view3d;
  const logoUrl = (()=>{try{return new URL('./logo.png', document.baseURI).href;}catch{return './logo.png';}})();
  const logoReady = Promise.all([logoFrontBox, logoBackBox].map(box => {
    const image = box.querySelector('img');
    return new Promise(resolve => {
      image.addEventListener('load', () => {
        image.hidden = false;
        resolve(true);
      }, { once: true });
      image.addEventListener('error', () => resolve(false), { once: true });
      image.src = logoUrl;
    });
  })).then(loaded => {
    if (!printBtn.disabled) syncPrintCopies();
    view3d?.sync();
    if (loaded.every(Boolean)) return;
    logoStatus.textContent = 'Umieść plik logo.png w tym samym folderze co strona ESSENTIALI.';
    logoStatus.hidden = false;
  });

  const cp1250 = {
    'Ą':0xA5, 'ą':0xB9,
    'Ć':0xC6, 'ć':0xE6,
    'Ę':0xCA, 'ę':0xEA,
    'Ł':0xA3, 'ł':0xB3,
    'Ń':0xD1, 'ń':0xF1,
    'Ó':0xD3, 'ó':0xF3,
    'Ś':0x8C, 'ś':0x9C,
    'Ź':0x8F, 'ź':0x9F,
    'Ż':0xAF, 'ż':0xBF
  };

  qrcode.stringToBytes = function(text){
    const bytes = [];
    for(const ch of text){
      if(Object.prototype.hasOwnProperty.call(cp1250,ch)){
        bytes.push(cp1250[ch]);
        continue;
      }
      const code = ch.codePointAt(0);
      bytes.push(code <= 0xFF ? code : 0x3F);
    }
    return bytes;
  };

  function getQrText(){
    const login = loginEl.value;
    const password = passwordEl.value;

    if(!login || !password){
      alert('Wpisz login i hasło/PIN.');
      return null;
    }

    const text=login + '\t' + password;
    if(findUnsupported(text).length){alert('Kod zawiera znaki nieobsługiwane w tym trybie.');return null;}
    return text;
  }

  function findUnsupported(text){
    const unsupported = [];
    for(const ch of text){
      const code = ch.codePointAt(0);
      if(!Object.prototype.hasOwnProperty.call(cp1250,ch) && code > 0xFF){
        unsupported.push(ch);
      }
    }
    return [...new Set(unsupported)];
  }

  function buildQr(text){
    const qr = qrcode(0,'M');
    qr.addData(text,'Byte');
    qr.make();
    return qr;
  }

  function drawQR(canvas, qr, size, quietZone = 4){
    const ctx = canvas.getContext('2d');
    const count = qr.getModuleCount();

    canvas.width = size;
    canvas.height = size;

    const cell = size / (count + quietZone * 2);

    ctx.clearRect(0,0,size,size);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0,0,size,size);

    ctx.fillStyle = '#000000';

    for(let row=0; row<count; row++){
      for(let col=0; col<count; col++){
        if(qr.isDark(row,col)){
          const x = Math.round((col + quietZone) * cell);
          const y = Math.round((row + quietZone) * cell);
          const w = Math.ceil(cell);
          const h = Math.ceil(cell);
          ctx.fillRect(x,y,w,h);
        }
      }
    }
  }

  function updateQrStatus(text){
    const unsupported = findUnsupported(text);

    if(unsupported.length){
      encodingStatus.className = 'status warning';
      encodingStatus.textContent =
        'Uwaga: nieobsługiwane znaki: ' + unsupported.join(' ') +
        '. Zostały zastąpione znakiem ?.';
    }else{
      encodingStatus.className = 'status ok';
      encodingStatus.textContent =
        'Kod QR gotowy do odczytu w skonfigurowanym trybie klawiaturowym.';
    }
  }

  function generateStandaloneQr(){
    const text = getQrText();
    if(text === null) return;

    try {
      drawQR(standaloneQr, buildQr(text), 520, 4);
    } catch (error) {
      alert('Nie można wygenerować QR. Skróć dane.');
      return;
    }

    standaloneQrWrap.style.display = 'flex';
    downloadQrBtn.disabled = false;
    updateQrStatus(text);
  }

  function downloadStandaloneQr(){
    if(downloadQrBtn.disabled) return;

    const a = document.createElement('a');
    const safeLogin = 'Martes';

    a.href = standaloneQr.toDataURL('image/png');
    a.download = safeLogin + '_TAB_QR.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function applyFooterColor(){
    const color = footerColorEl.value === 'red' ? '#d91f26' : '#2e2e2e';
    bottomBarFront.style.background = color;
    bottomBarBack.style.background = color;
    for (const bar of printEnlarged.querySelectorAll('.bottom-bar')) {
      bar.style.background = color;
    }
    view3d?.sync();
  }

  function stopBadgeAnimations() {
    badgeAnimations.forEach(animation => animation.cancel());
    badgeAnimations = [];
  }

  function showBadgePreview() {
    const first = (view3d?.stage ?? badgeHolders[0]).getBoundingClientRect();
    const frameTop = window.frameElement?.getBoundingClientRect().top ?? 0;
    if (frameTop + first.top >= parent.innerHeight - 80 || frameTop + first.bottom <= 80) {
      document.querySelector('.previewArea').scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }

  async function generateCard() {
    const fullName = fullNameEl.value.trim();
    const position = positionEl.value.trim();
    if (!fullName || !position) {
      alert('Wpisz imię oraz stanowisko.');
      return;
    }

    const text = getQrText();
    if (text === null) return;

    let qr;
    try {
      qr = buildQr(text);
    } catch (error) {
      alert('Nie można wygenerować QR. Skróć dane.');
      return;
    }

    stopBadgeAnimations();
    view3d?.cancelEntry();
    printBtn.disabled = true;
    for (const card of badgeCards) {
      card.classList.remove('is-entering');
      card.classList.add('is-present');
    }
    showBadgePreview();

    const phaseDuration = 500;
    const raised = view3d?.raised ?? { transform: 'translateY(-360px) rotate(-8deg)', opacity: 0 };
    const resting = { transform: 'translateY(0) rotate(0)', opacity: 1 };
    const targets = view3d ? [view3d.layer] : badgeHolders;
    const lift = targets.map(holder => holder.animate([resting, raised], {
      duration: phaseDuration, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards',
    }));
    badgeAnimations = lift;
    try {
      await Promise.all(lift.map(animation => animation.finished));
    } catch {
      return; // Editing, clearing, or generating again superseded this transition.
    }
    if (badgeAnimations !== lift) return;

    drawQR(cardQr, qr, 200, 4);
    nameFront.textContent = nameBack.textContent = fullName.toUpperCase();
    roleFront.textContent = roleBack.textContent = position.toUpperCase();
    cardBack.classList.add('qr-ready');
    applyFooterColor();
    syncPrintCopies();
    updateQrStatus(text);
    printBtn.disabled = false;

    const fall = targets.map(holder => holder.animate([
      raised,
      { transform: 'translateY(13px) rotate(4deg)', opacity: 1, offset: .62 },
      { transform: 'translateY(-4px) rotate(-2deg)', opacity: 1, offset: .82 },
      resting,
    ], {
      duration: phaseDuration,
      delay: phaseDuration,
      easing: 'cubic-bezier(.2,.8,.2,1)',
      fill: 'both',
    }));
    lift.forEach(animation => animation.cancel());
    badgeAnimations = fall;
    try {
      await Promise.all(fall.map(animation => animation.finished));
    } catch {
      return;
    }
    if (badgeAnimations === fall) stopBadgeAnimations();
  }

  function clearCanvas(canvas){
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0,0,canvas.width,canvas.height);
  }

  function clearAll(){
    loginEl.value = '';
    passwordEl.value = '';
    fullNameEl.value = '';
    positionEl.value = '';

    footerColorEl.value = 'dark';



    nameFront.textContent = 'IMIĘ';
    roleFront.textContent = 'STANOWISKO';
    nameBack.textContent = 'IMIĘ';
    roleBack.textContent = 'STANOWISKO';

    applyFooterColor();

    invalidateCard();
    invalidateStandaloneQr();

    encodingStatus.className = 'status ok';
    encodingStatus.textContent = 'Tryb QR dla Datalogic QD2430. Czytnik musi być skonfigurowany jako klawiatura z obsługą TAB.';


    loginEl.focus();
  }

  generateCardBtn.addEventListener('click',generateCard);
  generateQrBtn.addEventListener('click',generateStandaloneQr);
  downloadQrBtn.addEventListener('click',downloadStandaloneQr);
  printBtn.addEventListener('click', printCard);
  clearBtn.addEventListener('click',clearAll);

  function invalidateCard() {
    stopBadgeAnimations();
    printBtn.disabled = true;
    cardBack.classList.remove('qr-ready');
    clearCanvas(cardQr);
    printEnlarged.replaceChildren();
    view3d?.sync();
  }

  function invalidateStandaloneQr() {
    downloadQrBtn.disabled = true;
    standaloneQrWrap.style.display = 'none';
    clearCanvas(standaloneQr);
  }

  function syncPrintCopies() {
    const copies = badgeHolders.map(holder => {
      const card = holder.querySelector('.id-card').cloneNode(true);
      card.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
      const canvas = card.querySelector('canvas');
      if (canvas) canvas.getContext('2d').drawImage(cardQr, 0, 0);
      return card;
    });
    printEnlarged.replaceChildren(...copies);
  }

  let printPending = false;
  async function printCard() {
    if (printBtn.disabled || printPending) return;
    printPending = true;
    try {
      await logoReady;
      if (!printBtn.disabled) window.print();
    } finally {
      printPending = false;
    }
  }

  for (const field of [loginEl, passwordEl, fullNameEl, positionEl]) {
    field.addEventListener('input', invalidateCard);
  }
  for (const field of [loginEl, passwordEl]) {
    field.addEventListener('input', invalidateStandaloneQr);
  }
  footerColorEl.addEventListener('change',applyFooterColor);

  [loginEl,passwordEl,fullNameEl,positionEl].forEach(el=>{
    el.addEventListener('keydown',e=>{
      if(e.key === 'Enter'){
        e.preventDefault();
        generateCard();
      }
    });
  });

  applyFooterColor();
  view3d = mountBadge3d(() => {
    const image = logoFrontBox.querySelector('img');
    return {
      name: nameFront.textContent,
      role: roleFront.textContent,
      footer: bottomBarFront.style.background,
      qr: cardBack.classList.contains('qr-ready') ? cardQr : null,
      logoUrl: image.complete && image.naturalWidth ? image.src : '',
    };
  });
  window.addEventListener('badge-3d-fallback', () => { view3d = null; });
