/*
 * हिंदी अध्ययन — पाठ्यक्रम डेटा (केवल पढ़ने के लिए, Object.freeze)।
 *
 * होम पेज पर पाठ्यक्रम के हर सेमेस्टर का अलग बटन है (बी.ए. के 8 बटन)।
 * short: बटन पर सेमेस्टर से पहले लिखा जाने वाला छोटा नाम।
 *
 * नया पाठ्यक्रम जोड़ने के लिए courses में नई प्रविष्टि (id/title/sub/sems) जोड़ें।
 * खाली "रिक्त" बटन चाहिए तो { id: 'c2', blank: true } जोड़ें।
 * सारा पाठ केवल हिंदी में लिखें।
 * id केवल छोटे अंग्रेज़ी अक्षर/अंक (1–8 अक्षर) हों — यही URL में आता है (#c-<id>)।
 *
 * बी.ए. हिंदी के प्रश्नपत्र अलग फ़ाइलों में हैं: ba-sem1-4.js, ba-sem5-6.js, ba-sem7-8.js
 * (वे window.HINDI.BAP[सेमेस्टर] में प्रश्नपत्र और BAX[सेमेस्टर] में अन्य सूचना रखती हैं)।
 */
(function(){
'use strict';
var H = window.HINDI = window.HINDI || {};

function deepFreeze(o){
  Object.getOwnPropertyNames(o).forEach(function(k){
    var v = o[k];
    if (v && typeof v === 'object') deepFreeze(v);
  });
  return Object.freeze(o);
}

var BAP = H.BAP || {}, BAX = H.BAX || {};
var ROMAN = ['I','II','III','IV','V','VI','VII','VIII'];
var HI = ['प्रथम','द्वितीय','तृतीय','चतुर्थ','पंचम','षष्ठ','सप्तम','अष्टम'];
function baSems(){
  return ROMAN.map(function(r, i){
    var n = i + 1;
    return {
      n: n,
      roman: r,
      hi: HI[i],
      // NEP-2020: सेमेस्टर VII–VIII चार वर्षीय स्नातक (ऑनर्स / शोध) के लिए
      note: n >= 7 ? 'चार वर्षीय स्नातक (ऑनर्स / शोध)' : null,
      papers: (BAP[n] || []).slice(),
      extra: (BAX[n] || []).slice()
    };
  });
}

H.SYL = deepFreeze({
  courses: [
    {
      id: 'ba',
      title: 'बी.ए. हिंदी',
      short: 'बी.ए.',
      sub: 'सेमेस्टर I से VIII',
      sems: baSems()
    }
  ]
});
delete H.BAP; delete H.BAX;
})();
