
(()=>{
 const calc=document.getElementById('moduleCalculator'),gen=document.getElementById('moduleGenerator'),frame=document.getElementById('generatorFrame'),calcBtn=document.getElementById('moduleCalcBtn'),genBtn=document.getElementById('moduleGeneratorBtn');
 frame.srcdoc=LABELS_HTML;
 const id = document.getElementById('moduleId');
 const idBtn = document.getElementById('moduleIdBtn');
 const idFrame = document.getElementById('idFrame');
 const home = document.getElementById('moduleHome');
 const homeBtn = document.getElementById('moduleHomeBtn');
 const modules = [['start', home, homeBtn], ['calc', calc, calcBtn], ['generator', gen, genBtn], ['id', id, idBtn], ['manage', document.getElementById('moduleManage'), document.getElementById('moduleManageBtn')], ['files', document.getElementById('moduleFiles'), document.getElementById('moduleFilesBtn')]];
 let idReady = false;

 function enterId() {
   const release = document.getElementById('release510');
   if (release?.open) {
     const afterRelease = new MutationObserver(() => {
       if (release.open) return;
       afterRelease.disconnect();
       if (!id.hidden) enterId();
     });
     afterRelease.observe(release, { attributes: true, attributeFilter: ['open'] });
     return;
   }
   idFrame.contentWindow.postMessage({ type: 'essentiali-id-enter' }, '*');
 }

 function selectModule(name) {
   if (name==='manage' && !window.managementUnlocked()) { window.requestManagementPin(()=>selectModule('manage')); return; }
   if (name!=='manage' && !document.getElementById('moduleManage').hidden) window.lockManagement();
   if (!id.hidden && name === 'id') return;
   if (!id.hidden && idReady) {
     idFrame.contentWindow.postMessage({ type: 'essentiali-id-leave' }, '*');
   }

   for (const [key, panel, button] of modules) {
     const active = key === name;
     panel.hidden = !active;
     button.classList.toggle('active', active);
     button.setAttribute('aria-selected', String(active));
     button.tabIndex = active ? 0 : -1;
   }
   window.scrollTo({ top: 0, behavior: 'instant' });

   if (name === 'generator') {
     requestAnimationFrame(() => frame.contentWindow.dispatchEvent(new Event('resize')));
   }
   if (name === 'id') {
     if (!idFrame.hasAttribute('srcdoc')) {
       idFrame.srcdoc = IDENTIFIER_HTML;
     } else if (idReady) {
       enterId();
     }
   }
 }

 modules.forEach(([key, panel, button]) => button.addEventListener('click', () => selectModule(key)));
 document.querySelector('.module-tabs').addEventListener('keydown', event => {
   if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
   event.preventDefault();
   const current = modules.findIndex(([, , button]) => button === event.target);
   const offset = event.key === 'ArrowRight' ? 1 : -1;
   let next = (current + offset + modules.length) % modules.length;
   if (event.key === 'Home') next = 0;
   if (event.key === 'End') next = modules.length - 1;
   const [key, , button] = modules[next];
   selectModule(key);
   if (!document.getElementById('managementPinDialog').open) button.focus();
 });

 window.addEventListener('message', event => {
   if (event.source !== idFrame.contentWindow) return;
   if (event.data?.type === 'essentiali-id-ready') {
     idReady = true;
     if (!id.hidden) enterId();
   }
   const height = event.data?.height;
   if (event.data?.type === 'essentiali-id-height' && Number.isFinite(height) && height > 0) {
     idFrame.style.height = Math.ceil(height) + 'px';
   }
 });
 window.addEventListener('keydown', event => {
   if (id.hidden || !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'p') return;
   event.preventDefault();
   if (idReady) idFrame.contentWindow.postMessage({ type: 'essentiali-id-print' }, '*');
 });

 for (const button of home.querySelectorAll('[data-open-module]')) {
   button.addEventListener('click', () => {
     selectModule(button.dataset.openModule);
     modules.find(([key]) => key === button.dataset.openModule)[2].focus({ preventScroll: true });
   });
 }
 document.getElementById('homeImport').addEventListener('click', () => {
   selectModule('calc');
   showTab('calc');
   showStep(1, false);
   document.getElementById('file').click();
 });

 const mainUpt = document.getElementById('uptMain');
 const generalUpt = document.getElementById('uptGeneral');
 const sessionNote = document.getElementById('homeSessionNote');
 const homeResults = document.getElementById('homeResults');
 function updateHomeResult() {
   const mainValue = mainUpt.textContent.trim();
   const generalValue = generalUpt.textContent.trim();
   const available = calculationRequested && /^\d+(?:[,.]\d+)?$/.test(mainValue);
   homeResults.hidden = !available;
   document.getElementById('homeUptMain').textContent = available ? mainValue : '';
   document.getElementById('homeUptGeneral').textContent = available ? generalValue : '';
   sessionNote.textContent = available ? 'Wynik bieżącej sesji'
     : calculationRequested && mainValue === '…' ? 'Trwa analiza raportu…'
     : 'Wczytaj raport, aby obliczyć UPT.';
 }
 const resultObserver = new MutationObserver(updateHomeResult);
 resultObserver.observe(mainUpt, { childList: true, subtree: true, characterData: true });
 resultObserver.observe(generalUpt, { childList: true, subtree: true, characterData: true });
 resultObserver.observe(document.getElementById('tbl').tBodies[0], { childList: true });
 updateHomeResult();

 const startSections = {
   '#kalkulator-upt': 'calc',
   '#etykiety-i-promocje': 'generator',
   '#identyfikator-martes': 'id',
 };
 selectModule(startSections[location.hash] ?? 'start');
 window.addEventListener('message',event=>{if(event.source===frame.contentWindow&&event.data?.type==='essentiali-generator-height'&&Number.isFinite(event.data.height)&&event.data.height>0)frame.style.height=Math.ceil(event.data.height)+'px';});
 window.addEventListener('keydown',event=>{if(!gen.hidden&&(event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='p'){event.preventDefault();frame.contentWindow.printActiveTab();}});
})();