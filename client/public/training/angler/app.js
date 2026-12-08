const lessons = [
  {
    id: 'chemical', title: 'Chemical logging', category: 'Field guide', duration: '1:57',
    file: 'assets/chemical-logging.mp4', poster: 'assets/chemical-poster.jpg',
    description: 'Record the product, amount, and treatment details for the visit.',
    steps: [
      'Open the correct visit, confirm the customer and address, then choose Products.',
      'Select the product and enter the actual amount and unit, including interior and exterior amounts where applicable.',
      'Add target pests, treatment areas, application method, and actual mixing details for mixed products.',
      'Tap Save product to job, then review the saved entry. Use Edit to correct it.'
    ],
    note: 'The quantities are training examples. Record what you actually applied and follow the product label.'
  },
  {
    id: 'quickstart', title: 'Mobile quickstart', category: 'Field guide', duration: '0:30', portrait: true,
    file: 'assets/quickstart.mp4', poster: 'assets/quickstart-poster.jpg',
    description: 'Get signed in and find the work assigned to you.',
    steps: [
      'Sign in with the Angler access details Kendra provided.',
      'If your account shows a technician selector, choose your own name.',
      'Open Home and find your assigned visits. Confirm the correct day and customer before starting work.'
    ],
    note: 'The demonstration uses a sample workspace. Follow the sign-in options available in your Angler account.'
  },
  {
    id: 'report', title: 'Complete a service report', category: 'Field guide', duration: '0:37', portrait: true,
    file: 'assets/service-report.mp4', poster: 'assets/report-poster.jpg',
    description: 'Review the work recorded on the visit and save a clear service report.',
    steps: [
      'Review the saved visit time and product entries.',
      'Complete the required report fields with the actual service details.',
      'Save the report, then reopen it to check your entries.',
      'Review the PDF when available. Ask Kendra if a report needs a correction.'
    ],
    note: 'Sample training records are shown. Your Angler account may have different required fields.'
  },
  {
    id: 'sync', title: 'Product edits & sync', category: 'Field guide', duration: '0:35', portrait: true,
    file: 'assets/product-sync.mp4', poster: 'assets/sync-poster.jpg',
    description: 'Reconnect and confirm that a product edit has saved to the visit.',
    steps: [
      'Open the visit while connected and prepare it for offline use where available.',
      'The demonstration edits an existing product entry on a downloaded visit while disconnected.',
      'Reconnect, allow the app to sync, then reopen the visit.',
      'Confirm that the saved amount and unit match the work performed.'
    ],
    note: 'Stay online for completion notes. This demonstration covers product edits; product sync does not confirm that every other part of a visit has saved.'
  },
  {
    id: 'invoice', title: 'Create an invoice', category: 'Office access', duration: '0:36', portrait: true,
    file: 'assets/invoice.mp4', poster: 'assets/invoice-poster.jpg',
    description: 'Choose a customer, add a line item, and save an invoice draft.',
    steps: [
      'Use an account with invoice permissions. Ask Kendra if you do not have billing access.',
      'Choose the correct customer and add the line item.',
      'Review the rate, quantity, and total, then save the draft.'
    ],
    note: 'Office access is required. The video saves a training draft; saving a draft does not send an invoice or collect a payment. Use Angler’s approved prices.'
  },
  {
    id: 'wdi', title: 'WDI office guide', category: 'Office access', duration: '0:40', portrait: true,
    file: 'assets/wdi.mp4', poster: 'assets/wdi-poster.jpg',
    description: 'Create, save, and reopen a sample WDI draft.',
    steps: [
      'Open the WDI workflow using office access.',
      'Create the draft with the correct customer and property details.',
      'Save, reopen, and review the draft before any final issue.'
    ],
    note: 'Office access is required. The video shows a sample draft. Follow the forms, requirements, and permissions Kendra provides for Angler.'
  },
  {
    id: 'satellite', title: 'Satellite quoting', category: 'Reference guide', duration: '2:09',
    youtube: 'https://www.youtube-nocookie.com/embed/53AekEDq4Zs',
    link: 'https://www.youtube.com/watch?v=53AekEDq4Zs',
    description: 'Use the map to measure a property and prepare a quote.',
    steps: [
      'Watch the iPhone satellite-quoting demonstration.',
      'Use the measurement and quoting options available in your Angler account.',
      'Review the property and use Angler’s approved services and prices before sharing a quote.'
    ],
    note: 'This reference video uses a demonstration workspace. The service options and prices shown are examples.'
  }
];

const storageKey = 'angler-training-reviewed-v2';
const validIds = new Set(lessons.map(lesson => lesson.id));
let reviewed = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(saved)) reviewed = new Set(saved.filter(id => validIds.has(id)));
} catch {}
const video = document.getElementById('lesson-video');
const embed = document.getElementById('lesson-embed');
const list = document.getElementById('lesson-list');
const reviewButton = document.getElementById('review-button');
const nextButton = document.getElementById('next-lesson');
const lessonButtons = new Map();
const mobileSelect = document.getElementById('mobile-lesson-select');
let selectedLesson;

for (const lesson of lessons) {
  const option = document.createElement('option');
  option.value = lesson.id;
  option.textContent = `${lesson.title} · ${lesson.duration}${lesson.category === 'Office access' ? ' · Office' : ''}`;
  mobileSelect.append(option);
  const button = document.createElement('button');
  button.className = 'lesson-item';
  button.type = 'button';
  button.dataset.lesson = lesson.id;
  button.setAttribute('aria-label', `${lesson.title}, ${lesson.duration}, ${lesson.category}`);
  if (lesson.poster) {
    const image = document.createElement('img');
    image.src = lesson.poster;
    image.alt = '';
    image.className = 'lesson-thumb';
    image.width = 62;
    image.height = 47;
    button.append(image);
  } else {
    const thumbnail = document.createElement('span');
    thumbnail.className = 'lesson-thumb reference-thumb';
    thumbnail.textContent = '▶';
    thumbnail.setAttribute('aria-hidden', 'true');
    button.append(thumbnail);
  }
  const copy = document.createElement('span');
  copy.className = 'item-copy';
  const title = document.createElement('span');
  title.className = 'item-title';
  title.textContent = lesson.title;
  const meta = document.createElement('span');
  meta.className = 'item-meta';
  meta.textContent = `${lesson.duration} · ${lesson.category}`;
  copy.append(title, meta);
  const state = document.createElement('span');
  state.className = 'item-state';
  state.setAttribute('aria-hidden', 'true');
  button.append(copy, state);
  button.addEventListener('click', () => selectLesson(lesson.id, true));
  list.append(button);
  lessonButtons.set(lesson.id, button);
}

function refreshProgress() {
  document.getElementById('progress-count').textContent = `${reviewed.size} of ${lessons.length} reviewed`;
  const progress = document.getElementById('progress');
  progress.max = lessons.length;
  progress.value = reviewed.size;
  for (const lesson of lessons) {
    const button = lessonButtons.get(lesson.id);
    const active = lesson.id === selectedLesson?.id;
    button.setAttribute('aria-current', active ? 'true' : 'false');
    button.querySelector('.item-state').textContent = reviewed.has(lesson.id) ? '✓' : active ? '▶' : '';
    button.setAttribute('aria-label', `${lesson.title}, ${lesson.duration}, ${lesson.category}${reviewed.has(lesson.id) ? ', reviewed' : ''}`);
  }
  if (selectedLesson) {
    const done = reviewed.has(selectedLesson.id);
    reviewButton.setAttribute('aria-pressed', String(done));
    document.getElementById('review-label').textContent = done ? 'Reviewed' : 'Mark as reviewed';
  }
}

function selectLesson(id, scrollToPlayer = false) {
  const lesson = lessons.find(item => item.id === id) || lessons[0];
  const index = lessons.indexOf(lesson);
  selectedLesson = lesson;
  mobileSelect.value = lesson.id;
  video.pause();
  if (lesson.youtube) {
    video.hidden = true;
    video.removeAttribute('src');
    video.load();
    embed.hidden = false;
    if (embed.getAttribute('src') !== lesson.youtube) embed.src = lesson.youtube;
  } else {
    embed.hidden = true;
    embed.removeAttribute('src');
    video.hidden = false;
    video.poster = lesson.poster;
    video.setAttribute('aria-label', `${lesson.title} video`);
    if (video.getAttribute('src') !== lesson.file) {
      video.src = lesson.file;
      video.load();
    }
  }
  document.getElementById('media-frame').classList.toggle('is-portrait', Boolean(lesson.portrait));
  document.getElementById('lesson-title').textContent = lesson.title;
  document.getElementById('lesson-category').textContent = lesson.category;
  document.getElementById('lesson-position').textContent = `Lesson ${index + 1} of ${lessons.length}`;
  document.getElementById('lesson-description').textContent = lesson.description;
  document.getElementById('lesson-duration').textContent = lesson.duration;
  document.getElementById('lesson-note').textContent = lesson.note;
  const steps = document.getElementById('lesson-steps');
  steps.replaceChildren(...lesson.steps.map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  const download = document.getElementById('video-download');
  download.href = lesson.file || lesson.link;
  download.textContent = lesson.file ? 'Download video' : 'Watch on YouTube';
  if (lesson.file) {
    download.setAttribute('download', `Angler-${lesson.id}.mp4`);
    download.removeAttribute('target');
    download.removeAttribute('rel');
  } else {
    download.removeAttribute('download');
    download.target = '_blank';
    download.rel = 'noopener';
  }
  nextButton.disabled = index === lessons.length - 1;
  nextButton.textContent = nextButton.disabled ? 'Last lesson' : 'Next lesson';
  document.title = `${lesson.title} · Angler Training`;
  refreshProgress();
  history.replaceState(null, '', `#${lesson.id}`);
  if (scrollToPlayer) {
    document.getElementById('lesson-title').focus({preventScroll: true});
    document.querySelector('.watch-panel').scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'});
  }
}

mobileSelect.addEventListener('change', event => selectLesson(event.target.value, true));
reviewButton.addEventListener('click', () => {
  const id = selectedLesson.id;
  if (reviewed.has(id)) reviewed.delete(id); else reviewed.add(id);
  try { localStorage.setItem(storageKey, JSON.stringify([...reviewed])); } catch {}
  refreshProgress();
});
nextButton.addEventListener('click', () => {
  const next = lessons[lessons.indexOf(selectedLesson) + 1];
  if (next) selectLesson(next.id, true);
});
document.getElementById('reset-progress').addEventListener('click', () => {
  reviewed.clear();
  try { localStorage.removeItem(storageKey); } catch {}
  refreshProgress();
  toast('Your review progress has been reset.');
});

const guideUrl = new URL('./', location.href).href;
const message = `Hi Angler Team,\n\nHere is our PestFlow training guide:\n${guideUrl}\n\nPlease start with chemical logging, then use the lesson list for quickstart, service reports, product sync, invoice drafts, the WDI office guide, and satellite quoting. The invoice and WDI guides require office access.\n\nKeep the link handy for your visits and let me know if you need help.\n\nThanks,\nKendra`;
document.getElementById('share-message').textContent = message;
document.getElementById('print-url').textContent = guideUrl;
let toastTimer;
function toast(text) {
  const target = document.getElementById('toast');
  target.textContent = text;
  target.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => target.classList.remove('visible'), 3500);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
function showShareFallback() {
  const fallback = document.getElementById('share-fallback');
  fallback.open = true;
  fallback.scrollIntoView({block: 'center'});
  toast('Select and copy the message below.');
}
document.querySelectorAll('[data-copy-link]').forEach(button => button.addEventListener('click', async () => {
  if (await copy(guideUrl)) toast('Guide link copied.'); else showShareFallback();
}));
document.getElementById('copy-message').addEventListener('click', async () => {
  if (await copy(message)) toast('Team message copied. Ready for Kendra to send.'); else showShareFallback();
});
document.getElementById('print-guide').addEventListener('click', () => window.print());
window.addEventListener('hashchange', () => {
  const id = location.hash.slice(1);
  if (validIds.has(id) && id !== selectedLesson?.id) selectLesson(id);
});
selectLesson(location.hash.slice(1));
