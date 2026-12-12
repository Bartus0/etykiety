
(()=>{
 let lastHeight=0;function sendHeight(){const h=Math.ceil(document.body.getBoundingClientRect().height)+8;if(h!==lastHeight){lastHeight=h;parent.postMessage({type:'essentiali-generator-height',height:h},'*');}}
 new ResizeObserver(sendHeight).observe(document.body);window.addEventListener('load',sendHeight);
 window.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='p'){event.preventDefault();printActiveTab();}});
})();
