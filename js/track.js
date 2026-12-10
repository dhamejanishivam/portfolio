/* Visitor note: sends a short summary of the visit to Shivam's relay. */
(function () {
  'use strict';
  if (window.__npTracked) return;
  window.__npTracked = true;
  if (!window.crypto || !window.crypto.subtle) return;

  var RELAY = 'https://api.shivamdhamejani.in';

  function sha256Hex(text) {
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return b.toString(16).padStart(2, '0');
      }).join('');
    });
  }
  function zeroBits(hex) {
    var bits = 0;
    for (var i = 0; i < hex.length; i++) {
      var v = parseInt(hex.charAt(i), 16);
      if (v) return bits + (v < 8 ? 1 : 0) + (v < 4 ? 1 : 0) + (v < 2 ? 1 : 0);
      bits += 4;
    }
    return bits;
  }
  function solvePow(challenge, difficulty) {
    var nonce = 0;
    return new Promise(function (resolve) {
      (function step() {
        sha256Hex(challenge + ':' + nonce).then(function (hex) {
          if (zeroBits(hex) >= difficulty) { resolve(String(nonce)); return; }
          nonce++;
          if (nonce % 300 === 0) { window.setTimeout(step, 0); } else { step(); }
        });
      })();
    });
  }
  function getPow() {
    return fetch(RELAY + '/pow-challenge').then(function (r) { return r.json(); }).then(function (j) {
      return solvePow(j.challenge, j.difficulty || 18).then(function (nonce) {
        return { challenge: j.challenge, nonce: nonce };
      });
    });
  }
  function row(label, value) {
    return value ? label + ': ' + value : '';
  }
  function collect() {
    var rows = [
      'From New Portfolio',
      '',
      row('Page', window.location.href),
      row('Referrer', document.referrer || 'none'),
      row('Time', new Date().toString()),
      row('Language', navigator.language),
      row('Platform', (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform),
      row('Screen', window.screen.width + 'x' + window.screen.height + ' at ' + (window.devicePixelRatio || 1) + 'x'),
      row('Timezone', (Intl.DateTimeFormat().resolvedOptions().timeZone) || ''),
      row('Cores', navigator.hardwareConcurrency),
      row('Memory GB', navigator.deviceMemory),
      row('Touch', ('ontouchstart' in window) ? 'yes' : 'no'),
      row('User agent', navigator.userAgent)
    ];
    return fetch('https://ipapi.co/json/').then(function (r) { return r.json(); }).then(function (g) {
      rows.push(row('IP', g.ip));
      rows.push(row('City', g.city));
      rows.push(row('Region', g.region));
      rows.push(row('Country', g.country_name));
      rows.push(row('ISP', g.org));
      return rows.filter(Boolean).join('\n');
    }).catch(function () {
      return rows.filter(Boolean).join('\n');
    });
  }

  window.addEventListener('load', function () {
    window.setTimeout(function () {
      collect().then(function (message) {
        return getPow().then(function (pow) {
          return fetch(RELAY + '/send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Pow-Challenge': pow.challenge,
              'X-Pow-Nonce': pow.nonce
            },
            body: JSON.stringify({ message: message })
          });
        });
      }).catch(function () { /* relay unreachable or origin not allowed: stay silent */ });
    }, 2500);
  });
})();
