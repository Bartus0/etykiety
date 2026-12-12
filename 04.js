
(() => {
  const cards = [...document.querySelectorAll('.cut-wrap')];

  function stopWatchingViewport() {
    parent.removeEventListener('scroll', playVisibleCards);
    parent.removeEventListener('resize', playVisibleCards);
  }

  function playVisibleCards() {
    const frame = window.frameElement?.getBoundingClientRect();
    if (frame && frame.width === 0) return;
    const frameTop = frame?.top ?? 0;
    if (view3d) {
      const bounds = view3d.stage.getBoundingClientRect();
      const visible = Math.min(bounds.bottom + frameTop, parent.innerHeight)
        - Math.max(bounds.top + frameTop, 0);
      if (bounds.height && visible >= bounds.height * .2) {
        view3d.playEntry();
        stopWatchingViewport();
      }
      return;
    }
    for (const card of cards) {
      if (card.matches('.is-entering, .is-present')) continue;
      const bounds = card.getBoundingClientRect();
      const visibleHeight = Math.min(bounds.bottom + frameTop, parent.innerHeight)
        - Math.max(bounds.top + frameTop, 0);
      if (bounds.height > 0 && visibleHeight >= bounds.height * .2) {
        card.classList.add('is-entering');
      }
    }
    if (cards.every(card => card.matches('.is-entering, .is-present'))) stopWatchingViewport();
  }

  function enter() {
    view3d?.start();
    if (badgeAnimations.length) return;
    view3d?.prepareEntry();
    cards.forEach(card => card.classList.remove('is-entering', 'is-present'));
    parent.addEventListener('scroll', playVisibleCards, { passive: true });
    parent.addEventListener('resize', playVisibleCards);
    playVisibleCards();
  }

  function reportHeight() {
    const height = Math.ceil(document.body.getBoundingClientRect().height);
    if (height > 0) parent.postMessage({ type: 'essentiali-id-height', height }, '*');
  }

  window.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'p') {
      event.preventDefault();
      printCard();
    }
  });

  window.addEventListener('badge-3d-fallback', enter);
  if (parent === window) {
    enter();
  } else {
    window.addEventListener('message', event => {
      if (event.source !== parent) return;
      if (event.data?.type === 'essentiali-id-enter') {
        enter();
        reportHeight();
      }
      if (event.data?.type === 'essentiali-id-leave') {
        view3d?.stop();
        stopWatchingViewport();
      }
      if (event.data?.type === 'essentiali-id-print') printCard();
    });
    new ResizeObserver(reportHeight).observe(document.body);
    parent.postMessage({ type: 'essentiali-id-ready' }, '*');
  }
})();
