/* The iTunes window's display: shows the newest film, or the one you point at (mouse or Tab key). */
(() => {
  const lcd = document.querySelector('.w-lcd'), films = [...document.querySelectorAll('.w-tunes .film')];
  if (!lcd || !films.length) return;
  const [name, stars] = lcd.children;
  const show = f => { name.textContent = f.title; stars.textContent = f.querySelector('.film-stars').textContent; };
  films.forEach(f => {
    f.addEventListener('pointerenter', () => show(f));
    f.addEventListener('focus', () => show(f));
  });
  show(films[0]);
})();
