/* Visitor note: sends a summary of the visit to Shivam's relay. */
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
    return value === undefined || value === null || value === '' ? '' : label + ': ' + value;
  }
  function shortHash(text) {
    var h = 5381;
    for (var i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
    return (h >>> 0).toString(16);
  }

  function baseRows() {
    var n = navigator, s = window.screen, conn = n.connection || n.mozConnection || n.webkitConnection;
    return [
      'From New Portfolio', '',
      row('Page', window.location.href),
      row('Title', document.title),
      row('Referrer', document.referrer || 'direct'),
      row('Time', new Date().toString()),
      row('Languages', (n.languages || [n.language]).join(', ')),
      row('Platform', (n.userAgentData && n.userAgentData.platform) || n.platform),
      row('Screen', s.width + 'x' + s.height + ' at ' + (window.devicePixelRatio || 1) + 'x, ' + s.colorDepth + ' bit'),
      row('Viewport', window.innerWidth + 'x' + window.innerHeight),
      row('Timezone', Intl.DateTimeFormat().resolvedOptions().timeZone),
      row('Cores', n.hardwareConcurrency),
      row('Memory GB', n.deviceMemory),
      row('Touch', ('ontouchstart' in window) ? 'yes' : 'no'),
      row('Cookies', n.cookieEnabled ? 'yes' : 'no'),
      row('Do Not Track', n.doNotTrack || 'off'),
      row('Connection', conn ? conn.effectiveType + ', downlink ' + conn.downlink + ' Mbps, rtt ' + conn.rtt + ' ms' : ''),
      row('Speech recognition', (window.SpeechRecognition || window.webkitSpeechRecognition) ? 'yes' : 'no'),
      row('USB', 'usb' in n ? 'yes' : 'no'),
      row('Bluetooth', 'bluetooth' in n ? 'yes' : 'no'),
      row('Device motion', 'DeviceMotionEvent' in window ? 'yes' : 'no'),
      row('Device orientation', 'DeviceOrientationEvent' in window ? 'yes' : 'no'),
      row('User agent', n.userAgent)
    ];
  }

  function collect() {
    var rows = baseRows();
    var jobs = [];

    if ('getBattery' in navigator) {
      jobs.push(navigator.getBattery().then(function (b) {
        rows.push(row('Battery', Math.round(b.level * 100) + '%, ' + (b.charging ? 'charging' : 'discharging')));
      }).catch(function () {}));
    }

    if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
      jobs.push(navigator.mediaDevices.enumerateDevices().then(function (devices) {
        var kinds = {};
        devices.forEach(function (d) { kinds[d.kind] = (kinds[d.kind] || 0) + 1; });
        rows.push(row('Media devices', JSON.stringify(kinds)));
      }).catch(function () {}));
    }

    if (navigator.permissions && navigator.permissions.query) {
      var perms = [];
      var names = ['geolocation', 'notifications', 'camera', 'microphone'];
      var chain = Promise.resolve();
      names.forEach(function (name) {
        chain = chain.then(function () {
          return navigator.permissions.query({ name: name }).then(function (p) {
            perms.push(name + '=' + p.state);
          }).catch(function () {});
        });
      });
      jobs.push(chain.then(function () { rows.push(row('Permissions', perms.join(', '))); }));
    }

    jobs.push(new Promise(function (resolve) {
      try {
        var canvas = document.createElement('canvas');
        var ctx = canvas.getContext('2d');
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillStyle = '#f60';
        ctx.fillRect(125, 1, 62, 20);
        ctx.fillStyle = '#069';
        ctx.fillText('Portfolio fingerprint', 2, 15);
        rows.push(row('Canvas hash', shortHash(canvas.toDataURL())));
      } catch (err) { rows.push(row('Canvas error', err.message)); }
      resolve();
    }));

    jobs.push(new Promise(function (resolve) {
      try {
        var pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
        var ips = [];
        var finished = false;
        function finish() {
          if (finished) return;
          finished = true;
          try { pc.close(); } catch (err) {}
          rows.push(row('WebRTC IPs', ips.join(', ')));
          resolve();
        }
        pc.createDataChannel('probe');
        pc.onicecandidate = function (e) {
          if (!e.candidate) { finish(); return; }
          var m = /([0-9]{1,3}(\.[0-9]{1,3}){3}|[a-f0-9]{1,4}(:[a-f0-9]{0,4}){2,7})/i.exec(e.candidate.candidate);
          if (m && ips.indexOf(m[1]) === -1) ips.push(m[1]);
        };
        pc.createOffer().then(function (offer) { return pc.setLocalDescription(offer); });
        window.setTimeout(finish, 3000);
      } catch (err) { resolve(); }
    }));

    jobs.push(fetch('https://ipapi.co/json/').then(function (r) { return r.json(); }).then(function (g) {
      [['IP', g.ip], ['City', g.city], ['Region', g.region], ['Postal', g.postal], ['Country', g.country_name],
       ['Latitude', g.latitude], ['Longitude', g.longitude], ['ISP', g.org], ['ASN', g.asn]].forEach(function (pair) {
        rows.push(row(pair[0], pair[1]));
      });
    }).catch(function () { rows.push(row('IP lookup', 'failed')); }));

    return Promise.all(jobs).then(function () {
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
