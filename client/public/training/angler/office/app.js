/* Angler office training: lesson selection, accessible playback, local review progress. */
(async () => {
  const response = await fetch('lessons.json?v=20261209-office1');
  if (!response.ok) throw new Error('Could not load the office lesson list.');
  const lessons = await response.json();
  const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const storageKey = 'angler-office-training-reviewed-v1';
  const $ = id => document.getElementById(id);
  let reviewed = new Set(), selected;
  try { const saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(saved)) reviewed = new Set(saved.filter(id => byId.has(id))); } catch {}
  const video = $('lesson-video'), track = $('lesson-captions'), frame = $('lesson-embed'), play = $('play-lesson');
  const buttons = new Map();
  for (const [index, lesson] of lessons.entries()) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'lesson-item'; button.dataset.lesson = lesson.id;
    const thumb = document.createElement(lesson.poster ? 'img' : 'span');
    thumb.className = 'lesson-thumb';
    if (lesson.poster) { thumb.src = lesson.poster; thumb.alt = ''; thumb.loading = 'lazy'; }
    else { thumb.classList.add('desk-thumb'); thumb.textContent = lesson.symbol; thumb.setAttribute('aria-hidden', 'true'); }
    const copy = document.createElement('span'); copy.className = 'item-copy';
    const title = document.createElement('span'); title.className = 'item-title'; title.textContent = lesson.title;
    const meta = document.createElement('span'); meta.className = 'item-meta'; meta.textContent = lesson.kind === 'guide' ? 'Desk guide' : lesson.category.startsWith('Property') ? 'Field companion · video' : 'Video guide';
    const state = document.createElement('span'); state.className = 'item-state'; state.setAttribute('aria-hidden', 'true');
    copy.append(title, meta); button.append(thumb, copy, state);
    button.addEventListener('click', () => select(lesson.id, true));
    $('lesson-list').append(button); buttons.set(lesson.id, button);
    const option = document.createElement('option'); option.value = lesson.id; option.textContent = `${index + 1}. ${lesson.title}${lesson.kind === 'guide' ? ' · Desk guide' : ''}`; $('mobile-lesson-select').append(option);
  }
  function progress() {
    $('progress-count').textContent = `${reviewed.size} of ${lessons.length} reviewed`;
    $('progress').max = lessons.length; $('progress').value = reviewed.size;
    for (const lesson of lessons) {
      const button = buttons.get(lesson.id), active = selected?.id === lesson.id;
      button.setAttribute('aria-current', String(active));
      button.setAttribute('aria-label', `${lesson.title}, ${lesson.kind === 'guide' ? 'desk guide' : 'video'}${reviewed.has(lesson.id) ? ', reviewed' : ''}`);
      button.querySelector('.item-state').textContent = reviewed.has(lesson.id) ? '✓' : active ? '▶' : '';
    }
    const done = reviewed.has(selected.id); $('review-button').setAttribute('aria-pressed', String(done)); $('review-label').textContent = done ? 'Reviewed' : 'Mark as reviewed';
  }
  function select(id, scroll = false) {
    const lesson = byId.get(id) || lessons[0], index = lessons.indexOf(lesson);
    video.pause(); const captionsOn = video.textTracks[0]?.mode === 'showing';
    frame.removeAttribute('src'); frame.hidden = true; video.hidden = true; play.hidden = true; $('guide-card').hidden = true; $('media-error').hidden = true;
    selected = lesson; $('media-frame').classList.toggle('is-portrait', Boolean(lesson.portrait)); $('media-frame').classList.toggle('is-guide', lesson.kind === 'guide');
    if (lesson.kind === 'video') {
      video.hidden = false; video.poster = lesson.poster; video.setAttribute('aria-label', `${lesson.title} video`);
      track.src = lesson.captions; video.src = lesson.file; video.load();
      if (captionsOn && video.textTracks[0]) video.textTracks[0].mode = 'showing';
      play.hidden = false; play.setAttribute('aria-label', `Play ${lesson.title} video`); $('play-label').textContent = 'Watch video';
    } else if (lesson.kind === 'embed') {
      frame.title = `${lesson.title} walkthrough`; frame.src = `https://www.youtube-nocookie.com/embed/${lesson.youtube}?rel=0`; frame.hidden = false;
    } else {
      $('guide-card').hidden = false; $('guide-heading').textContent = lesson.title; $('guide-summary').textContent = lesson.description; $('guide-card').querySelector('.guide-symbol').textContent = lesson.symbol;
    }
    for (const [id, text] of Object.entries({'lesson-title':lesson.title,'lesson-category':lesson.category,'lesson-position':`Lesson ${index + 1} of ${lessons.length}`,'lesson-description':lesson.description,'lesson-duration':lesson.duration,'lesson-note':lesson.note})) $(id).textContent = text;
    $('lesson-steps').replaceChildren(...lesson.steps.map(text => {const li = document.createElement('li'); li.textContent = text; return li;}));
    const download = $('video-download'); download.hidden = lesson.kind === 'guide';
    if (lesson.kind === 'video') { download.href = lesson.file; download.textContent = 'Download video'; download.setAttribute('download', `Angler-Office-${lesson.id}.mp4`); download.removeAttribute('target'); }
    else if (lesson.kind === 'embed') { download.href = `https://www.youtube.com/watch?v=${lesson.youtube}`; download.textContent = 'Watch on YouTube ↗'; download.removeAttribute('download'); download.target = '_blank'; download.rel = 'noopener'; }
    $('mobile-lesson-select').value = lesson.id; $('next-lesson').disabled = index === lessons.length - 1; $('next-lesson').textContent = index === lessons.length - 1 ? 'Last lesson' : 'Next lesson';
    document.title = `${lesson.title} · Office Manager Training`; history.replaceState(null, '', `#${lesson.id}`); progress();
    if (scroll) { $('lesson-title').focus({preventScroll:true}); document.querySelector('.watch-panel').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); }
  }
  play.addEventListener('click', () => video.play().catch(() => toast('Use the video controls to start playback.')));
  video.addEventListener('play', () => play.hidden = true);
  video.addEventListener('ended', () => { play.hidden = false; $('play-label').textContent = 'Watch again'; });
  video.addEventListener('error', () => { if (selected?.kind === 'video') { $('media-error').hidden = false; play.hidden = true; } });
  $('mobile-lesson-select').addEventListener('change', event => select(event.target.value, true));
  $('next-lesson').addEventListener('click', () => {const next = lessons[lessons.indexOf(selected) + 1]; if (next) select(next.id, true);});
  $('review-button').addEventListener('click', () => {if (reviewed.has(selected.id)) reviewed.delete(selected.id); else reviewed.add(selected.id); try { localStorage.setItem(storageKey, JSON.stringify([...reviewed])); } catch {} progress();});
  $('reset-progress').addEventListener('click', () => { reviewed.clear(); try {localStorage.removeItem(storageKey);} catch {} progress(); toast('Office review progress reset.'); });
  $('library-search').addEventListener('input', event => { const query = event.target.value.trim().toLowerCase(); let count = 0; for (const lesson of lessons) { const match = `${lesson.title} ${lesson.category} ${lesson.description} ${lesson.steps.join(' ')}`.toLowerCase().includes(query); buttons.get(lesson.id).hidden = !match; if (match) count++; } $('no-results').hidden = count !== 0; });
  const url = 'https://pestflow.org/training/angler/office/';
  const message = `Hi Angler team, here’s your PestFlow office manager training library: ${url}\n\nStart with calendar views and finding a customer, then use the guides for bulk moves, rescheduling, customer texts, routes, billing, and property measurement. Keep the link handy while you work, and ask Kendra if anything looks different.`;
  $('share-message').textContent = message; $('print-url').textContent = url;
  async function copy(text) {try {await navigator.clipboard.writeText(text); toast('Copied.');} catch { $('share-fallback').open = true; toast('Select and copy the message below.'); }}
  document.querySelectorAll('[data-copy-link]').forEach(button => button.addEventListener('click', () => copy(url)));
  $('copy-message').addEventListener('click', () => copy(message)); $('print-guide').addEventListener('click', () => window.print());
  $('guide-card').querySelector('a').addEventListener('click', event => {event.preventDefault(); $('lesson-steps').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});});
  let timer; function toast(text) {$('toast').textContent = text; $('toast').classList.add('visible'); clearTimeout(timer); timer = setTimeout(() => $('toast').classList.remove('visible'), 3000);}
  window.addEventListener('hashchange', () => {const id = location.hash.slice(1); if (byId.has(id) && id !== selected.id) select(id);});
  select(location.hash.slice(1));
})().catch(() => {const target = document.getElementById('media-error'); target.hidden = false; target.textContent = 'The lesson list could not load. Reload the page, or use Download video below.';});
