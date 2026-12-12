const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const switches = $('.switcher');

if (switches) {
  const buttons = $$('button', switches);
  const images = $$('.exhibits img');
  const link = $('.scene-link');
  buttons.forEach((button, index) => {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      buttons.forEach((item, i) => {
        item.setAttribute('aria-pressed', String(i === index));
        images[i].classList.toggle('selected', i === index);
      });
      $('strong', link).textContent = button.getAttribute('aria-label');
      $('span', link).textContent = button.dataset.caption;
      link.href = button.dataset.work + '.html';
    });
  });
  switches.hidden = false;
}

const nav = $('.nav');
const home = document.body.classList.contains('portfolio-home');
const links = $$(home ? '.nav nav a[href^="#"]' : 'aside a[href^="#"]');
const chapters = links.map(a => document.getElementById(a.hash.slice(1)));
const reading = document.createElement('div');
if (!home) {
  reading.className = 'reading';
  reading.setAttribute('aria-hidden', 'true');
  nav.append(reading);
  $('.nav nav a').setAttribute('aria-current','page');
}
let pending = false;
let active = -1;
function updateReading() {
  pending = false;
  const distance = document.documentElement.scrollHeight - innerHeight;
  const position = distance > 0 ? Math.max(0, Math.min(1, scrollY / distance)) : 0;
  if (!home) reading.style.transform = 'scaleX(' + position + ')';
  const marker = nav.offsetHeight + 72;
  let current = -1;
  chapters.forEach((section, i) => {
    if (section && section.getBoundingClientRect().top <= marker) current = i;
  });
  if (home && innerWidth > 800 && current === 2 && location.hash !== '#experience') current = 1;
  if (position >= .999 && chapters.length) current = chapters.length - 1;
  if (current === active) return;
  active = current;
  links.forEach((link, i) => {
    link.classList.toggle('active', i === current);
    if (i === current) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  });
}
function scheduleReading() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(updateReading);
}
['resize','scroll','pageshow','hashchange','load'].forEach(name =>
  addEventListener(name, scheduleReading, {passive:true})
);
if ('ResizeObserver' in window) new ResizeObserver(scheduleReading).observe(document.body);
updateReading();

// Leave all content visible when scripts or animations are unavailable.
if ('IntersectionObserver' in window && !reduced.matches) {
  const appear = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      appear.unobserve(entry.target);
      entry.target.classList.add('arrive');
    }
  }, {rootMargin:'0px 0px 45px 0px'});
  $$('.work-card,.about-heading,.experience,.focus-game,main figure,.research-page article').forEach(el => {
    if (el.getBoundingClientRect().top >= innerHeight) appear.observe(el);
  });
}

const box = $('#lightbox');
let previousFocus;
$$('[data-image]').forEach(button => button.addEventListener('click', () => {
  previousFocus = button;
  const image = $('#largeImage');
  image.src = button.dataset.image;
  image.alt = button.dataset.caption;
  $('#imageCaption').textContent = button.dataset.caption;
  $('#originalImage').href = image.src;
  box.showModal();
  $('.lightbox-scroll').scrollTop = 0;
  document.body.style.overflow = 'hidden';
}));
$('#closeImage').addEventListener('click', () => box.close());
box.addEventListener('click', event => {
  if (event.target === box) box.close();
});
box.addEventListener('close', () => {
  document.body.style.overflow = '';
  previousFocus?.focus({preventScroll:true});
});

let toastTimer;
$('.copy-email')?.addEventListener('click', async () => {
  const toast = $('#toast');
  const email = $('.email').textContent.trim();
  clearTimeout(toastTimer);
  try {
    await navigator.clipboard.writeText(email);
    toast.textContent = '已复制邮箱 ' + email;
  } catch {
    toast.textContent = '请选中邮箱地址复制';
  }
  toast.classList.add('visible');
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2800);
});
