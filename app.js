(function () {
  'use strict';

  var SAMPLE_NAMES = [
    'Aisha Khan', 'Omar Al-Mansoori', 'Sara Ahmed', 'Yusuf Ali',
    'Fatima Hassan', 'Khalid Saleh', 'Mariam Ibrahim', 'Noor Mahmoud',
    'Ahmed Farooq', 'Layla Al-Harbi', 'Zainab Yusuf', 'Hamad Al-Kuwari',
    'Reem Abdullah', 'Faisal Nasser', 'Hana Rashid', 'Bilal Karim',
    'Dana Al-Ansari', 'Tarek Mostafa', 'Lina Saeed', 'Mohammed Aziz'
  ];
  var STORAGE_KEY = 'helpy-giveaway-roulette-names-v1';
  var stage = document.querySelector('.stage');
  var machine = document.querySelector('.machine');
  var reelWindow = document.getElementById('reelWindow');
  var reelTrack = document.getElementById('reelTrack');
  var winnerAnnouncement = document.getElementById('winnerAnnouncement');
  var namesDialog = document.getElementById('namesDialog');
  var namesInput = document.getElementById('namesInput');
  var nameCount = document.getElementById('nameCount');
  var dialogError = document.getElementById('dialogError');
  var canvas = document.getElementById('confetti');
  var context = canvas.getContext('2d');
  var names = loadSavedNames();
  var currentNameIndex = 0;
  var currentIndex = 0;
  var currentFloatIndex = 0;
  var nearestElement = null;
  var rowHeight = 92;
  var spinning = false;
  var hasWinner = false;
  var confettiFrame = 0;

  function loadSavedNames() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (Array.isArray(saved) && saved.length >= 2 && saved.every(function (name) {
        return typeof name === 'string' && name.trim() && name.length <= 50;
      })) return saved;
    } catch (error) {}
    return SAMPLE_NAMES.slice();
  }

  function randomIndex(length) {
    if (!window.crypto || !window.crypto.getRandomValues) return Math.floor(Math.random() * length);
    var source = new Uint32Array(1);
    var limit = Math.floor(4294967296 / length) * length;
    do { window.crypto.getRandomValues(source); } while (source[0] >= limit);
    return source[0] % length;
  }

  function setRowHeight() {
    rowHeight = Math.min(102, Math.max(54, stage.getBoundingClientRect().height * 0.087));
    stage.style.setProperty('--row-h', rowHeight + 'px');
    positionAt(currentFloatIndex);
  }

  function buildReel() {
    var fragment = document.createDocumentFragment();
    for (var cycle = 0; cycle < 8; cycle += 1) {
      names.forEach(function (name) {
        var item = document.createElement('div');
        item.className = 'reel-item';
        item.textContent = name;
        fragment.appendChild(item);
      });
    }
    reelTrack.replaceChildren(fragment);
    currentIndex = names.length * 2 + currentNameIndex;
    currentFloatIndex = currentIndex;
    nearestElement = null;
    setRowHeight();
  }

  function positionAt(index) {
    currentFloatIndex = index;
    var center = reelWindow.clientHeight / 2;
    var y = center - (index + 0.5) * rowHeight;
    reelTrack.style.transform = 'translate3d(0,' + y + 'px,0)';
    var nearest = reelTrack.children[Math.round(index)];
    if (nearest !== nearestElement) {
      if (nearestElement) nearestElement.classList.remove('nearest');
      if (nearest) nearest.classList.add('nearest');
      nearestElement = nearest || null;
    }
  }

  function easeSpin(t) {
    if (t < 0.12) return 0.08 * Math.pow(t / 0.12, 2);
    if (t < 0.60) return 0.08 + 0.72 * ((t - 0.12) / 0.48);
    var remaining = 1 - (t - 0.60) / 0.40;
    return 0.80 + 0.20 * (1 - remaining * remaining * remaining);
  }

  function spin() {
    if (spinning || names.length < 2) return;
    cancelAnimationFrame(confettiFrame);
    context.clearRect(0, 0, canvas.width, canvas.height);
    spinning = true;
    hasWinner = false;
    winnerAnnouncement.textContent = 'Spinning the names';
    machine.classList.add('spinning');

    currentIndex = names.length * 2 + currentNameIndex;
    positionAt(currentIndex);
    var winner = randomIndex(names.length);
    var distance = names.length * 4 + (winner - currentNameIndex + names.length) % names.length;
    var targetIndex = currentIndex + distance;
    var startTime = null;
    var duration = 7400;

    function frame(time) {
      if (startTime === null) startTime = time;
      var progress = Math.min(1, (time - startTime) / duration);
      positionAt(currentIndex + distance * easeSpin(progress));
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        currentNameIndex = winner;
        currentIndex = targetIndex;
        positionAt(targetIndex);
        spinning = false;
        hasWinner = true;
        machine.classList.remove('spinning');
        winnerAnnouncement.textContent = 'Today’s giveaway winner: ' + names[winner];
        launchConfetti();
      }
    }
    requestAnimationFrame(frame);
  }

  function launchConfetti() {
    if (!context) return;
    var scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(stage.clientWidth * scale);
    canvas.height = Math.round(stage.clientHeight * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    var colors = ['#ffffff', '#c7efff', '#ff9b26', '#ffe0a4', '#74c5ff'];
    var pieces = Array.from({ length: 150 }, function () {
      return {
        x: Math.random() * stage.clientWidth,
        y: -Math.random() * stage.clientHeight * 0.7,
        velocity: 2.2 + Math.random() * 4.4,
        drift: (Math.random() - 0.5) * 2.6,
        width: 5 + Math.random() * 9,
        height: 4 + Math.random() * 8,
        rotation: Math.random() * Math.PI,
        turn: (Math.random() - 0.5) * 0.1,
        color: colors[Math.floor(Math.random() * colors.length)]
      };
    });
    var started = performance.now();
    function draw(now) {
      context.clearRect(0, 0, stage.clientWidth, stage.clientHeight);
      var fade = Math.min(1, Math.max(0, (4500 - (now - started)) / 800));
      context.globalAlpha = fade;
      pieces.forEach(function (piece) {
        piece.x += piece.drift;
        piece.y += piece.velocity;
        piece.rotation += piece.turn;
        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.rotation);
        context.fillStyle = piece.color;
        context.fillRect(-piece.width / 2, -piece.height / 2, piece.width, piece.height);
        context.restore();
      });
      if (now - started < 4500) confettiFrame = requestAnimationFrame(draw);
      else context.clearRect(0, 0, stage.clientWidth, stage.clientHeight);
    }
    confettiFrame = requestAnimationFrame(draw);
  }

  function updateCount() {
    var count = namesInput.value.split(/\r?\n/).map(function (name) { return name.trim(); }).filter(Boolean).length;
    nameCount.textContent = count + (count === 1 ? ' name' : ' names');
    dialogError.textContent = '';
  }

  function openEditor() {
    if (spinning) return;
    namesInput.value = names.join('\n');
    updateCount();
    namesDialog.showModal();
    namesInput.focus();
  }

  function saveNames() {
    var updated = namesInput.value.split(/\r?\n/).map(function (name) { return name.trim(); }).filter(Boolean);
    if (updated.length < 2 || updated.length > 200) {
      dialogError.textContent = 'Use between 2 and 200 names.';
      return;
    }
    if (updated.some(function (name) { return name.length > 50; })) {
      dialogError.textContent = 'Keep each name under 50 characters.';
      return;
    }
    if (new Set(updated.map(function (name) { return name.toLocaleLowerCase(); })).size !== updated.length) {
      dialogError.textContent = 'Each name should appear only once.';
      return;
    }
    names = updated;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(names)); } catch (error) {}
    currentNameIndex = 0;
    hasWinner = false;
    winnerAnnouncement.textContent = '';
    buildReel();
    namesDialog.close();
  }

  reelWindow.addEventListener('click', spin);
  document.getElementById('saveNames').addEventListener('click', saveNames);
  document.getElementById('resetNames').addEventListener('click', function () {
    namesInput.value = SAMPLE_NAMES.join('\n');
    updateCount();
  });
  namesInput.addEventListener('input', updateCount);
  document.addEventListener('keydown', function (event) {
    if (namesDialog.open || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
    if (event.code === 'Space') { event.preventDefault(); spin(); }
    if (event.key.toLowerCase() === 'e') openEditor();
    if (event.key.toLowerCase() === 'f' && stage.requestFullscreen) {
      if (document.fullscreenElement) document.exitFullscreen();
      else stage.requestFullscreen();
    }
  });
  window.addEventListener('resize', setRowHeight);
  buildReel();
})();
