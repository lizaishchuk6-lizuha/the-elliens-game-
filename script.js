(() => {
  'use strict';

  const TOTAL = 11;
  const POINTS = { 1: 100, 2: 75, 5: 50, 10: 25 };
  const $ = (id) => document.getElementById(id);
  let order = [], index = 0, score = 0, correct = 0, wrong = 0;
  let attempts = 0, chosenPoints = 0, answered = false, outcomes = [];
  let clipTimer = null, advanceTimer = null;
  let audio;

  function normalize(value) {
    return String(value ?? '').toLocaleLowerCase('uk-UA').normalize('NFC').replace(/[\s\u00a0]+/g, '').trim();
  }

  function shuffle(items) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function stopAudio() {
    clearTimeout(clipTimer);
    if (audio) {
      audio.pause();
      try { audio.currentTime = 0; } catch (_) {}
    }
  }

  function start() {
    if (!audio) audio = $('audio');
    const tracks = window.TRACKS;
    if (!Array.isArray(tracks) || tracks.length !== TOTAL) {
      alert('Не вдалося завантажити список із 11 пісень. Онови сторінку й спробуй ще раз.');
      return;
    }
    clearTimeout(advanceTimer);
    stopAudio();
    order = shuffle(tracks);
    index = 0; score = 0; correct = 0; wrong = 0; outcomes = [];
    $('score').textContent = '0';
    $('result').classList.add('hidden');
    $('top').classList.add('hidden');
    $('game').classList.remove('hidden');
    loadTrack();
    window.scrollTo(0, 0);
  }

  function loadTrack() {
    attempts = 0; chosenPoints = 0; answered = false;
    document.querySelectorAll('.play-buttons button').forEach((button) => {
      button.disabled = false;
      button.style.opacity = '1';
    });
    $('answer').value = '';
    $('attempts').textContent = 'СПРОБИ: 0 / 3';
    $('feedback').textContent = 'ВВЕДИ НАЗВУ ТРЕКУ';
    $('feedback').style.color = '';
    $('question').textContent = `ПИТАННЯ ${String(index + 1).padStart(2, '0')} / ${TOTAL}`;
    $('percent').textContent = `${Math.round((index + 1) / TOTAL * 100)}%`;
    $('progressFill').style.width = `${(index + 1) / TOTAL * 100}%`;
    $('trackNo').textContent = `TRACK ${String(index + 1).padStart(2, '0')}`;
    $('playStatus').textContent = 'ОБЕРИ ТРИВАЛІСТЬ ФРАГМЕНТА';
    stopAudio();
    audio.src = new URL(order[index].file, document.baseURI).href;
    // Завантаження відбувається асинхронно й не блокує інтерфейс.
    audio.load();
  }

  async function play(seconds, button) {
    if (answered || !button || button.disabled) return;
    button.disabled = true;
    button.style.opacity = '.45';
    stopAudio();
    chosenPoints = chosenPoints === 0 ? POINTS[seconds] : Math.min(chosenPoints, POINTS[seconds]);
    $('playStatus').textContent = `ВІДТВОРЕННЯ ${seconds} СЕК. · ${POINTS[seconds]} БАЛІВ`;
    try {
      await audio.play();
      clipTimer = setTimeout(() => {
        audio.pause();
        $('playStatus').textContent = `ФРАГМЕНТ ${seconds} СЕК. ПРОСЛУХАНО`;
      }, seconds * 1000);
    } catch (error) {
      $('playStatus').textContent = 'НЕ ВДАЛОСЯ ВІДТВОРИТИ АУДІО. НАТИСНИ ЩЕ РАЗ.';
      button.disabled = false;
      button.style.opacity = '1';
      chosenPoints = 0;
    }
  }

  function check(event) {
    event.preventDefault();
    if (answered) return;
    const value = normalize($('answer').value);
    if (!value) { $('feedback').textContent = 'ВВЕДИ НАЗВУ ПІСНІ'; return; }
    if (chosenPoints === 0) { $('feedback').textContent = 'СПОЧАТКУ ПРОСЛУХАЙ ФРАГМЕНТ'; return; }
    attempts++;
    $('attempts').textContent = `СПРОБИ: ${attempts} / 3`;
    if (value === normalize(order[index].title)) {
      answered = true; correct++; outcomes.push(true);
      score += chosenPoints; $('score').textContent = score;
      $('feedback').textContent = `ПРАВИЛЬНО! +${chosenPoints} БАЛІВ`;
      $('feedback').style.color = '#71d68a';
      stopAudio();
      advanceTimer = setTimeout(next, 900);
    } else if (attempts >= 3) {
      answered = true; wrong++; outcomes.push(false);
      $('feedback').textContent = `НЕ ВГАДАНО · ${order[index].title}`;
      $('feedback').style.color = '#ff6a58';
      stopAudio();
      advanceTimer = setTimeout(next, 1500);
    } else {
      $('feedback').textContent = 'НЕПРАВИЛЬНО — СПРОБУЙ ЩЕ';
      $('feedback').style.color = '#ff7658';
      $('answer').select();
    }
  }

  function next() {
    index++;
    if (index >= TOTAL) finish();
    else loadTrack();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[char]));
  }

  function finish() {
    stopAudio();
    $('game').classList.add('hidden');
    $('result').classList.remove('hidden');
    $('finalScore').textContent = score;
    $('correctCount').textContent = correct;
    $('wrongCount').textContent = wrong;
    $('accuracy').textContent = Math.round(correct / TOTAL * 100) + '%';
    $('answerList').innerHTML = order.map((track, i) =>
      `<li><span>${String(i + 1).padStart(2, '0')}. ${escapeHtml(track.title)}</span><span>${outcomes[i] ? '✓' : '—'}</span></li>`
    ).join('');
    window.scrollTo(0, 0);
  }

  window.startGame = start;

  function init() {
    audio = $('audio');
    // Start is wired directly on the button for a reliable mobile tap.
    $('restartBtn').addEventListener('click', () => {
      clearTimeout(advanceTimer);
      stopAudio();
      $('result').classList.add('hidden');
      $('top').classList.remove('hidden');
      $('game').classList.add('hidden');
      window.scrollTo(0, 0);
    });
    $('answerForm').addEventListener('submit', check);
    document.querySelectorAll('.play-buttons button').forEach((button) => {
      button.addEventListener('click', () => play(Number(button.dataset.seconds), button));
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();