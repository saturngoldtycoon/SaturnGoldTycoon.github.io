// =====================================================================
// SGT ECOSYSTEMS — the one script every page shares
// =====================================================================
// Each feature is one function. It looks for its own part of the page and
// quietly does nothing if that part isn't there. The list at the bottom
// turns them all on. No trackers, and nothing here saves or sends anything
// by itself.

const find = (selector, inside = document) => inside.querySelector(selector);
const findAll = (selector, inside = document) => [...inside.querySelectorAll(selector)];

// ----- MENU BUTTON (phones) -----
function setUpMenu() {
  const button = find('.menu-btn'), menu = find('.nav');
  if (!button || !menu) return;
  const show = (isOpen) => {
    menu.classList.toggle('open', isOpen);
    button.setAttribute('aria-expanded', isOpen);
  };
  button.addEventListener('click', () => show(!menu.classList.contains('open')));
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape') show(false); });
}

// ----- THE YEAR in the footer -----
function setUpYear() {
  findAll('[data-year]').forEach((spot) => { spot.textContent = new Date().getFullYear(); });
}

// ----- FADE IN as you scroll -----
function setUpFadeIn() {
  const parts = findAll('.reveal');
  if (!('IntersectionObserver' in window)) return parts.forEach((part) => part.classList.add('in'));
  const watcher = new IntersectionObserver((sightings) => {
    sightings.filter((sighting) => sighting.isIntersecting).forEach(({ target }) => {
      target.classList.add('in');
      watcher.unobserve(target);
    });
  }, { threshold: 0.05 });
  parts.forEach((part) => watcher.observe(part));
}

// ----- PRICE ESTIMATE (Tech-Hub) -----
// Remembers the problem you picked and takes it to the booking page.
function setUpEstimate() {
  const box = find('#estimate');
  if (!box) return;
  const travelFee = Number(box.dataset.travel), choices = findAll('.opt[data-price]', box);
  const bookingLink = find('a[href^="book.html"]', box);
  choices.forEach((choice) => choice.addEventListener('click', () => {
    choices.forEach((other) => {
      other.classList.toggle('on', other === choice);
      other.setAttribute('aria-pressed', other === choice);
    });
    const { price, label, from } = choice.dataset;
    find('#estTotal').textContent = (from ? 'from $' : '$') + (Number(price) + travelFee);
    find('#estName').textContent = `${label} + $${travelFee} travel`;
    bookingLink.href = 'book.html?issue=' + encodeURIComponent(label);
  }));
}

// ----- FREE QUOTE FORM (Tech-Hub) -----
// This site has no server, so the form writes the message and hands it to
// the customer's own email app or text messages. They press send there.
function setUpQuoteForm() {
  const form = find('#quoteForm');
  if (!form) return;
  const box = (name) => find('#q' + name, form), answer = (name) => box(name).value.trim();
  const note = find('#quoteNote', form), afterwards = find('#quoteOk', form);

  // Came from the price estimate? Then we already know what is wrong.
  const issue = new URLSearchParams(location.search).get('issue');
  if ([...box('Issue').options].some((option) => option.value === issue)) box('Issue').value = issue;

  const message = () => [
    'Name: ' + answer('Name'),
    'Phone: ' + answer('Phone'),
    'Town / ZIP: ' + answer('Zip'),
    'Device: ' + answer('Device'),
    'Issue: ' + answer('Issue'),
    'Best time to reach me: ' + answer('Time'),
    '',
    answer('Details'),
  ].join('\n').trim();

  // We can't call back without a name and a number.
  function isReady() {
    const phoneDigits = answer('Phone').replace(/\D/g, '');
    const missing = !answer('Name') ? ['Name', 'Please add your name.']
      : phoneDigits.length < 10 ? ['Phone', 'Please add a phone number with the area code.'] : null;
    ['Name', 'Phone'].forEach((name) => box(name).setAttribute('aria-invalid', missing?.[0] === name));
    note.textContent = missing ? missing[1] : '';
    note.hidden = !missing;
    if (missing) box(missing[0]).focus();
    return !missing;
  }

  function handOver(address) {
    if (!isReady()) return;
    location.href = address;
    afterwards.hidden = false;
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const subject = `Repair quote request: ${answer('Issue')} (${answer('Zip') || 'NE Ohio'})`;
    handOver(`mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message())}`);
  });
  find('#quoteText', form).addEventListener('click', () => handOver(`sms:${form.dataset.phone}?&body=${encodeURIComponent('Repair quote request\n' + message())}`));
}

// ----- MUSIC: press play, one song at a time, never by itself -----
function setUpMusic() {
  const songs = findAll('[data-track]').map((card) => ({ card, audio: find('audio', card), button: find('.track-btn', card), bar: find('.track-bar i', card) }));
  songs.forEach(({ card, audio, button, bar }) => {
    button.addEventListener('click', () => {
      if (!audio.paused) return audio.pause();
      songs.forEach((other) => { if (other.audio !== audio) other.audio.pause(); });
      audio.play().catch(() => {}); // the phone said no. Pressing again tries again.
    });
    audio.addEventListener('play', () => card.classList.add('playing'));
    audio.addEventListener('pause', () => card.classList.remove('playing'));
    audio.addEventListener('ended', () => { card.classList.remove('playing'); bar.style.width = '0'; });
    audio.addEventListener('timeupdate', () => { if (audio.duration) bar.style.width = (audio.currentTime / audio.duration) * 100 + '%'; });
  });
}

// ----- SHARE BUTTON (Saturn Gold Tycoon page) -----
function setUpShare() {
  const tell = (words) => { const spot = find('.st-copied'); if (spot) spot.textContent = words; };
  findAll('[data-share]').forEach((button) => button.addEventListener('click', async () => {
    const link = location.href.split('#')[0];
    if (navigator.share) return navigator.share({ title: document.title, url: link }).catch(() => {}); // they changed their mind
    try {
      await navigator.clipboard.writeText(link);
      tell('Link copied. Send it to a friend.');
    } catch {
      tell(link); // can't copy here, so show it instead
    }
  }));
}

// ----- AI HELPDESK 2.0: a joke chat. It never contacts anybody. -----
const HELPDESK_ANSWERS = [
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
  'You have been upgraded to Priority Hold. It is the same hold, but gold.',
];
const HELPDESK_BUTTON_ANSWERS = {
  'Talk to a human': 'A human? Bold request. The last human we had is still on lunch break from 2019.',
  'My thing is broken': 'Is it plugged in? Is it plugged into the right universe? Please confirm both.',
  "Where's Agent 44-C?": 'Agent 44-C is somewhere near "the couch sector." Battery at 18%. We have filed a strongly worded memo.',
};
// Everybody starts at number 4,812. You can only move one way.
let placeInLine = 4812;
function moveBackInLine(places) {
  placeInLine += places;
  return placeInLine.toLocaleString('en-US');
}
function setUpHelpdesk() {
  const desk = find('[data-hd]');
  if (!desk) return;
  const bubble = find('.hd-bubble', desk), panel = find('.hd-panel', desk), chat = find('.hd-log', desk), typing = find('#hdText', desk);
  let replies = 0;

  function say(words, who = 'bot') {
    const line = document.createElement('p');
    line.className = 'hd-msg ' + who;
    line.textContent = words;
    chat.append(line);
    chat.scrollTop = chat.scrollHeight;
  }
  function answer(question) {
    if (!question) return;
    say(question, 'me');
    const words = HELPDESK_BUTTON_ANSWERS[question] ?? HELPDESK_ANSWERS[replies % HELPDESK_ANSWERS.length];
    replies++;
    const newPlace = moveBackInLine(1 + Math.floor(Math.random() * 40));
    setTimeout(() => {
      say(words);
      if (replies % 3 === 0) say(`Your new place in line: #${newPlace}.`, 'note');
    }, 500);
  }
  function sendTyped() { answer(typing.value.trim()); typing.value = ''; }
  function show(isOpen) {
    panel.hidden = !isOpen;
    bubble.setAttribute('aria-expanded', isOpen);
    (isOpen ? typing : bubble).focus();
  }

  bubble.addEventListener('click', () => show(panel.hidden));
  // Any other button on the page can open the chat too (the Acting page has one).
  findAll('[data-open-helpdesk]').forEach((button) => button.addEventListener('click', () => show(true)));
  find('.hd-close', desk).addEventListener('click', () => show(false));
  find('.hd-send', desk).addEventListener('click', sendTyped);
  typing.addEventListener('keydown', (event) => { if (event.key === 'Enter') { event.preventDefault(); sendTyped(); } });
  findAll('.hd-chip', desk).forEach((chip) => chip.addEventListener('click', () => answer(chip.textContent.trim())));
  // Keyboard: Escape closes it, and Tab stays inside while it is open.
  panel.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') return show(false);
    if (event.key !== 'Tab') return;
    const stops = findAll('button, input, a[href]', panel), first = stops[0], last = stops.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  });
}

// ----- AI HELPDESK PAGE: the queue board and the survey -----
function setUpQueueBoard() {
  const board = find('[data-queue]');
  if (!board) return;
  const place = find('[data-queue-place]', board), skip = find('[data-queue-skip]', board);
  const replies = ['Skip it again', 'It moved. Try again', 'So close', 'We admire you', 'Skip the line'];
  let presses = 0;
  skip.addEventListener('click', () => {
    place.textContent = moveBackInLine(1000);
    skip.textContent = replies[presses++ % replies.length];
  });
}
function setUpSurvey() {
  const survey = find('[data-survey]');
  if (!survey) return;
  const stars = findAll('.desk-stars button', survey), thanks = find('[data-survey-thanks]', survey);
  stars.forEach((star, i) => star.addEventListener('click', () => {
    stars.forEach((one) => one.classList.add('on')); // whatever you pick, you picked five
    thanks.textContent = i === 4 ? 'Five stars. We knew it.' : `You picked ${i + 1}. We rounded up to five.`;
  }));
}

// ----- EASTER EGG: the secret keyboard code (Home page only) -----
// Press: up up down down left right left right B A
// Every word on the page turns to the Papyrus font for 30 seconds.
// (Gamers call this "the Konami code".)
// Phones have no arrow keys, so there you tap the big gold logo five times.
function setUpSecretCode() {
  if (!find('[data-papyrus-code]')) return; // only the Home page has this marker
  const secretCode = 'arrowup arrowup arrowdown arrowdown arrowleft arrowright arrowleft arrowright b a';
  let lastKeys = [], timer, taps = 0, lastTap = 0;
  const turnPapyrus = () => {
    document.body.classList.add('papyrus-mode');
    clearTimeout(timer);
    timer = setTimeout(() => document.body.classList.remove('papyrus-mode'), 30000); // 30 seconds
  };
  find('[data-secret-taps]')?.addEventListener('click', () => {
    taps = Date.now() - lastTap < 900 ? taps + 1 : 1; // a slow tap starts the count over
    lastTap = Date.now();
    if (taps >= 5) turnPapyrus();
  });
  document.addEventListener('keydown', (event) => {
    if (!event.key) return;
    lastKeys = [...lastKeys, event.key.toLowerCase()].slice(-10); // remember only the last ten keys
    if (lastKeys.join(' ') === secretCode) turnPapyrus();
  });
}

// ----- EASTER EGG: the "Font complaints (1)" link in the main footer -----
// It is hidden almost all the time, so finding it is a surprise.
function setUpRareEgg() {
  const egg = find('[data-rare-egg]');
  const ONE_VISIT_IN = 3; // a bigger number makes it harder to find
  if (egg) egg.hidden = Math.random() >= 1 / ONE_VISIT_IN;
}

// ----- EASTER EGG: the copyright line in the main footer -----
// Click it and the words change. Click again and they change back.
function setUpCopyrightFlip() {
  const line = find('[data-copyright-flip]');
  if (!line) return;
  const normalWords = line.innerHTML;
  const jokeWords = '\u00A9 3000 BC - forever. All rights reserved. Especially the gold ones.';
  let showingJoke = false;
  const flip = () => {
    showingJoke = !showingJoke;
    line.innerHTML = showingJoke ? jokeWords : normalWords;
  };
  line.addEventListener('click', flip);
  // People who use a keyboard can press Enter or Space.
  line.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault(); // stops Space from scrolling the page
    flip();
  });
}

// ----- EASTER EGG: the loud pop-up ad (Tech-Hub front page only) -----
// Loud, but polite: it waits until the visitor has looked around, closes by
// itself, and then leaves that visitor alone for 30 days.
function setUpPapyrusPopUp() {
  const ad = find('#papyrusPopUp');
  if (!ad || !ad.showModal) return; // very old browsers just skip the joke
  const WAIT_SECONDS = 20, QUIET_DAYS = 30, COUNTDOWN = 15;
  const oneDay = 24 * 60 * 60 * 1000;

  // The browser remembers when this visitor last saw the ad.
  function sawItLately() {
    try { return Date.now() - Number(localStorage.getItem('sawPopAd')) < QUIET_DAYS * oneDay; }
    catch { return true; } // the browser won't let us remember, so don't risk nagging
  }
  function rememberIt() { try { localStorage.setItem('sawPopAd', Date.now()); } catch { /* nothing to do */ } }

  let clock;
  function open() {
    // Never interrupt someone who is typing or already using the joke chat.
    const busy = document.activeElement?.matches('input, textarea, select') || !find('.hd-panel')?.hidden;
    if (busy) return setTimeout(open, 10000);
    rememberIt();
    ad.showModal();
    const number = find('[data-pop-ad-seconds]', ad);
    let seconds = COUNTDOWN;
    number.textContent = seconds;
    clock = setInterval(() => {
      seconds -= 1;
      number.textContent = Math.max(seconds, 0);
      if (seconds === 0) find('.pop-ad-clock', ad).textContent = 'Offer expired. You are free to go.';
      if (seconds < -2) ad.close(); // it leaves on its own
    }, 1000);
  }
  findAll('[data-close-pop-ad]', ad).forEach((button) => button.addEventListener('click', () => ad.close()));
  ad.addEventListener('click', (event) => { if (event.target === ad) ad.close(); }); // tapped outside the box
  ad.addEventListener('close', () => clearInterval(clock));
  if (!sawItLately()) setTimeout(open, WAIT_SECONDS * 1000);
}

// ----- TURN EVERYTHING ON -----
document.documentElement.classList.remove('no-js');
[setUpMenu, setUpYear, setUpFadeIn, setUpEstimate, setUpQuoteForm, setUpMusic, setUpShare, setUpHelpdesk,
  setUpQueueBoard, setUpSurvey,
  setUpSecretCode, setUpRareEgg, setUpCopyrightFlip, setUpPapyrusPopUp].forEach((setUp) => setUp());
