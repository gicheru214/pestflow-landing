const form = document.querySelector('#setup-form');
const business = document.body.dataset.business || 'angler';
const linkOptions = new URLSearchParams(location.hash.slice(1));
const token = linkOptions.get('key') || '';
const isTest = linkOptions.get('test') === '1';
document.querySelector('#test-notice').hidden = !isTest;
let submissionId = crypto.randomUUID();
if (!/^[A-Za-z0-9_-]{40,100}$/.test(token)) {
  document.querySelector('#link-error').hidden = false;
  form.hidden = true;
}
const entity = form.elements.entityType;
const noEin = form.elements.noEin;
const savedDetails = document.querySelector('#saved-details');
const submitButton = form.querySelector('button[type=submit]');
const savedFields = ['city','state','zip','contactName','contactEmail','contactPhone','website','address1','entityType','legalBusinessName','tradeName'];
function updateSavedSummary() {
  const location = [form.elements.city.value, [form.elements.state.value,form.elements.zip.value].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  document.querySelector('#saved-summary').textContent = [location,form.elements.contactName.value,form.elements.contactEmail.value,form.elements.contactPhone.value].filter(Boolean).join(' · ') || 'Please add your location and contact details below.';
}
async function loadSavedDetails() {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(),8000);
  try {
    const response = await fetch(`/api/permanent-phone/${business}/context`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),signal:controller.signal});
    if (response.status === 403) {
      document.querySelector('#link-error').hidden = false;
      form.hidden = true;
      return;
    }
    if (!response.ok) throw new Error('Saved details unavailable');
    const context = await response.json();
    for (const name of savedFields) {
      if (typeof context.fields?.[name] === 'string' && form.elements[name] && !form.elements[name].value) form.elements[name].value = context.fields[name];
    }
  } catch {
    document.querySelector('.intro .lead').textContent = 'Add your EIN and confirm the business details below. PestFlow will take care of the next steps.';
  } finally {
    clearTimeout(timeout);
    updateSavedSummary();
    savedDetails.open = [...savedDetails.querySelectorAll('input,select')].some((field) => !field.checkValidity());
    updateEin();
    submitButton.disabled = false;
    submitButton.textContent = 'Submit details →';
  }
}
form.addEventListener('invalid',(event) => { const details = event.target.closest('details'); if(details)details.open = true; },true);
form.addEventListener('input',updateSavedSummary);
if (!form.hidden) loadSavedDetails();
function updateEin() {
  const sole = entity.value === 'sole_proprietor';
  if (document.querySelector('#no-ein-label')) document.querySelector('#no-ein-label').hidden = !sole;
  if (!sole && noEin) noEin.checked = false;
  form.elements.ein.required = !sole;
  form.elements.ein.disabled = Boolean(noEin?.checked);
  if (noEin?.checked) form.elements.ein.value = '';
}
entity.addEventListener('change', updateEin);
if(noEin) noEin.addEventListener('change', updateEin);
form.elements.state.addEventListener('input', (event) => { event.target.value = event.target.value.toUpperCase(); });
form.addEventListener('input', () => { for (const input of form.querySelectorAll('[aria-invalid]')) input.removeAttribute('aria-invalid'); });
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = form.querySelector('button[type=submit]');
  const error = document.querySelector('#form-error');
  error.hidden = true;
  const values = Object.fromEntries(new FormData(form).entries());
  values.noEin = Boolean(noEin?.checked);
  values.ein = form.elements.ein.value.trim();
  button.disabled = true;
  button.textContent = 'Sending your details…';
  try {
    const response = await fetch(`/api/permanent-phone/${business}`, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token,submissionId,isTest,...values})});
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
    button.textContent = 'Submit details →';
  }
});
