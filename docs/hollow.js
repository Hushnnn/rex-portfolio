(() => {
  // Replace the empty string with the public Bilibili URL after upload.
  const bilibili = '';
  const slot = document.querySelector('[data-bili]');
  if (slot && bilibili) {
    const link = document.createElement('a');
    link.href = bilibili;
    link.className = slot.className;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = '在 B 站观看完整视频';
    slot.replaceWith(link);
  }

  function switcher(parent, render) {
    if (!parent) return;
    const controls = Array.from(parent.querySelectorAll('button'));
    controls.forEach((control, index) => control.addEventListener('click', () => {
      if (control.getAttribute('aria-pressed') === 'true') return;
      controls.forEach(btn => btn.setAttribute('aria-pressed', String(btn === control)));
      render(control, index);
    }));
    parent.hidden = false;
  }

  const shots = Array.from(document.querySelectorAll('.stills img'));
  switcher(document.querySelector('.scene-strip'), (control, index) => {
    shots.forEach((img, i) => img.classList.toggle('on', index === i));
    document.querySelector('.scene-strip span').textContent = control.getAttribute('aria-label');
  });
  const views = Array.from(document.querySelectorAll('.maps figure'));
  const maps = document.querySelector('.map-picker');
  if (maps) {
    const show = (_, index) => views.forEach((view, i) => view.hidden = i !== index);
    show(null, 0);
    switcher(maps, show);
  }
  const video = document.getElementById('reel');
  if (!video) return;
  const start = document.querySelector('.start-film');
  const fallback = document.querySelector('.fallback');
  const notes = Array.from(document.querySelectorAll('.chapter-note'));
  const chapters = Array.from(document.querySelectorAll('[data-clip]'));
  let current = 0;
  const play = () => {
    start.hidden = true;
    video.play().catch(err => {
      if (err.name !== 'AbortError' && !video.error) start.hidden = false;
    });
  };
  function mark() {
    const moments = Array.from(notes[current].querySelectorAll('[data-at]'));
    const active = moments.filter(btn => +btn.dataset.at <= video.currentTime).pop();
    moments.forEach(btn => {
      if (btn === active) btn.setAttribute('aria-current','time');
      else btn.removeAttribute('aria-current');
    });
  }
  function select(index, autoplay) {
    const control = chapters[index];
    if (current !== index) {
      ++seekId;
      cleanUp();
      current = index;
      video.pause();
      video.poster = control.dataset.poster || 'hollow-' + control.dataset.clip + '.webp';
      video.src = control.dataset.src || 'hollow-' + control.dataset.clip + '.mp4?v=13';
      video.setAttribute('aria-label',(video.dataset.project || '沉光谷地') + ' · ' + control.querySelector('span').textContent);
      fallback.href = video.src;
      fallback.hidden = true;
      start.hidden = false;
      video.load();
      notes.forEach((el, i) => {
        el.hidden = i !== index;
        if (el.hidden) el.querySelector('[aria-current]')?.removeAttribute('aria-current');
      });
      chapters.forEach((el, i) => el.setAttribute('aria-pressed', String(i === index)));
      document.querySelector('.film-kind span').textContent = String(index+1).padStart(2,'0') + ' / ' + String(chapters.length).padStart(2,'0');
      mark();
    }
    if (autoplay) play();
  }
  // Some static hosts have no byte-range support. Cache only the selected
  // short clip in that case, so chapter markers can still seek accurately.
  let temporaryURL = '';
  let seekId = 0;
  const cleanUp = () => {
    if (temporaryURL) URL.revokeObjectURL(temporaryURL);
    temporaryURL = '';
  };
  async function jump(seconds) {
    const index = current;
    const request = ++seekId;
    if (seconds > 0 && !temporaryURL && video.readyState >= 1 &&
        (!video.seekable.length || video.seekable.end(video.seekable.length - 1) < seconds)) {
      const file = fallback.href;
      try {
        const response = await fetch(file);
        if (!response.ok) throw new Error('Video unavailable');
        const clip = await response.blob();
        if (request !== seekId || index !== current) return;
        cleanUp();
        temporaryURL = URL.createObjectURL(clip);
        video.src = temporaryURL;
      } catch {
        if (request !== seekId || index !== current) return;
      }
    }
    video.currentTime = seconds;
    play();
  }
  video.addEventListener('timeupdate', mark);
  video.addEventListener('play', () => start.hidden = true);
  video.addEventListener('ended', () => start.hidden = false);
  video.addEventListener('error', () => {
    start.hidden = true;
    fallback.hidden = false;
  });
  start.addEventListener('click', play);
  start.hidden = false;
  document.querySelector('.reel-picker').hidden = false;
  chapters.forEach((btn, i) => btn.addEventListener('click', () => select(i, true)));
  document.querySelectorAll('[data-at]').forEach(btn => btn.addEventListener('click', () => {
    jump(Number(btn.dataset.at));
  }));
  document.querySelectorAll('[data-watch]').forEach(link => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const index = chapters.findIndex(btn => btn.dataset.clip === link.dataset.watch);
    if (index < 0) return;
    event.preventDefault();
    if (index === current) video.currentTime = 0;
    select(index, true);
    document.querySelector('.cinema').scrollIntoView({block:'start', behavior:'instant'});
    video.focus({preventScroll:true});
  }));
  document.querySelectorAll('aside a').forEach(a => a.addEventListener('click', () => {
    if (a.hash !== '#play') video.pause();
  }));
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && !video.paused && !document.pictureInPictureElement && !document.fullscreenElement) video.pause();
    }).observe(video);
  }
  mark();
})();
