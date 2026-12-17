/*!
 * हिंदी अध्ययन — प्रारूप (केवल हिंदी भाषा में)
 *
 * पूरी तरह स्टैटिक सिंगल-पेज ऐप: hash routing (#home, #c-<id>, #c-<id>-s<n>, #c-<id>-s<n>-p<प्रश्नपत्र>)।
 * यह फ़ाइल कुछ सहेजती नहीं। पहली विज़िट का फ़ॉर्म और विज़िट-गणना अलग से js/login.js में है।
 *
 * सुरक्षा नियम (इन्हें बनाए रखें):
 *  - innerHTML / insertAdjacentHTML / eval / new Function / document.write का प्रयोग नहीं।
 *    सारा पाठ textContent से जाता है (h() सहायक), इसलिए डेटा में HTML चल नहीं सकता।
 *  - URL का hash केवल तय पैटर्न (ROUTE) से मिलने पर ही माना जाता है; बाकी सब "पृष्ठ नहीं मिला"।
 *  - कोई inline स्क्रिप्ट या on…= विशेषता नहीं; CSP (index.html) इन्हें रोकती भी है।
 */
(function(){
'use strict';
var D = window.HINDI || {};
var app = document.getElementById('app');
if (!app) return;
if (!D.T || !D.SYL){
  app.textContent = 'डेटा फ़ाइलें लोड नहीं हो सकीं।';
  return;
}
var T = D.T, SYL = D.SYL;
var ID_OK = /^[a-z0-9]{1,8}$/;
var ROUTE = /^#c-([a-z0-9]{1,8})(?:-s([1-9])(?:-p([a-z0-9]{1,12})(?:-n([1-9][0-9]?))?)?)?$/;
var NOTES = D.NOTES || {};
function notesOf(c, sm, p){ var k = c.id + '-' + sm.n + '-' + p.id; return Object.prototype.hasOwnProperty.call(NOTES, k) ? NOTES[k] : []; }
var PID_OK = /^[a-z0-9]{1,12}$/;

var byId = Object.create(null);
SYL.courses.forEach(function(c){ if (ID_OK.test(c.id)) byId[c.id] = c; });

function h(tag, attrs){
  var el = document.createElement(tag), kids = Array.prototype.slice.call(arguments, 2);
  if (attrs) Object.keys(attrs).forEach(function(k){
    var v = attrs[k];
    if (v == null || v === false) return;
    if (k === 'class') el.className = v;
    else if (k.slice(0,2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k.slice(0,2) !== 'on') el.setAttribute(k, String(v));
  });
  (function add(list){ list.forEach(function(c){
    if (c == null || c === false) return;
    if (Array.isArray(c)) return add(c);
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }); })(kids);
  return el;
}
function put(){
  var flat = [];
  (function add(list){ list.forEach(function(x){ if (Array.isArray(x)) add(x); else if (x) flat.push(x); }); })(Array.prototype.slice.call(arguments));
  app.replaceChildren.apply(app, flat);}
function semTitle(sm){ return sm.hi + ' ' + T.sem + ' (' + sm.roman + ')'; }
function paperCount(c){ return (c.sems || []).reduce(function(s, x){ return s + x.papers.length; }, 0); }

/* ---------- पृष्ठ ---------- */
function viewHome(){
  var msg = h('p', {class:'flash', role:'status', 'aria-live':'polite'});
  var n = 0;
  put(
    h('section', {class:'hero'},
      h('p', {class:'over'}, T.over),
      h('h1', null, T.big)),
    h('h2', {class:'sec'}, T.choose),
    h('div', {class:'courses', role:'list'}, SYL.courses.map(function(c){
      n++;
      if (c.blank || !byId[c.id]){
        return h('div', {role:'listitem'},
          h('button', {class:'course blank', type:'button', 'aria-disabled':'true',
            onclick:function(){ msg.textContent = T.blankNote; }},
            h('span', {class:'cnum'}, n),
            h('span', {class:'cbody'},
              h('span', {class:'ctitle'}, T.blank),
              h('span', {class:'csub'}, T.soon))));
      }
      n--;
      return c.sems.map(function(sm){          // हर सेमेस्टर का अलग बटन
        n++;
        return h('div', {role:'listitem'},
          h('a', {class:'course', href:'#c-' + c.id + '-s' + sm.n},
            h('span', {class:'cnum'}, n),
            h('span', {class:'cbody'},
              h('span', {class:'ctitle'}, (c.short || c.title) + ' ' + sm.hi + ' ' + T.sem),
              h('span', {class:'csub'}, T.sem + ' ' + sm.roman + ' · ' +
                (sm.papers.length ? T.papersN(sm.papers.length) : T.soon)))));
      });
    })),
    msg
  );
}

function viewCourse(c){
  put(
    h('a', {class:'back', href:'#home'}, T.home),
    h('h1', {class:'title'}, c.title),
    h('p', {class:'small'}, c.sub + ' · ' + T.sems(c.sems.length) + ' · ' + T.papersN(paperCount(c))),
    h('ul', {class:'branches'}, c.sems.map(function(sm){
      return h('li', null, h('a', {href:'#c-' + c.id + '-s' + sm.n},
        h('span', {class:'name'}, semTitle(sm),
          sm.note ? h('span', {class:'sem-tag'}, sm.note) : null),
        h('span', {class:'meta'}, sm.papers.length ? T.papersN(sm.papers.length) : T.soon)));
    }))
  );
}

function paperHref(c, sm, p){ return '#c-' + c.id + '-s' + sm.n + '-p' + p.id; }

/* क्रम बनाए रखते हुए key के अनुसार समूह */
function groupBy(list, key){
  var out = [], idx = Object.create(null);
  list.forEach(function(x){
    var k = x[key] || '';
    if (!(k in idx)){ idx[k] = out.length; out.push({k:k, items:[]}); }
    out[idx[k]].items.push(x);
  });
  return out;
}

function paperList(c, sm, papers){
  return groupBy(papers, 'grp').map(function(g){
    return h('section', {class:'pgroup'},
      g.k ? h('h3', {class:'pgrp'}, g.k) : null,
      h('ul', {class:'branches'}, g.items.map(function(p){
        return h('li', null, h('a', {href:paperHref(c, sm, p)},
          h('span', {class:'name'},
            p.code ? h('span', {class:'pcode'}, p.code) : null,
            p.title),
          h('span', {class:'meta'}, p.cr ? T.credits(p.cr) : '')));
      })));
  });
}

function viewSem(c, sm){
  var body;
  if (!sm.papers.length) body = h('p', {class:'syl-note'}, T.semEmpty);
  else if (sm.papers.some(function(p){ return p.tr; })){
    body = groupBy(sm.papers, 'tr').map(function(t){
      return h('section', {class:'track'},
        h('h2', {class:'sec'}, T.track + ': ' + t.k),
        paperList(c, sm, t.items));
    });
  } else body = paperList(c, sm, sm.papers);
  put(
    h('a', {class:'back', href:'#home'}, T.home),
    h('h1', {class:'title'}, semTitle(sm)),
    h('p', {class:'small'}, c.title + (sm.note ? ' · ' + sm.note : '') +
      (sm.papers.length ? ' · ' + T.papersN(sm.papers.length) : '')),
    body,
    sm.extra && sm.extra.length
      ? h('section', {class:'pgroup'}, h('h3', {class:'pgrp'}, T.extra),
          h('ul', {class:'plain'}, sm.extra.map(function(x){ return h('li', null, x); })))
      : null
  );
}

function viewPaper(c, sm, p){
  var n = 0;
  var meta = [
    [T.sem, sm.hi + ' (' + sm.roman + ')'],
    p.tr ? [T.track, p.tr] : null,
    p.code ? [T.code, p.code] : null,
    p.subj ? [T.subj, p.subj] : null,
    p.grp ? [T.cat, p.grp] : null,
    p.cr ? [T.cr, String(p.cr)] : null,
    p.marks ? [T.marks, p.marks] : null
  ].filter(Boolean);
  put(
    h('a', {class:'back', href:'#c-' + c.id + '-s' + sm.n}, T.back + ' · ' + semTitle(sm)),
    h('p', {class:'kicker'}, c.title + ' · ' + semTitle(sm)),
    h('h1', {class:'title'}, p.title),
    h('dl', {class:'pmeta'}, meta.map(function(r){
      return h('div', null, h('dt', null, r[0]), h('dd', null, r[1]));
    })),
    h('h2', {class:'sec'}, T.syllabus),
    h('ol', {class:'units'}, (p.units || []).map(function(u){
      var label = u.t || (T.unit + '–' + (++n));
      return h('li', {class:'unit'},
        h('h3', null, h('span', {class:'ulabel'}, label), u.h ? h('span', {class:'uhead'}, u.h) : null),
        h('ul', null, u.it.map(function(x){ return h('li', null, x); })));
    })),
    p.note ? h('p', {class:'syl-note'}, h('strong', null, T.note + ': '), p.note) : null,
    notesOf(c, sm, p).length ? h('section', null, h('h2', {class:'sec'}, T.notes),
      h('ul', {class:'branches'}, notesOf(c, sm, p).map(function(nt, i){
        return h('li', null, h('a', {href:paperHref(c, sm, p) + '-n' + (i + 1)},
          h('span', {class:'name'}, nt.title),
          h('span', {class:'meta'}, T.unit + '–' + nt.u)));
      }))) : null,
    p.links && p.links.length ? h('section', null, h('h2', {class:'sec'}, T.links),
      h('ul', {class:'plain links'}, p.links.filter(function(u){ return /^https:\/\/[a-z0-9.-]+(\/\S*)?$/i.test(u); })
        .map(function(u){ return h('li', null, h('a', {href:u, rel:'noopener noreferrer nofollow', target:'_blank'}, u)); }))) : null,
    p.refs && p.refs.length ? h('section', null, h('h2', {class:'sec'}, T.refs),
      h('ol', {class:'refs'}, p.refs.map(function(r){ return h('li', null, r); }))) : null,
    p.src ? h('p', {class:'src small'}, T.source + ': ' + p.src) : null
  );
  document.title = p.title + ' — ' + T.brand;
}

/* नोट के अंत के संदर्भ: आधार (पाठ्यक्रम) और निर्धारित पाठ/ग्रंथ अलग-अलग (देखें note-refs.js) */
function noteRefs(c, sm, p, nt, i){
  var k = c.id + '-' + sm.n + '-' + p.id, all = D.NOTE_REFS || {};
  var r = Object.prototype.hasOwnProperty.call(all, k) && all[k][i];
  if (!r) return null;
  var text = r[0] === 1 ? nt.title : r[0] === 2 ? nt.sub.replace(/^निर्धारित पाठ : /, '') : '';
  var books = r.slice(1).map(function(n){ return (p.refs || [])[n - 1]; }).filter(Boolean);
  if (text) books.unshift(T.refText + ': ' + text);
  return h('section', {class:'note-refs'},
    h('h2', {class:'sec'}, T.noteRefs),
    h('h3', {class:'pgrp'}, T.refBase),
    h('ul', {class:'plain'},
      h('li', null, T.syllabus + ': ' + p.src + ' — ' + p.title + ', ' + T.unit + '–' + nt.u)),
    books.length ? [
      h('h3', {class:'pgrp'}, T.refBooks),
      h('ol', {class:'refs'}, books.map(function(b){ return h('li', null, b); })),
      h('p', {class:'small'}, T.refBooksNote)] : null);
}

function viewNote(c, sm, p, list, i){
  var nt = list[i], base = paperHref(c, sm, p);
  function nav(){
    return h('nav', {class:'notenav', 'aria-label':T.notes},
      i > 0 ? h('a', {href:base + '-n' + i}, '← ' + list[i - 1].title) : h('span'),
      i < list.length - 1 ? h('a', {href:base + '-n' + (i + 2)}, list[i + 1].title + ' →') : h('span'));
  }
  put(
    h('a', {class:'back', href:base}, T.back + ' · ' + p.title),
    h('p', {class:'kicker'}, semTitle(sm) + ' · ' + p.title + ' · ' + T.unit + '–' + nt.u),
    h('h1', {class:'title'}, nt.title),
    nt.sub ? h('p', {class:'small'}, nt.sub) : null,
    h('article', {class:'note'}, nt.secs.map(function(sc){
      return h('section', null,
        sc.h ? h('h2', {class:'sec'}, sc.h) : null,
        (sc.p || []).map(function(x){ return h('p', null, x); }),
        (sc.ex || []).map(function(e){
          return h('figure', {class:'ex'},
            h('blockquote', null, e.l.map(function(line){ return h('span', {class:'line'}, line); })),
            e.a ? h('figcaption', null, h('strong', null, T.meaning + ': '), e.a) : null);
        }),
        sc.li && sc.li.length ? h('ul', {class:'plain'}, sc.li.map(function(x){ return h('li', null, x); })) : null);
    })),
    noteRefs(c, sm, p, nt, i),
    h('p', {class:'src small'}, T.notesBy),
    nav()
  );
  document.title = nt.title + ' — ' + T.brand;
}

function viewNotFound(){
  put(h('a', {class:'back', href:'#home'}, T.home), h('p', null, T.notFound));
}

/* ---------- रूटिंग ---------- */
function render(focus){
  document.title = T.brand;
  var hash = location.hash || '#home';
  if (hash.length > 56) hash = '';            // असामान्य रूप से लंबा hash: अस्वीकार
  if (hash === '#home' || hash === '#') viewHome();
  else {
    var m = ROUTE.exec(hash), c = m && byId[m[1]];
    if (!c || c.blank) viewNotFound();
    else if (!m[2]) viewCourse(c);
    else {
      var sm = c.sems.filter(function(x){ return x.n === +m[2]; })[0];
      var p = sm && m[3] && PID_OK.test(m[3]) && sm.papers.filter(function(x){ return x.id === m[3]; })[0];
      var nl = p ? notesOf(c, sm, p) : [], ni = m[4] ? +m[4] - 1 : -1;
      if (!sm || (m[3] && !p) || (m[4] && !nl[ni])) viewNotFound();
      else if (p && ni >= 0) viewNote(c, sm, p, nl, ni);
      else if (p) viewPaper(c, sm, p);
      else viewSem(c, sm);
    }
  }
  if (focus !== false){ window.scrollTo(0, 0); app.focus({preventScroll:true}); }
}

document.getElementById('credit').textContent = T.credit;
document.getElementById('foot2').textContent = T.foot2;
window.addEventListener('hashchange', function(){ render(); });
/* ऐप हर बार खुलने पर (मोबाइल, लैपटॉप, डेस्कटॉप) मुख्य पृष्ठ — सेमेस्टर I से VIII के ब्लॉक — से ही शुरू हो,
   चाहे पता किसी सेमेस्टर / नोट का हो या पिछली बार कोई और पेज खुला रहा हो। */
if (location.hash && location.hash !== '#home'){
  try { history.replaceState(null, '', location.pathname + location.search + '#home'); } catch (e) { location.hash = '#home'; }
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
render(false);
window.scrollTo(0, 0);

/* ऑफ़लाइन / इंस्टॉल: केवल सुरक्षित (https) या स्थानीय पते पर सर्विस वर्कर */
if ('serviceWorker' in navigator &&
    (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')){
  window.addEventListener('load', function(){
    navigator.serviceWorker.register('sw.js', {scope:'./'}).catch(function(){});
  });
}
})();
