const lessons = [
  {
    "id": "chemical",
    "title": "Chemical logging",
    "category": "Field guide",
    "duration": "0:46",
    "portrait": true,
    "description": "Record or correct a product application in Angler’s visit screen.",
    "steps": [
      "Open the visit, confirm the customer and address, then choose Products.",
      "Choose a chemical for a new application, or use Edit on a saved entry.",
      "Record the areas treated, product amount before mixing, unit, preparation, method, and treatment location.",
      "Check the EPA number, target pest, target area, and application date. Save product to job and review the saved entry."
    ],
    "note": "Amounts are training examples. Record the work actually performed and follow the product label.",
    "file": "assets/chemical-logging-angler-20261208.mp4",
    "poster": "assets/chemical-logging-angler-20261208-poster.jpg",
    "captions": "assets/chemical-logging-angler-20261208.vtt"
  },
  {
    "id": "report",
    "title": "Complete a service report",
    "category": "Field guide",
    "duration": "0:51",
    "portrait": true,
    "description": "Finish the visit and review Angler’s service-report-only PDF.",
    "steps": [
      "Review the saved visit time and product applications.",
      "In Finish Job, review the checklist, notes, visit conditions, and payment choice. The demonstration uses Do not charge now.",
      "Complete the job, then open View → View Service Report Only PDF.",
      "Review the customer, address, technician, date, and application details. Use Email Service Report Only when ready to send."
    ],
    "note": "The report-only PDF has no invoice or payment request. Sending the report and sending an invoice are separate actions.",
    "file": "assets/service-report-angler-20261208.mp4",
    "poster": "assets/service-report-angler-20261208-poster.jpg",
    "captions": "assets/service-report-angler-20261208.vtt"
  },
  {
    "id": "sync",
    "title": "Product edits & sync",
    "category": "Field guide",
    "duration": "0:50",
    "portrait": true,
    "description": "Save a product correction offline, reconnect, and check the saved result.",
    "steps": [
      "Open the assigned visit while connected so its information is saved on the device.",
      "If service drops, edit the existing product entry and save. The example changes one gram to two grams.",
      "Reconnect, keep PestFlow open, then reopen the visit and verify the product and amount.",
      "If More shows Saved work needs review, open it and tap Try syncing now. Ask Kendra if a change stays pending."
    ],
    "note": "Keep the app installed. Do not sign out or clear its storage while work is pending. A saved product does not confirm that every other part of a visit has uploaded.",
    "file": "assets/product-sync-angler-20261208.mp4",
    "poster": "assets/product-sync-angler-20261208-poster.jpg",
    "captions": "assets/product-sync-angler-20261208.vtt"
  },
  {
    "id": "invoice",
    "title": "Create an invoice draft",
    "category": "Office access",
    "duration": "0:40",
    "portrait": true,
    "description": "Choose a customer, review the line item, and save without sending.",
    "steps": [
      "Use an account with invoice permissions. Ask Kendra if you need billing access.",
      "From Home, open Invoice and choose the customer. Check the address, dates, and One-time billing choice.",
      "Add the service description, price, and quantity. Review the subtotal, tax, and total.",
      "Select Angler’s configured payment provider, then Save Draft. Look for Draft saved to this customer."
    ],
    "note": "The recording uses an isolated training account with payment providers disconnected. Saving the draft does not send an invoice or collect payment. Use Angler’s approved prices.",
    "file": "assets/invoice-angler-20261208.mp4",
    "poster": "assets/invoice-angler-20261208-poster.jpg",
    "captions": "assets/invoice-angler-20261208.vtt"
  },
  {
    "id": "satellite",
    "title": "Measure a property",
    "category": "Field guide",
    "duration": "0:42",
    "portrait": true,
    "description": "Find the saved address, outline the building, and attach the estimate.",
    "steps": [
      "Open the visit and choose Measure Property. Confirm the saved address and the house shown.",
      "Pan and zoom, choose a category such as Building, then select Rectangle.",
      "Tap two opposite corners. Review the area and shape; use Undo to correct an outline.",
      "Tap Save Map Image / Attach to Job when ready. Verify measurements on site before relying on them."
    ],
    "note": "The house is a real public property in Tyler, Texas. Satellite measurements are estimates for planning and quoting.",
    "file": "assets/satellite-angler-20261208.mp4",
    "poster": "assets/satellite-angler-20261208-poster.jpg",
    "captions": "assets/satellite-angler-20261208.vtt"
  }
];

const storageKey = 'angler-training-reviewed-v3';
const validIds = new Set(lessons.map(lesson => lesson.id));
let reviewed = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(saved)) reviewed = new Set(saved.filter(id => validIds.has(id)));
} catch {}
const video = document.getElementById('lesson-video');
const captions = document.getElementById('lesson-captions');
const playButton = document.getElementById('play-lesson');
playButton.addEventListener('click', () => { video.play().catch(() => toast('Use the video controls to start playback.')); });
video.addEventListener('play', () => { playButton.hidden = true; });
video.addEventListener('ended', () => { playButton.hidden = false; document.getElementById('play-label').textContent = 'Watch again'; });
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
  playButton.hidden = false;
  playButton.setAttribute('aria-label', `Play ${lesson.title} video`);
  document.getElementById('play-label').textContent = 'Watch video';
  video.poster = lesson.poster;
  video.setAttribute('aria-label', `${lesson.title} video`);
  if (video.getAttribute('src') !== lesson.file || captions.getAttribute('src') !== lesson.captions) {
    captions.src = lesson.captions;
    video.src = lesson.file;
    video.load();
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
  download.href = lesson.file;
  download.textContent = 'Download video';
  download.setAttribute('download', `Angler-${lesson.id}.mp4`);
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
const message = `Hi Angler Team,\n\nHere is our PestFlow training guide:\n${guideUrl}\n\nPlease start with chemical logging, then use the lesson list for service reports, product sync, invoice drafts, and property measurement. The invoice guide requires office access.\n\nKeep the link handy for your visits and let me know if you need help.\n\nThanks,\nKendra`;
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
