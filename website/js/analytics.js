/* Basic opt-in analytics. No Google code or requests load before acceptance. */
(function () {
  'use strict';

  var MEASUREMENT_ID = 'G-GBYLT064XL';
  var CONTAINER_ID = 'GTM-TWC5NKPD';
  var STORAGE_KEY = 'sbm-analytics-consent-v1';
  var PREFERENCE_LIFETIME = 180 * 24 * 60 * 60 * 1000;
  var choice = readChoice();
  var consentRevision = 0;
  var started = false;
  var pageViewSent = false;
  var banner;
  var settingsOpener;
  var disableKey = 'ga-disable-' + MEASUREMENT_ID;
  window[disableKey] = true;

  function readChoice() {
    try {
      var saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
      if (saved && saved.version === 1 && saved.expires > Date.now() &&
          (saved.value === 'accepted' || saved.value === 'rejected')) return saved.value;
    } catch (error) { /* Storage can be blocked; default to no analytics. */ }
    return null;
  }

  function saveChoice(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1, value: value, expires: Date.now() + PREFERENCE_LIFETIME
      }));
    } catch (error) { /* The choice still applies for this page. */ }
  }

  function safeUrl(value, referrer) {
    if (!value) return '';
    try {
      var url = new URL(value, window.location.origin);
      if (url.protocol !== 'https:' && url.protocol !== 'http:') return '';
      // External referrers need only identify the referring website.
      return url.origin + (referrer && url.origin !== window.location.origin ? '/' : url.pathname);
    } catch (error) { return ''; }
  }

  function pageDetails() {
    return Object.assign({
      page_location: safeUrl(window.location.href, false),
      page_referrer: safeUrl(document.referrer, true),
      page_title: document.title
    }, campaignDetails());
  }

  function campaignDetails() {
    if (!hasConsent()) return {};
    try {
      var params = new URL(window.location.href).searchParams;
      var keys = ['utm_source', 'utm_medium', 'utm_campaign'];
      if (keys.some(function (key) { return params.getAll(key).length !== 1; })) return {};
      // Return fixed labels for approved campaign links, never arbitrary query values.
      var approved = [
        { source: 'google', medium: 'organic', name: 'gbp' },
        { source: 'sbm_qa', medium: 'email', name: 'attribution_check_20261203' }
      ];
      for (var i = 0; i < approved.length; i += 1) {
        var campaign = approved[i];
        if (params.get('utm_source') === campaign.source &&
            params.get('utm_medium') === campaign.medium &&
            params.get('utm_campaign') === campaign.name) {
          return {
            campaign_source: campaign.source,
            campaign_medium: campaign.medium,
            campaign_name: campaign.name
          };
        }
      }
    } catch (error) { /* Invalid campaign URLs do not affect analytics or enquiries. */ }
    return {};
  }

  function measurementSettings() {
    return Object.assign(pageDetails(), {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      user_data: null,
      cookie_expires: 365 * 24 * 60 * 60,
      cookie_update: false,
      cookie_flags: 'SameSite=Lax;Secure'
    });
  }

  function consentState(accepted) {
    return {
      analytics_storage: accepted ? 'granted' : 'denied',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    };
  }

  function hasConsent() { return choice === 'accepted'; }

  function clearAnalyticsCookies() {
    var names = document.cookie.split(';').map(function (part) { return part.trim().split('=')[0]; })
      .filter(function (name) { return /^(_ga($|_)|_gid$|_gat($|_))/.test(name); });
    var hostParts = window.location.hostname.split('.');
    var domains = [''];
    for (var i = 0; i < hostParts.length - 1; i += 1) {
      domains.push(hostParts.slice(i).join('.'));
      domains.push('.' + hostParts.slice(i).join('.'));
    }
    var segments = window.location.pathname.split('/').filter(Boolean);
    var paths = ['/'];
    for (var n = 1; n <= segments.length; n += 1) paths.push('/' + segments.slice(0, n).join('/'));
    names.forEach(function (name) {
      domains.forEach(function (domain) {
        paths.forEach(function (path) {
          document.cookie = name + '=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=' + path +
            (domain ? '; domain=' + domain : '') + '; SameSite=Lax';
        });
      });
    });
  }

  function sendEvent(name, extra) {
    if (!hasConsent() || !started || window[disableKey]) return;
    window.gtag('event', name, Object.assign({ send_to: MEASUREMENT_ID }, pageDetails(), extra || {}));
  }

  function startAnalytics() {
    if (!hasConsent() || !/^G-[A-Z0-9]+$/.test(MEASUREMENT_ID) || MEASUREMENT_ID === 'G-REPLACE_ME') return;
    window[disableKey] = false;
    if (!started) {
      started = true;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'default', consentState(false));
      window.gtag('set', 'ads_data_redaction', true);
      window.gtag('set', 'url_passthrough', false);
      // New unified destinations can initialise before legacy config commands.
      // Set safe shared defaults before the tag's lifecycle or script begins.
      window.gtag('set', measurementSettings());
      window.gtag('consent', 'update', consentState(true));
      window.gtag('js', new Date());
      var script = document.createElement('script');
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.src = 'https://www.googletagmanager.com/gtm.js?id=' + CONTAINER_ID;
      script.onload = function () { if (!hasConsent()) clearAnalyticsCookies(); };
      document.head.appendChild(script);
    } else {
      window.gtag('set', measurementSettings());
      window.gtag('consent', 'update', consentState(true));
    }
    window.gtag('config', MEASUREMENT_ID, measurementSettings());
    if (!pageViewSent) {
      sendEvent('page_view');
      pageViewSent = true;
    }
  }

  function stopAnalytics() {
    // Set Google's opt-out flag before consent updates or any further events.
    window[disableKey] = true;
    pageViewSent = false;
    if (started) {
      // Discard any not-yet-processed measurements if the tag is still loading.
      window.dataLayer.length = 0;
      window.gtag('consent', 'update', consentState(false));
    }
    clearAnalyticsCookies();
  }

  function closeSettings() {
    banner.hidden = true;
    if (settingsOpener) settingsOpener.focus();
  }

  function applyChoice(value, persist) {
    if (choice !== value) consentRevision += 1;
    choice = value;
    if (persist) saveChoice(value);
    if (hasConsent()) startAnalytics(); else stopAnalytics();
    if (banner) closeSettings();
  }

  function showSettings(opener) {
    settingsOpener = opener || null;
    banner.hidden = false;
    banner.querySelector('[data-cookie-close]').hidden = !choice;
    banner.querySelector('[data-cookie-current]').textContent = choice === 'accepted' ?
      'Your current choice: analytics accepted.' : choice === 'rejected' ?
      'Your current choice: analytics rejected.' : '';
    if (opener) banner.querySelector('h2').focus();
  }

  function initialise() {
    banner = document.createElement('section');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-labelledby', 'cookie-heading');
    banner.hidden = true;
    banner.innerHTML = '<div class="cookie-banner-inner">' +
      '<h2 id="cookie-heading" tabindex="-1">Your privacy choices</h2>' +
      '<p>With your permission, we use Google Analytics cookies to understand website visits, enquiry submissions and taps on our phone number. Analytics is optional; you can use the website and contact us without it. We do not use advertising cookies.</p>' +
      '<p><a href="/privacy.html">Read our privacy and cookie notice</a>. Change your choice any time using Cookie settings.</p>' +
      '<p class="cookie-current" data-cookie-current></p>' +
      '<div class="cookie-actions"><button type="button" class="cookie-choice" data-cookie-accept>Accept analytics</button>' +
      '<button type="button" class="cookie-choice" data-cookie-reject>Reject analytics</button>' +
      '<button type="button" class="cookie-close" data-cookie-close hidden>Close settings</button></div></div>';
    document.body.appendChild(banner);
    banner.querySelector('[data-cookie-accept]').addEventListener('click', function () { applyChoice('accepted', true); });
    banner.querySelector('[data-cookie-reject]').addEventListener('click', function () { applyChoice('rejected', true); });
    banner.querySelector('[data-cookie-close]').addEventListener('click', closeSettings);
    banner.addEventListener('keydown', function (event) { if (event.key === 'Escape' && choice) closeSettings(); });
    document.querySelectorAll('[data-cookie-settings]').forEach(function (button) {
      button.hidden = false;
      button.addEventListener('click', function () { showSettings(button); });
    });
    document.addEventListener('click', function (event) {
      var link = event.target.closest && event.target.closest('a[href^="tel:"]');
      if (link) sendEvent('phone_click', { contact_method: 'telephone' });
    });
    if (hasConsent()) startAnalytics(); else clearAnalyticsCookies();
    if (!choice) showSettings();
  }

  // Tokens contain no form data and prevent retroactive tracking after a consent change.
  window.SBMAnalytics = Object.freeze({
    consentSnapshot: function () { return { accepted: hasConsent(), revision: consentRevision }; },
    formSucceeded: function (snapshot) {
      if (snapshot && snapshot.accepted && snapshot.revision === consentRevision && hasConsent()) {
        sendEvent('generate_lead', { form_id: 'roofing_enquiry', contact_method: 'web_form' });
      }
    }
  });
  window.addEventListener('storage', function (event) {
    if (event.key === STORAGE_KEY || event.key === null) {
      applyChoice(readChoice(), false);
      if (!choice && banner) showSettings();
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initialise);
  else initialise();
})();
