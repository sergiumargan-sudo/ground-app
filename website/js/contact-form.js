(function () {
  'use strict';
  var form = document.getElementById('roofing-enquiry');
  if (!form || !window.fetch || !window.FormData) return; // Keep native POST fallback.
  var status = document.getElementById('enquiry-status');
  var button = form.querySelector('button[type="submit"]');
  if (!status || !button) return;
  var originalButtonText = button.textContent;
  var pending = false;
  var completed = false;

  function announce(message, state) {
    status.hidden = false;
    status.className = 'enquiry-status enquiry-status-' + state;
    status.textContent = message;
    if (state !== 'pending') status.focus();
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (pending || completed) return;
    if (!form.checkValidity()) { form.reportValidity(); return; }
    pending = true;
    button.disabled = true;
    button.textContent = 'Sending enquiry…';
    form.setAttribute('aria-busy', 'true');
    announce('Sending your enquiry. Please wait.', 'pending');
    var snapshot = null;
    try {
      if (window.SBMAnalytics) snapshot = window.SBMAnalytics.consentSnapshot();
    } catch (error) { /* Optional analytics must never prevent form delivery. */ }
    var controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
    var timeoutId = controller ? window.setTimeout(function () { controller.abort(); }, 25000) : null;
    try {
      var request = {
        method: 'POST',
        body: new window.FormData(form),
        headers: { Accept: 'application/json' },
        credentials: 'omit'
      };
      if (controller) request.signal = controller.signal;
      var response = await window.fetch(form.action, request);
      if (!response.ok) {
        // Do not echo server responses or field values into analytics or the page.
        announce('Your enquiry was not accepted. Your details are still here. Please check the required fields and try again, or call 07580 085 430.', 'error');
        return;
      }
      completed = true;
      announce('Thank you — your enquiry has been sent. We will get back to you using the contact details you provided. For urgent roof repairs, call 07580 085 430.', 'success');
      button.textContent = 'Enquiry sent';
      // Success is counted once, only after a confirmed HTTP success and existing consent.
      if (window.SBMAnalytics) {
        try { window.SBMAnalytics.formSucceeded(snapshot); } catch (error) { /* Analytics never affects the enquiry. */ }
      }
      form.reset();
    } catch (error) {
      // A lost response may follow a delivered enquiry. Never repost automatically.
      announce('We could not confirm whether your enquiry was sent. Your details are still here. Please call 07580 085 430 before trying again, to avoid sending it twice.', 'error');
    } finally {
      if (timeoutId !== null) window.clearTimeout(timeoutId);
      pending = false;
      form.removeAttribute('aria-busy');
      if (!completed) {
        button.disabled = false;
        button.textContent = originalButtonText;
      }
    }
  });
})();
