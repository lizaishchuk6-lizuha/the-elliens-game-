const TOTAL = 11;
const MAX_SCORE = 1100;
const POINTS = { 1: 100, 2: 75, 5: 50, 10: 25 };
let order = [], index = 0, score = 0, correct = 0, wrong = 0;
let attempts = 0, chosenPoints = 0, answered = false, outcomes = [];
let clipTimer = null;

const $ = id => document.getElementById(id);
const audio = $('audio');

function normalize(value) {
  return String(value).toLocaleLowerCase('uk-UA').normalize('NFC').replace(/[\\s\\u00a0]+/g, '').trim();
}
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
function start() {
  if (!Array.isArray(window.TRACKS) || window.TRACKS.length !== TOTAL) {
    $('feedback').textContent = 'НЕ ВДАЛОСЯ ЗАВАНТАЖИТИ СПИСОК ПІСЕНЬ';
    return;
  }
  order = shuffle(window.TRACKS);
  index = 0; score = 0; correct = 0; wrong = 0; outcomes = [];
  $('score').textContent = '0';
  $('result').classList.add('hidden');
  $('top').classList.add('hidden');
  $('game').classList.remove('hidden');
  loadTrack();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function loadTrack() {
  attempts = 0; chosenPoints = 0; answered = false;
  document.querySelectorAll('.play-buttons button').forEach(button => {
    button.disabled = false; button.style.opacity = '1';
  });
  $('answer').value = '';
  $('attempts').textContent = 'СПРОБИ: 0 / 3';
  $('feedback').textContent = 'ВВЕДИ НАЗВУ ТРЕКУ';
  $('feedback').style.color = '';
  $('question').textContent = `ПИТАННЯ ${String(index + 1).padStart(2, '0')} / ${TOTAL}`;
  $('percent').textContent = `${Math.round((index + 1) / TOTAL * 100)}%`;
  $('progressFill').style.width = `${(index + 1) / TOTAL * 100}%`;
  $('trackNo').textContent = `TRACK ${String(index + 1).padStart(2, '0')}`;
  $('playStatus').textContent = '1 SECOND READY TO PLAY';
  clearTimeout(clipTimer);
  audio.pause(); audio.currentTime = 0;
  audio.src = order[index].file;
  audio.load();
}
function play(seconds) {
  if (answered) return;
  const button = document.querySelector(`[data-seconds="${seconds}"]`);
  if (!button || button.disabled) return;
  button.disabled = true; button.style.opacity = '.45';
  clearTimeout(clipTimer);
  audio.pause(); audio.currentTime = 0;
  chosenPoints = chosenPoints === 0 ? POINTS[seconds] : Math.min(chosenPoints, POINTS[seconds]);
  $('playStatus').textContent = `PLAYING ${seconds} SECOND${seconds > 1 ? 'S' : ''} · ${POINTS[seconds]} PTS`;
  const playback = audio.play();
  if (playback && playback.catch) playback.catch(() => {
    $('playStatus').textContent = 'НЕ ВДАЛОСЯ ВІДТВОРИТИ АУДІО — СПРОБУЙ ЩЕ РАЗ';
    button.disabled = false; button.style.opacity = '1'; chosenPoints = 0;
  });
  clipTimer = setTimeout(() => {
    audio.pause();
    if (!answered) $('playStatus').textContent = `${seconds} SECOND${seconds > 1 ? 'S' : ''} PLAYED`;
  }, seconds * 1000);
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
    clearTimeout(clipTimer); audio.pause();
    setTimeout(next, 950);
  } else if (attempts >= 3) {
    answered = true; wrong++; outcomes.push(false);
    $('feedback').textContent = `НЕ ВГАДАНО · ${order[index].title}`;
    $('feedback').style.color = '#ff6a58';
    clearTimeout(clipTimer); audio.pause();
    setTimeout(next, 1600);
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
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}
function finish() {
  audio.pause(); clearTimeout(clipTimer);
  $('game').classList.add('hidden');
  $('result').classList.remove('hidden');
  $('finalScore').textContent = score;
  $('correctCount').textContent = correct;
  $('wrongCount').textContent = wrong;
  $('accuracy').textContent = Math.round(correct / TOTAL * 100) + '%';
  $('answerList').innerHTML = order.map((track, i) =>
    `<li><span>${String(i + 1).padStart(2, '0')}. ${escapeHtml(track.title)}</span><span>${outcomes[i] ? '✓' : '—'}</span></li>`
  ).join('');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
$('startBtn').addEventListener('click', start);
$('restartBtn').addEventListener('click', () => {
  $('result').classList.add('hidden');
  $('top').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
});
$('answerForm').addEventListener('submit', check);
document.querySelectorAll('.play-buttons button').forEach(button =>
  button.addEventListener('click', () => play(Number(button.dataset.seconds)))
);
