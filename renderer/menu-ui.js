/* Visible in-window menu bar. Uses the same IPC actions as the native app menu. */
(function () {
  'use strict';

  const canvas = document.getElementById('game');
  const pauseButton = document.getElementById('pauseButton');
  const pauseIcon = document.getElementById('pauseIcon');
  const pauseLabel = document.getElementById('pauseLabel');
  const menus = Array.from(document.querySelectorAll('.menu'));
  const bridge = window.dkBridge || null;

  function closeMenus(except) {
    for (const menu of menus) {
      if (menu === except) continue;
      menu.classList.remove('open');
      const button = menu.querySelector('.menu-title');
      if (button) button.setAttribute('aria-expanded', 'false');
    }
  }

  for (const menu of menus) {
    const title = menu.querySelector('.menu-title');
    title.addEventListener('click', (event) => {
      event.stopPropagation();
      const willOpen = !menu.classList.contains('open');
      closeMenus(menu);
      menu.classList.toggle('open', willOpen);
      title.setAttribute('aria-expanded', String(willOpen));
    });
  }

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.menu')) closeMenus();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenus();
  });

  document.querySelectorAll('[data-action]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      const action = button.getAttribute('data-action');
      closeMenus();
      button.blur();
      if (bridge) bridge.send('game-action', action);
      canvas.focus({ preventScroll: true });
    });
  });

  if (bridge) {
    bridge.onPause((paused) => {
      pauseButton.classList.toggle('paused', !!paused);
      pauseIcon.textContent = paused ? '▶' : 'Ⅱ';
      pauseLabel.textContent = paused ? 'Resume' : 'Pause';
      pauseButton.setAttribute('aria-label', paused ? 'Resume game (Escape)' : 'Pause game (Escape)');
    });
  }
})();
