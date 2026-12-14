const form = document.querySelector('#setup-form');
const token = new URLSearchParams(location.hash.slice(1)).get('key') || '';
let submissionId = crypto.randomUUID();
if (!/^[A-Za-z0-9_-]{40,100}$/.test(token)) {
  document.querySelector('#link-error').hidden = false;
  form.hidden = true;
}
const entity = form.elements.entityType;
const noEin = form.elements.noEin;
function updateEin() {
  document.querySelector('#no-ein-label').hidden = entity.value !== 'sole_proprietor';
  if (entity.value !== 'sole_proprietor') noEin.checked = false;
  form.elements.ein.required = !noEin.checked;
  form.elements.ein.disabled = noEin.checked;
  if (noEin.checked) form.elements.ein.value = '';
}
entity.addEventListener('change', updateEin);
noEin.addEventListener('change', updateEin);
form.elements.state.addEventListener('input', (event) => { event.target.value = event.target.value.toUpperCase(); });
form.addEventListener('input', () => { for (const input of form.querySelectorAll('[aria-invalid]')) input.removeAttribute('aria-invalid'); });
function fileContent(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]);
    reader.onerror = () => reject(new Error('That file could not be read. Please choose it again.'));
    reader.readAsDataURL(file);
  });
}
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type=submit]');
  const error = document.querySelector('#form-error');
  error.hidden = true;
  const values = Object.fromEntries(new FormData(form).entries());
  values.messageTypes = new FormData(form).getAll('messageTypes');
  values.noEin = noEin.checked;
  values.authorized = form.elements.authorized.checked;
  values.ein = form.elements.ein.value.trim();
  delete values.evidence;
  button.disabled = true;
  button.textContent = 'Sending your details…';
  try {
    if (!values.messageTypes.length) throw new Error('Please select at least one type of customer text.');
    const files = [...form.elements.evidence.files];
    if (files.length > 2 || files.some((f) => f.size > 1024 * 1024 || !['image/png','image/jpeg','application/pdf'].includes(f.type))) throw new Error('Choose up to two PNG, JPG, or PDF files, no larger than 1 MB each.');
    if (!values.consentEvidenceUrl && !files.length) throw new Error('Please add a consent-page link or upload an example of the consent form or wording.');
    values.evidence = await Promise.all(files.map(async (file) => ({filename:file.name.replace(/[^a-zA-Z0-9._ -]/g, '_').replace(/^[^a-zA-Z0-9]+/, 'file-'),type:file.type,content:await fileContent(file)})));
    const response = await fetch('/api/permanent-phone/angler', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,submissionId,...values})});
    const result = await response.json();
    if (!response.ok || !result.received) {
      for (const name of result.fields || []) {
        const input = form.querySelector(`[name="${CSS.escape(name)}"]`);
        if (input) { input.setAttribute('aria-invalid','true'); if(input.closest('details'))input.closest('details').open=true; }
      }
      if (response.status === 409) submissionId = crypto.randomUUID();
      throw new Error(result.errors?.map((item) => item.message).join(' ') || result.message || 'Please try again.');
    }
    form.hidden = true;
    document.querySelector('#success').hidden = false;
    document.querySelector('#reference').textContent = `Reference: ${result.reference}`;
    document.querySelector('#success').scrollIntoView({behavior:'smooth',block:'center'});
    form.reset();
  } catch (cause) {
    error.textContent = cause.message || 'We could not send your details. Please keep this page open and try again.';
    error.hidden = false;
    error.scrollIntoView({behavior:'smooth',block:'center'});
  } finally {
    button.disabled = false;
    button.textContent = 'Send business details →';
  }
});
