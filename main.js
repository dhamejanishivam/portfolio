(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* The API lives on the home server; the site itself is static (GitHub Pages). */
  var API_BASE = (function () {
    var h = window.location.hostname;
    if (h === '192.168.1.8' || h === 'new.shivamdhamejani.in' || h === 'localhost') return '';
    return 'https://new.shivamdhamejani.in';
  })();
  var RELAY_BASE = 'https://api.shivamdhamejani.in';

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
        var probe = sha256Hex(challenge + ':' + nonce);
        probe.then(function (hex) {
          if (zeroBits(hex) >= difficulty) { resolve(String(nonce)); return; }
          nonce++;
          if (nonce % 300 === 0) { window.setTimeout(step, 0); } else { step(); }
        });
      })();
    });
  }
  function getPow(base, path) {
    return fetch(base + path).then(function (r) { return r.json(); }).then(function (j) {
      return solvePow(j.challenge, j.difficulty || 18).then(function (nonce) {
        return { challenge: j.challenge, nonce: nonce };
      });
    });
  }

  /* Roles from the original portfolio's typed animation, repeated for a seamless marquee. */
  var roles = [
    'AI Developer',
    'Python Specialist',
    'Machine Learning Engineer',
    'Full-Stack Developer',
    'Data Scientist',
    'Tech Innovator',
    'Future Builder'
  ];

  var track = document.getElementById('marqueeTrack');
  if (track) {
    var group = document.createElement('div');
    group.className = 'marquee-group';
    roles.forEach(function (role) {
      var item = document.createElement('div');
      item.className = 'brand-lockup';
      var mark = document.createElement('span');
      mark.className = 'brand-mark';
      mark.textContent = role.charAt(0);
      var name = document.createElement('span');
      name.className = 'brand-name';
      name.textContent = role;
      item.appendChild(mark);
      item.appendChild(name);
      group.appendChild(item);
    });
    for (var i = 0; i < 6; i++) {
      track.appendChild(group.cloneNode(true));
    }
  }

  /* Typed role line. */
  var typedEl = document.getElementById('typedRole');
  if (typedEl && !reduceMotion) {
    var roleIndex = 0;
    var charIndex = 0;
    var deleting = false;
    function tick() {
      var current = roles[roleIndex];
      if (!deleting) {
        charIndex++;
        typedEl.textContent = current.slice(0, charIndex);
        if (charIndex === current.length) {
          deleting = true;
          window.setTimeout(tick, 1800);
          return;
        }
        window.setTimeout(tick, 55);
      } else {
        charIndex--;
        typedEl.textContent = current.slice(0, charIndex);
        if (charIndex === 0) {
          deleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
        }
        window.setTimeout(tick, 32);
      }
    }
    window.setTimeout(tick, 900);
  }

  /* Scroll reveal, staggered per section. */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (reduceMotion || !('IntersectionObserver' in window)) {
    revealItems.forEach(function (el) { el.classList.add('is-visible'); });
  } else {
    var groups = new WeakMap();
    revealItems.forEach(function (el) {
      var section = el.closest('section, .brand-band, footer') || el.parentNode;
      var n = groups.get(section) || 0;
      el.style.transitionDelay = (n * 0.08).toFixed(2) + 's';
      groups.set(section, n + 1);
    });
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2, rootMargin: '0px 0px -40px 0px' });
    revealItems.forEach(function (el) { observer.observe(el); });
  }

  /* Menu helpers. */
  function setOpen(el, open) {
    if (!el) return;
    el.classList.toggle('is-open', open);
    el.setAttribute('aria-hidden', open ? 'false' : 'true');
  }

  var explore = document.getElementById('exploreMenu');
  var exploreTrigger = document.getElementById('exploreTrigger');
  var exploreClose = document.getElementById('exploreClose');
  var mobile = document.getElementById('mobileMenu');
  var mobileOverlay = document.getElementById('mobileOverlay');
  var mobileToggle = document.getElementById('mobileToggle');
  var mobileClose = document.getElementById('mobileClose');
  var contactMenu = document.getElementById('contactMenu');
  var contactTrigger = document.getElementById('contactTrigger');
  var contactClose = document.getElementById('contactClose');

  function closeAll() {
    setOpen(explore, false);
    setOpen(mobile, false);
    setOpen(mobileOverlay, false);
    setOpen(contactMenu, false);
    if (exploreTrigger) exploreTrigger.setAttribute('aria-expanded', 'false');
    if (mobileToggle) mobileToggle.setAttribute('aria-expanded', 'false');
    if (contactTrigger) contactTrigger.setAttribute('aria-expanded', 'false');
  }

  if (exploreTrigger) {
    exploreTrigger.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !explore.classList.contains('is-open');
      closeAll();
      setOpen(explore, open);
      exploreTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  if (exploreClose) exploreClose.addEventListener('click', closeAll);

  function openMobile(open) {
    closeAll();
    setOpen(mobile, open);
    setOpen(mobileOverlay, open);
    if (mobileToggle) mobileToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  if (mobileToggle) mobileToggle.addEventListener('click', function (e) {
    e.stopPropagation();
    openMobile(!mobile.classList.contains('is-open'));
  });
  if (mobileClose) mobileClose.addEventListener('click', function () { openMobile(false); });
  if (mobileOverlay) mobileOverlay.addEventListener('click', function () { openMobile(false); });

  if (contactTrigger) {
    contactTrigger.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !contactMenu.classList.contains('is-open');
      closeAll();
      setOpen(contactMenu, open);
      contactTrigger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  if (contactClose) contactClose.addEventListener('click', closeAll);

  document.addEventListener('mousedown', function (e) {
    if (explore && explore.classList.contains('is-open') && !explore.contains(e.target) && exploreTrigger && !exploreTrigger.contains(e.target)) closeAll();
    if (contactMenu && contactMenu.classList.contains('is-open') && !contactMenu.contains(e.target) && contactTrigger && !contactTrigger.contains(e.target)) closeAll();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAll();
  });

  /* In-page navigation. */
  function scrollToId(id) {
    var target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }
  document.querySelectorAll('[data-scroll]').forEach(function (el) {
    el.addEventListener('click', function () {
      scrollToId(el.getAttribute('data-scroll'));
      closeAll();
    });
  });
  document.querySelectorAll('.ecosystem-card[data-menu-link]').forEach(function (a) {
    a.addEventListener('click', closeAll);
  });
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var id = a.getAttribute('href').slice(1);
      if (!id) return;
      var target = document.getElementById(id);
      if (target) {
        e.preventDefault();
        scrollToId(id);
        closeAll();
      }
    });
  });

  /* Project category filters, using the technology already on each card. */
  var filterBar = document.getElementById('projectFilters');
  if (filterBar) {
    var projectCards = Array.prototype.slice.call(document.querySelectorAll('#projects .card[data-cat]'));
    var chips = Array.prototype.slice.call(filterBar.querySelectorAll('[data-filter]'));
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        var selected = chip.getAttribute('data-filter');
        chips.forEach(function (b) {
          var active = b === chip;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        projectCards.forEach(function (card) {
          var cats = ' ' + card.getAttribute('data-cat') + ' ';
          var show = selected === 'all' || cats.indexOf(' ' + selected + ' ') !== -1;
          if (show) {
            card.style.display = '';
            window.requestAnimationFrame(function () { card.classList.remove('is-filtered-out'); });
          } else {
            card.classList.add('is-filtered-out');
            window.setTimeout(function () { if (card.classList.contains('is-filtered-out')) card.style.display = 'none'; }, 180);
          }
        });
      });
    });
  }

  /* Chatbot inside the contact popup. */
  var chatOpenBtn = document.getElementById('chatOpen');
  if (chatOpenBtn) {
    var chatPanel = document.getElementById('chatPanel');
    var contactMain = document.getElementById('contactMain');
    var chatLog = document.getElementById('chatLog');
    var chatForm = document.getElementById('chatForm');
    var chatInput = document.getElementById('chatInput');
    var chatSend = document.getElementById('chatSend');
    var chatBusy = false;
    var streaming = false;

    function showChat(show) {
      contactMain.hidden = show;
      chatPanel.hidden = !show;
      if (show) window.setTimeout(function () { chatInput.focus(); }, 50);
    }
    chatOpenBtn.addEventListener('click', function () { showChat(true); });
    document.getElementById('chatBack').addEventListener('click', function () { showChat(false); });
    document.getElementById('chatClear').addEventListener('click', function () {
      chatLog.innerHTML = '';
      chatLog.appendChild(botBubble("Cleared. Ask me anything about Shivam's work."));
    });

    function bubble(text, kind) {
      var el = document.createElement('div');
      el.className = 'chat-msg ' + kind;
      el.textContent = text;
      chatLog.appendChild(el);
      chatLog.scrollTop = chatLog.scrollHeight;
      return el;
    }
    function botBubble(text) { return bubble(text, 'chat-msg-bot'); }
    function streamBubble(text, done) {
      var el = bubble('', 'chat-msg-bot');
      if (reduceMotion) { el.textContent = text; chatLog.scrollTop = chatLog.scrollHeight; done(); return; }
      var parts = text.split(/(\s+)/);
      var per = Math.max(5, Math.min(18, 1800 / Math.max(parts.length, 1)));
      var i = 0;
      (function next() {
        if (i >= parts.length) { done(); return; }
        el.textContent += parts[i++];
        chatLog.scrollTop = chatLog.scrollHeight;
        window.setTimeout(next, per);
      })();
    }

    var suggestBar = document.getElementById('chatSuggest');
    if (suggestBar) {
      suggestBar.addEventListener('click', function (e) {
        var chip = e.target.closest('button[data-prompt]');
        if (!chip || chatBusy) return;
        chatInput.value = chip.getAttribute('data-prompt');
        if (chatForm.requestSubmit) chatForm.requestSubmit();
        else chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
      });
    }

    chatForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = chatInput.value.trim();
      if (!text || chatBusy) return;
      chatBusy = true;
      chatSend.disabled = true;
      chatInput.value = '';
      bubble(text, 'chat-msg-user');
      var pending = bubble('Thinking...', 'chat-msg-bot is-pending');
      var ticket = getPow(API_BASE, '/api/chat-challenge');
      ticket.then(function (pow) {
        return fetch(API_BASE + '/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Pow-Challenge': pow.challenge,
            'X-Pow-Nonce': pow.nonce
          },
          body: JSON.stringify({ message: text })
        });
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          return { ok: r.ok, body: j };
        });
      }).then(function (res) {
        if (res.ok && res.body.reply) {
          pending.remove();
          streaming = true;
          streamBubble(res.body.reply, function () {
            streaming = false;
            chatBusy = false;
            chatSend.disabled = false;
            chatInput.focus();
          });
        } else {
          pending.classList.remove('is-pending');
          pending.classList.add('is-error');
          pending.textContent = res.body.error || 'Could not reach the AI. Try again.';
        }
      }).catch(function () {
        pending.classList.remove('is-pending');
        pending.classList.add('is-error');
        pending.textContent = 'Network error. Try again.';
      }).then(function () {
        if (!streaming) {
          chatBusy = false;
          chatSend.disabled = false;
          chatInput.focus();
        }
      });
    });
  }

  /* Chat persistence and copy-last-answer. */
  var chatLogEl = document.getElementById('chatLog');
  if (chatLogEl) {
    var CHAT_KEY = 'portfolioChatV1';
    function saveChat() {
      try {
        var clone = chatLogEl.cloneNode(true);
        Array.prototype.forEach.call(clone.querySelectorAll('.is-pending, .is-error'), function (n) { n.remove(); });
        window.sessionStorage.setItem(CHAT_KEY, clone.innerHTML);
      } catch (err) {}
    }
    try {
      var savedChat = window.sessionStorage.getItem(CHAT_KEY);
      if (savedChat) chatLogEl.innerHTML = savedChat;
    } catch (err) {}
    var chatCopyBtn = document.getElementById('chatCopy');
    if (chatCopyBtn) chatCopyBtn.addEventListener('click', function () {
      var answers = chatLogEl.querySelectorAll('.chat-msg-bot:not(.is-pending):not(.is-error)');
      var last = answers[answers.length - 1];
      if (!last || !navigator.clipboard) return;
      navigator.clipboard.writeText(last.textContent).then(function () {
        chatCopyBtn.classList.add('is-done');
        window.setTimeout(function () { chatCopyBtn.classList.remove('is-done'); }, 1200);
      }).catch(function () {});
    });
    new MutationObserver(saveChat).observe(chatLogEl, { childList: true, subtree: true, characterData: true });
  }

  /* Scrollspy. */
  var spySections = Array.prototype.slice.call(document.querySelectorAll('main section[id]'));
  var spyLinks = Array.prototype.slice.call(document.querySelectorAll('[data-scroll]'));
  function updateSpy() {
    var marker = window.scrollY + window.innerHeight * 0.35;
    var current = '';
    spySections.forEach(function (sec) { if (sec.offsetTop <= marker) current = sec.id; });
    spyLinks.forEach(function (link) {
      var on = link.getAttribute('data-scroll') === current;
      link.classList.toggle('is-active', on);
      if (on) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
    });
  }
  var spyTick = false;
  window.addEventListener('scroll', function () {
    if (spyTick) return;
    spyTick = true;
    window.requestAnimationFrame(function () { spyTick = false; updateSpy(); });
  }, { passive: true });
  updateSpy();

  /* Copy buttons. */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var value = btn.getAttribute('data-copy');
      var done = function () {
        var old = btn.textContent;
        btn.textContent = 'Copied';
        window.setTimeout(function () { btn.textContent = old; }, 1400);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(value).then(done).catch(function () {});
      } else {
        var field = document.createElement('textarea');
        field.value = value;
        document.body.appendChild(field);
        field.select();
        try { document.execCommand('copy'); done(); } catch (err) {}
        field.remove();
      }
    });
  });

  /* Command palette. */
  var palette = document.getElementById('palette');
  if (palette) {
    var paletteInput = document.getElementById('paletteInput');
    var paletteList = document.getElementById('paletteList');
    var paletteCommands = [
      { label: 'Go to Education', kind: 'Section', run: function () { scrollToId('education'); } },
      { label: 'Go to Experience', kind: 'Section', run: function () { scrollToId('experience'); } },
      { label: 'Go to Projects', kind: 'Section', run: function () { scrollToId('projects'); } },
      { label: 'Go to Skills', kind: 'Section', run: function () { scrollToId('skills'); } },
      { label: 'Go to Writing', kind: 'Section', run: function () { scrollToId('writing'); } },
      { label: 'Go to Contact form', kind: 'Section', run: function () { scrollToId('message'); } },
      { label: 'Get in touch', kind: 'Section', run: function () { scrollToId('engagement'); } },
      { label: 'Download resume', kind: 'Action', run: function () { window.open('/resume.pdf', '_blank'); } },
      { label: 'Open the chatbot', kind: 'Action', run: function () {
          var trigger = document.getElementById('contactTrigger');
          if (trigger) trigger.click();
          var open = document.getElementById('chatOpen');
          if (open) open.click();
        } },
      { label: 'Visit the old portfolio', kind: 'Action', run: function () {
          var tm = document.getElementById('timeMachine');
          window.location.href = tm ? tm.getAttribute('href') : '/old/';
        } },
      { label: 'Copy primary email', kind: 'Action', run: function () {
          if (navigator.clipboard) navigator.clipboard.writeText('contact.shivamdhamejani@gmail.com');
        } }
    ];
    var paletteSelected = 0, paletteVisible = [];
    function renderPalette() {
      var q = paletteInput.value.trim().toLowerCase();
      paletteVisible = paletteCommands.filter(function (c) { return !q || c.label.toLowerCase().indexOf(q) !== -1; });
      if (paletteSelected >= paletteVisible.length) paletteSelected = Math.max(paletteVisible.length - 1, 0);
      paletteList.innerHTML = '';
      if (!paletteVisible.length) {
        var empty = document.createElement('li');
        empty.className = 'is-empty';
        empty.textContent = 'No matching command';
        paletteList.appendChild(empty);
        return;
      }
      paletteVisible.forEach(function (cmd, i) {
        var li = document.createElement('li');
        if (i === paletteSelected) li.className = 'is-selected';
        var name = document.createElement('span');
        name.textContent = cmd.label;
        var kind = document.createElement('span');
        kind.className = 'palette-kind';
        kind.textContent = cmd.kind;
        li.appendChild(name);
        li.appendChild(kind);
        li.addEventListener('mouseenter', function () { paletteSelected = i; renderPalette(); });
        li.addEventListener('click', function () { runPalette(cmd); });
        paletteList.appendChild(li);
      });
    }
    function openPalette() {
      palette.hidden = false;
      paletteInput.value = '';
      paletteSelected = 0;
      renderPalette();
      paletteInput.focus();
    }
    function closePalette() { palette.hidden = true; }
    function runPalette(cmd) { closePalette(); if (cmd) cmd.run(); }
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (palette.hidden) openPalette(); else closePalette();
        return;
      }
      if (palette.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closePalette(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); paletteSelected = Math.min(paletteSelected + 1, paletteVisible.length - 1); renderPalette(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); paletteSelected = Math.max(paletteSelected - 1, 0); renderPalette(); }
      else if (e.key === 'Enter') { e.preventDefault(); runPalette(paletteVisible[paletteSelected]); }
    });
    paletteInput.addEventListener('input', function () { paletteSelected = 0; renderPalette(); });
    palette.addEventListener('mousedown', function (e) { if (e.target === palette) closePalette(); });
  }

  /* Contact form: live preview and delivery through the LAN proxy. */
  var form = document.getElementById('messageForm');
  if (form) {
    var pairs = [
      ['msgName', 'previewName', '[Your name]'],
      ['msgEmail', 'previewEmail', '[your@email.com]'],
      ['msgPhone', 'previewPhone', '[Optional]'],
      ['msgText', 'previewText', '[Your message will appear here as you type...]']
    ];
    pairs.forEach(function (pair) {
      var input = document.getElementById(pair[0]);
      var out = document.getElementById(pair[1]);
      if (!input || !out) return;
      input.addEventListener('input', function () {
        out.textContent = input.value || pair[2];
      });
    });

    var feedback = document.getElementById('formFeedback');
    var submit = document.getElementById('msgSubmit');
    var resetTimer = null;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      window.clearTimeout(resetTimer);
      var data = {
        name: form.elements['name'].value.trim(),
        email: form.elements['email'].value.trim(),
        phone: form.elements['phone'].value.trim(),
        message: form.elements['message'].value.trim()
      };
      feedback.textContent = '';
      feedback.classList.remove('is-error');
      if (!data.name || !data.email || !data.message) {
        feedback.textContent = 'Please add your name, email and message.';
        feedback.classList.add('is-error');
        return;
      }
      submit.disabled = true;
      var original = submit.innerHTML;
      submit.textContent = 'Sending...';
      var request;
      if (API_BASE === '') {
        request = fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
      } else {
        request = getPow(RELAY_BASE, '/pow-challenge').then(function (pow) {
          return fetch(RELAY_BASE + '/send-contact', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Pow-Challenge': pow.challenge,
              'X-Pow-Nonce': pow.nonce
            },
            body: JSON.stringify(data)
          });
        });
      }
      request.then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          return { ok: r.ok, body: j };
        });
      }).then(function (res) {
        if (res.ok && res.body.success) {
          feedback.textContent = "Sent. Your message is on it's way to Shivam";
          resetTimer = window.setTimeout(function () {
            form.reset();
            pairs.forEach(function (pair) {
              var out = document.getElementById(pair[1]);
              if (out) out.textContent = pair[2];
            });
          }, 4000);
        } else {
          feedback.textContent = res.body.error || 'Could not send. Please try again.';
          feedback.classList.add('is-error');
        }
      }).catch(function () {
        feedback.textContent = 'Network error. Please try again.';
        feedback.classList.add('is-error');
      }).then(function () {
        submit.disabled = false;
        submit.innerHTML = original;
      });
    });
  }
})();
