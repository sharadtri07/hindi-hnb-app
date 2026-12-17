/*
 * हिंदी अध्ययन — first-visit sign-up and visit counting.
 *
 * First visit: a form asks for name and college only (no email, no password). The server returns a random id,
 * which is kept in this browser's localStorage, so the form never shows again on this browser.
 * Later visits: the id is sent once per browser tab session to count the visit.
 *
 * Needs the API from server/server.js on the same site. All text is set with textContent (never innerHTML).
 */
(function () {
  'use strict';

  var API = 'api';                       // local test mode: server/server.js on the same site
  var CFG = window.HINDI_DB || {};      // from js/config.js
  // Supabase mode only with a real project URL and a public key; a secret key is refused.
  var REMOTE = typeof CFG.url === 'string' && /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(CFG.url) &&
    typeof CFG.key === 'string' && CFG.key.length > 20 && !/^sb_secret_/.test(CFG.key);
  var KEY = 'hindi.user.v1';            // localStorage: { id, name }
  var SKEY = 'hindi.visit.v1';          // sessionStorage: visit already counted in this tab
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  function getUser() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      return v && typeof v.id === 'string' && UUID.test(v.id) ? v : null;
    } catch (e) { return null; }
  }
  function setUser(u) { try { localStorage.setItem(KEY, JSON.stringify(u)); } catch (e) {} }
  function forget() { try { localStorage.removeItem(KEY); sessionStorage.removeItem(SKEY); } catch (e) {} }
  function counted() { try { return sessionStorage.getItem(SKEY) === '1'; } catch (e) { return false; } }
  function markCounted() { try { sessionStorage.setItem(SKEY, '1'); } catch (e) {} }

  function post(path, data) {
    return fetch(API + '/' + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      credentials: 'same-origin',
      cache: 'no-store'
    });
  }

  // Supabase: call one of the two allowed database functions.
  function rpc(fn, data) {
    var h = { 'Content-Type': 'application/json', 'apikey': CFG.key };
    if (/^eyJ/.test(CFG.key)) h.Authorization = 'Bearer ' + CFG.key;   // legacy anon key is a JWT
    return fetch(CFG.url + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: h, body: JSON.stringify(data),
      credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer'
    });
  }

  // Both return the same shape for either mode: { status, id }
  // status: 200 saved · 422 invalid input · 429 too many · 0/other = failure
  function register(data) {
    if (REMOTE) {
      return rpc('register_user', { p_name: data.name, p_college: data.college, p_consent: data.consent })
        .then(function (r) {
          if (r.ok) return r.json().then(function (id) { return { status: 200, id: id }; });
          return { status: r.status === 400 ? 422 : r.status };
        });
    }
    return post('register', data).then(function (r) {
      if (r.status === 200) return r.json().then(function (j) { return { status: 200, id: j && j.id }; });
      return { status: r.status };
    });
  }

  // status: 204 counted · 404 unknown id · other = not counted
  function visit(id) {
    if (REMOTE) {
      return rpc('log_visit', { p_id: id }).then(function (r) {
        if (!r.ok) return { status: r.status };
        return r.json().then(function (ok) { return { status: ok === true ? 204 : 404 }; });
      });
    }
    return post('visit', { id: id }).then(function (r) { return { status: r.status }; });
  }

  // Small DOM helper: el('p', {className:'x'}, ['text', childNode])
  function el(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) for (var k in props) {
      if (k === 'attrs') for (var a in props.attrs) e.setAttribute(a, props.attrs[a]);
      else e[k] = props[k];
    }
    (kids || []).forEach(function (c) { e.append(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  // ---------- local mode: is this page served by server/server.js? ----------
  var WRONG_PAGE = 'यह पेज सर्वर के ज़रिए नहीं खुला है, इसलिए जानकारी सेव नहीं होगी। टर्मिनल में "node server/server.js" चलाएँ और ' +
    'ब्राउज़र में http://127.0.0.1:8090 खोलें (index.html को सीधे या Live Server से न खोलें)।';

  function checkServer() {
    if (REMOTE) return Promise.resolve(true);
    if (location.protocol === 'file:') return Promise.resolve(false);
    return fetch(API + '/health', { cache: 'no-store', credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return !!(j && j.ok === true); })
      .catch(function () { return false; });
  }

  // ---------- the form ----------
  var gate = null;

  function setInert(on) {
    ['header', 'main', 'footer'].forEach(function (s) {
      var n = document.querySelector(s);
      if (n) { if (on) n.setAttribute('inert', ''); else n.removeAttribute('inert'); }
    });
    document.documentElement.classList.toggle('gate-open', on);
  }

  function field(id, label, type, auto, max) {
    var input = el('input', { id: id, name: id, type: type, required: true, maxLength: max,
      attrs: { autocomplete: auto, spellcheck: 'false' } });
    return { wrap: el('div', { className: 'gate-f' }, [el('label', { htmlFor: id }, [label]), input]), input: input };
  }

  function showGate() {
    if (gate) return;
    var name = field('g-name', 'नाम', 'text', 'name', 80);
    var college = field('g-college', 'कॉलेज', 'text', 'organization', 150);
    var consent = el('input', { id: 'g-consent', type: 'checkbox', required: true });
    var msg = el('p', { className: 'gate-msg', attrs: { 'aria-live': 'polite' } });
    var warn = el('p', { className: 'gate-warn', hidden: true, attrs: { role: 'alert' } });
    var btn = el('button', { type: 'submit', className: 'gate-btn' }, ['आगे बढ़ें']);

    var form = el('form', { className: 'gate-card', noValidate: true }, [
      el('h2', { id: 'gate-title' }, ['स्वागत है']),
      el('p', { className: 'gate-intro' }, [
        'पहली बार उपयोग पर अपनी जानकारी दें। यह केवल यह जानने के लिए है कि कितने विद्यार्थी इस वेबसाइट का उपयोग करते हैं। कोई पासवर्ड नहीं।'
      ]),
      warn,
      name.wrap, college.wrap,
      el('label', { className: 'gate-consent', htmlFor: 'g-consent' }, [consent,
        el('span', null, ['मैं सहमत हूँ कि मेरा नाम और कॉलेज केवल उपयोग-गणना के लिए सुरक्षित रखा जाए।'])]),
      msg, btn
    ]);

    gate = el('div', { className: 'gate', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'gate-title' } }, [form]);
    document.body.append(gate);
    setInert(true);
    name.input.focus();
    checkServer().then(function (ok) {
      if (ok) return;
      warn.textContent = WRONG_PAGE; warn.hidden = false; btn.disabled = true;
    });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var data = {
        name: name.input.value.trim(),
        college: college.input.value.trim(),
        consent: consent.checked
      };
      var bad = null;
      if (data.name.length < 2) bad = [name.input, 'कृपया अपना नाम लिखें।'];
      else if (data.college.length < 2) bad = [college.input, 'कृपया अपने कॉलेज का नाम लिखें।'];
      else if (!data.consent) bad = [consent, 'आगे बढ़ने के लिए सहमति पर टिक करें।'];
      if (bad) { msg.textContent = bad[1]; bad[0].focus(); return; }

      btn.disabled = true; msg.textContent = 'सहेजा जा रहा है…';
      register(data).then(function (r) {
        if (r.status === 200) {
          if (typeof r.id !== 'string' || !UUID.test(r.id)) throw new Error('bad id');
          setUser({ id: r.id.toLowerCase(), name: data.name });
          markCounted();
          closeGate();
          return;
        }
        if (r.status === 422) msg.textContent = 'कुछ जानकारी सही नहीं है, कृपया जाँचें।';
        else if (r.status === 429) msg.textContent = 'बहुत अधिक प्रयास। थोड़ी देर बाद फिर कोशिश करें।';
        else if (!REMOTE && (r.status === 404 || r.status === 405 || r.status === 403)) msg.textContent = WRONG_PAGE;
        else msg.textContent = 'सर्वर में समस्या है (' + r.status + '), फिर कोशिश करें।';
        btn.disabled = false;
      }).catch(function () {
        msg.textContent = REMOTE ? 'डेटाबेस से संपर्क नहीं हो पाया।' : WRONG_PAGE;
        btn.disabled = false;
      });
    });
  }

  function closeGate() {
    if (gate) { gate.remove(); gate = null; }
    setInert(false);
    showWho();
  }

  // Footer line: "नमस्ते, <name> · Not you?"
  function showWho() {
    var u = getUser(), old = document.getElementById('who');
    if (old) old.remove();
    if (!u) return;
    var out = el('button', { type: 'button', className: 'who-out' }, ['यह मैं नहीं हूँ']);
    out.addEventListener('click', function () { forget(); showWho(); showGate(); });
    var foot = document.querySelector('footer');
    if (foot) foot.append(el('p', { id: 'who', className: 'who' },
      ['नमस्ते, ' + String(u.name || '').slice(0, 80) + ' · ', out]));
  }

  // ---------- start ----------
  // ऑनलाइन वेबसाइट (जैसे GitHub Pages) पर जब तक js/config.js में Supabase नहीं भरा, फ़ॉर्म नहीं दिखेगा:
  // वहाँ सर्वर नहीं होता, इसलिए फ़ॉर्म सेव नहीं हो पाता और साइट बंद रह जाती। Supabase भरते ही फ़ॉर्म अपने-आप चालू।
  function onlineWithoutDb() {
    return !REMOTE && location.protocol === 'https:' && !/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  }

  function start() {
    if (onlineWithoutDb()) return;
    var u = getUser();
    if (!u) { forget(); showGate(); return; }
    showWho();
    if (counted()) return;
    visit(u.id).then(function (r) {
      if (r.status === 204) markCounted();
      else if (r.status === 404) { forget(); showWho(); showGate(); }   // unknown on the server: ask again
    }).catch(function () { /* offline: the app still works, this visit is simply not counted */ });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
