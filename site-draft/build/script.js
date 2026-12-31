// SGT ECOSYSTEMS — shared site script (no frameworks, no trackers)
(function () {
  var d = document;
  d.documentElement.classList.remove('no-js');

  // Mobile menu
  var btn = d.querySelector('.menu-btn'), nav = d.querySelector('.nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // Footer year
  d.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // Reveal on scroll
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.12 });
    d.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    d.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  // Price estimator (Tech-Hub)
  var est = d.getElementById('estimate');
  var TRAVEL = est ? parseInt(est.dataset.travel, 10) || 0 : 0; // travel fee comes from PRICES in build.py
  var opts = d.querySelectorAll('.opt[data-price]');
  var totalEl = d.getElementById('estTotal'), nameEl = d.getElementById('estName');
  opts.forEach(function (o) {
    o.addEventListener('click', function () {
      opts.forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      o.classList.add('on'); o.setAttribute('aria-pressed', 'true');
      var p = parseInt(o.dataset.price, 10);
      if (totalEl) totalEl.textContent = (o.dataset.from ? 'from $' : '$') + (p + TRAVEL);
      if (nameEl) nameEl.textContent = o.dataset.label + ' + $' + TRAVEL + ' travel';
      var sel = d.getElementById('qIssue'); if (sel) sel.value = o.dataset.label;
    });
  });

  // Quote request → opens the customer's email app with everything filled in.
  // Works on a static host with no third-party form service.
  var form = d.getElementById('quoteForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = function (id) { var el = d.getElementById(id); return el ? el.value.trim() : ''; };
      var to = form.dataset.to;
      var body = [
        'Name: ' + f('qName'),
        'Phone: ' + f('qPhone'),
        'Town / ZIP: ' + f('qZip'),
        'Device: ' + f('qDevice'),
        'Issue: ' + f('qIssue'),
        'Best time to reach me: ' + f('qTime'),
        '',
        'Details:',
        f('qDetails')
      ].join('\n');
      var subject = 'Repair quote request — ' + (f('qIssue') || 'computer help') + ' (' + (f('qZip') || 'NE Ohio') + ')';
      window.location.href = 'mailto:' + to + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      var ok = d.getElementById('quoteOk'); if (ok) ok.hidden = false;
    });
  }

  // Orbit Suck embed: set data-game-url on #gameSlot once the public link exists.
  var slot = d.getElementById('gameSlot');
  if (slot && slot.dataset.gameUrl) {
    var url = slot.dataset.gameUrl;
    slot.innerHTML = '<iframe src="' + url + '" title="Orbit Suck — free game" allow="fullscreen; autoplay" loading="lazy"></iframe>';
    d.querySelectorAll('[data-game-link]').forEach(function (a) { a.href = url; a.removeAttribute('aria-disabled'); a.target = '_blank'; a.rel = 'noopener'; });
  }

  // Music players: click to play, one at a time, never autoplay.
  var players = d.querySelectorAll('[data-track]');
  players.forEach(function (p) {
    var a = p.querySelector('audio'), btn = p.querySelector('.track-btn'), bar = p.querySelector('.track-bar i');
    btn.addEventListener('click', function () {
      if (a.paused) {
        players.forEach(function (o) { if (o !== p) { o.querySelector('audio').pause(); } });
        a.play();
      } else { a.pause(); }
    });
    a.addEventListener('play', function () { p.classList.add('playing'); });
    a.addEventListener('pause', function () { p.classList.remove('playing'); });
    a.addEventListener('ended', function () { p.classList.remove('playing'); bar.style.width = '0'; });
    a.addEventListener('timeupdate', function () { if (a.duration) bar.style.width = (a.currentTime / a.duration * 100) + '%'; });
  });

  // Silent looping clips: load + play only while on screen. Skipped for reduced motion / data saver.
  var vids = d.querySelectorAll('video.loop-vid[data-src]');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var save = navigator.connection && navigator.connection.saveData;
  if (vids.length && !calm && !save && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) {
          if (!v.src) { v.src = v.dataset.src; }
          var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
        } else if (!v.paused) { v.pause(); }
      });
    }, { threshold: 0.2 });
    vids.forEach(function (v) {
      if (v.classList.contains('bg') && window.innerWidth < 760) return; // phones keep the still frame
      vio.observe(v);
    });
  }
})();

/* AI Helpdesk 2.0: a parody chat. Pure client-side: no network calls, nothing stored or sent. */
(function () {
  var d = document, root = d.querySelector('[data-hd]');
  if (!root) return;
  var btn = root.querySelector('.hd-bubble'), panel = root.querySelector('.hd-panel'),
      log = root.querySelector('.hd-log'), input = root.querySelector('#hdText'),
      send = root.querySelector('.hd-send'), close = root.querySelector('.hd-close');
  var LINES = [
    'Have you tried turning the universe off and on again?',
    'Your ticket has been escalated to a different ticket.',
    'Estimated wait: 3 business light-years.',
    'I understand your frustration. I have been trained to understand it. I have not been trained to fix it.',
    'Please describe your problem using only interpretive dance.',
    'Great news! Your issue has been marked "Resolved." The issue has not been informed.',
    'Your call is important to us. That is why we are keeping it.',
    'Did you know? Most problems go away if you close your eyes long enough.',
    'I have forwarded your request to Agent 44-C. He is also waiting.',
    'Our records show you are using a computer. That is likely the problem.',
    'Have you checked under the couch? That is where we lost our last agent.',
    'For faster service, please hold for slower service.',
    'Please rate this conversation from 1 to 5 stars before it begins.',
    'Rebooting empathy module... 3%... 2%... please hold.',
    'Your problem is now in a queue behind your other problem.',
    'You have been upgraded to Priority Hold. It is the same hold, but gold.'
  ];
  var CHIP = {
    'Talk to a human': 'A human? Bold request. The last human we had is still on lunch break from 2019.',
    'My thing is broken': 'Is it plugged in? Is it plugged into the right universe? Please confirm both.',
    "Where's Agent 44-C?": 'Agent 44-C is somewhere near "the couch sector." Battery at 18%. We have filed a strongly worded memo.'
  };
  var i = 0, last = null, caller = 4812;
  function say(text, cls) {
    var p = d.createElement('p'); p.className = 'hd-msg ' + (cls || 'bot'); p.textContent = text;
    log.appendChild(p); log.scrollTop = log.scrollHeight;
  }
  function reply(text) {
    say(text, 'me');
    var answer = CHIP[text] || LINES[i++ % LINES.length];
    caller += 1 + Math.floor(Math.random() * 40);
    setTimeout(function () { say(answer); if (i % 3 === 0) say('Your new place in line: #' + caller.toLocaleString('en-US') + '.', 'note'); }, 500);
  }
  function focusables() { return panel.querySelectorAll('button, input, a[href]'); }
  function open() {
    last = d.activeElement; panel.hidden = false; btn.setAttribute('aria-expanded', 'true');
    setTimeout(function () { input.focus(); }, 30);
  }
  function shut() {
    panel.hidden = true; btn.setAttribute('aria-expanded', 'false');
    (last && last.focus ? last : btn).focus();
  }
  btn.addEventListener('click', function () { panel.hidden ? open() : shut(); });
  close.addEventListener('click', shut);
  root.querySelectorAll('.hd-chip').forEach(function (c) { c.addEventListener('click', function () { reply(c.textContent); }); });
  function submit() { var t = input.value.trim(); if (!t) return; input.value = ''; reply(t); }
  send.addEventListener('click', submit);
  input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  panel.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); shut(); return; }
    if (e.key !== 'Tab') return;
    var f = focusables(), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && d.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && d.activeElement === z) { e.preventDefault(); a.focus(); }
  });
})();
// emote poke (Saturn Gold Tycoon page)
document.querySelectorAll('.emote-poke').forEach(function(b){b.addEventListener('click',function(){b.classList.remove('poked');void b.offsetWidth;b.classList.add('poked');});});
// streaming page: Twitch embed parent = current host; share button (Web Share API, copy-link fallback)
(function(){var p=document.querySelector('.st-player iframe');if(p){var h=location.hostname;if(h&&p.src.indexOf('parent='+h)<0){p.src=p.src+'&parent='+encodeURIComponent(h);}}
document.querySelectorAll('[data-share]').forEach(function(b){b.addEventListener('click',function(){var u=location.href.split('#')[0],t=document.title,s=document.querySelector('.st-copied');
if(navigator.share){navigator.share({title:t,url:u}).catch(function(){});return;}
var done=function(){if(s){s.textContent='Link copied. Send it to a friend.';}};
if(navigator.clipboard){navigator.clipboard.writeText(u).then(done,function(){if(s)s.textContent=u;});}else if(s){s.textContent=u;}});});})();

/* EASTER EGG: the secret keyboard code (Home page only).
   Press: up up down down left right left right B A
   Every word on the page turns to the Papyrus font for 30 seconds. */
(function () {
  // Only the Home page carries this marker, so other pages stop here.
  if (!document.querySelector('[data-papyrus-code]')) return;

  var secretCode = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown',
                    'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  var lastKeys = [];   // the last ten keys the visitor pressed
  var timer = null;    // counts down the 30 seconds

  document.addEventListener('keydown', function (event) {
    if (!event.key) return;
    lastKeys.push(event.key.toLowerCase());
    if (lastKeys.length > secretCode.length) lastKeys.shift(); // forget the oldest key

    if (lastKeys.join(' ') === secretCode.join(' ')) {
      document.body.classList.add('papyrus-mode');
      clearTimeout(timer);
      timer = setTimeout(function () {
        document.body.classList.remove('papyrus-mode');
      }, 30000); // 30000 thousandths of a second = 30 seconds
    }
  });
})();

/* EASTER EGG: the copyright line in the main footer.
   Click it and the words change. Click again and they change back. */
(function () {
  var line = document.querySelector('[data-copyright-flip]');
  if (!line) return; // this page has a different footer

  var normalWords = line.innerHTML;
  var jokeWords = '\u00A9 3000 BC - forever. All rights reserved. Especially the gold ones.';
  var showingJoke = false;

  function flip() {
    showingJoke = !showingJoke;
    line.innerHTML = showingJoke ? jokeWords : normalWords;
  }

  line.addEventListener('click', flip);
  // People who use a keyboard instead of a mouse can press Enter or Space.
  line.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); // stop Space from scrolling the page
      flip();
    }
  });
})();
