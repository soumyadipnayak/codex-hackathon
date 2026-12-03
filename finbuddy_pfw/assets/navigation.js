const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.getElementById('site-nav');
const mobileLayout = window.matchMedia('(max-width: 42rem)');

function setMenuOpen(open) {
  menuToggle.setAttribute('aria-expanded', String(mobileLayout.matches && open));
  siteNav.hidden = mobileLayout.matches && !open;
}

function syncLayout() {
  menuToggle.hidden = !mobileLayout.matches;
  setMenuOpen(false);
}

menuToggle.addEventListener('click', () => {
  setMenuOpen(menuToggle.getAttribute('aria-expanded') === 'false');
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
    setMenuOpen(false);
    menuToggle.focus();
  }
});

mobileLayout.addEventListener('change', syncLayout);
syncLayout();
