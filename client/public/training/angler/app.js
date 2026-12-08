const storageKey = 'angler-training-reviewed-v2';
const checkboxes = [...document.querySelectorAll('[data-complete]')];
let reviewed = [];
try { const saved = JSON.parse(localStorage.getItem(storageKey) || '[]'); if (Array.isArray(saved)) reviewed = saved; } catch {}
function refreshProgress() {
  const count = checkboxes.filter(input => input.checked).length;
  document.getElementById('progress-count').textContent = `${count} of 8`;
  document.getElementById('progress').value = count;
}
for (const input of checkboxes) {
  input.checked = reviewed.includes(input.dataset.complete);
  input.addEventListener('change', () => {
    try { localStorage.setItem(storageKey, JSON.stringify(checkboxes.filter(i => i.checked).map(i => i.dataset.complete))); } catch {}
    refreshProgress();
  });
}
refreshProgress();
document.getElementById('reset-progress').addEventListener('click', () => {
  checkboxes.forEach(input => input.checked = false);
  try { localStorage.removeItem(storageKey); } catch {}
  refreshProgress();
  toast('Your checklist has been reset.');
});
const guideUrl = new URL('./', location.href).href;
const message = `Hi Angler Team,\n\nHere is our PestFlow technician training guide:\n${guideUrl}\n\nAll eight videos are here, including chemical logging, mobile quickstart, routes, service reports, offline product sync, invoice drafts, the WDI office guide, and satellite quoting. Please start with chemical logging and keep the link handy. The invoice and WDI guides require office access.\n\nUse your actual application details, and let me know if you need help.\n\nThanks,\nKendra`;
document.getElementById('share-message').textContent = message;
document.getElementById('print-url').textContent = guideUrl;
let toastTimer;
function toast(text) {
  const el = document.getElementById('toast');
  el.textContent = text; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 3500);
}
async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}
document.querySelectorAll('[data-copy-link]').forEach(button => button.addEventListener('click', async () => {
  if (await copy(guideUrl)) toast('Guide link copied. Ready to share.');
  else { document.getElementById('message-fallback').open = true; document.getElementById('message-fallback').scrollIntoView({block:'center'}); toast('Copy the link from the message below.'); }
}));
document.getElementById('copy-message').addEventListener('click', async () => {
  if (await copy(message)) toast('Team message copied. Ready for Kendra to send.');
  else { document.getElementById('message-fallback').open = true; toast('Select and copy the ready-to-send message below.'); }
});
document.getElementById('print-guide').addEventListener('click', () => window.print());
const videos = [...document.querySelectorAll('video')];
videos.forEach(video => video.addEventListener('play', () => videos.forEach(other => { if (other !== video) other.pause(); })));
const navLinks = [...document.querySelectorAll('.nav-link')];
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) navLinks.forEach(a => {
      const active = a.hash === '#' + entry.target.id;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current');
    }); });
  }, {rootMargin:'-150px 0px -50% 0px',threshold:0});
  document.querySelectorAll('[data-lesson]').forEach(lesson => observer.observe(lesson));
}
