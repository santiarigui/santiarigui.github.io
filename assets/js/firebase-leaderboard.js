import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getDatabase, onValue, orderByChild, query, ref, runTransaction, limitToLast } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js';

const config = window.ARRIGUI_FIREBASE_CONFIG || {};
const ready = ['apiKey', 'authDomain', 'databaseURL', 'projectId', 'appId'].every((key) => Boolean(String(config[key] || '').trim()));
const list = document.querySelector('.leaderboard-list');
const connection = document.querySelector('.leaderboard-live span');
const form = document.querySelector('.score-submit');
const formButton = form?.querySelector('button[type="submit"]');
const message = document.querySelector('.leaderboard-message');
const refresh = document.querySelector('.leaderboard-refresh');
let database;
let currentUser;
let pendingScore = Math.floor(Number(window.ARRIGUI_PENDING_SCORE) || 0);
let visibleScores = [];

const setConnection = (text) => { if (connection) connection.textContent = text; };
const setMessage = (text) => { if (message) message.textContent = text; };

const renderEmpty = (text) => {
  if (!list) return;
  list.replaceChildren();
  const row = document.createElement('li'); row.className = 'leaderboard-empty'; row.textContent = text; list.append(row);
};

const renderScores = (scores) => {
  if (!list) return;
  list.replaceChildren();
  if (!scores.length) { renderEmpty('Todavía no hay marcas. ¡Anímate a inaugurar el ranking!'); return; }
  scores.forEach((entry, index) => {
    const row = document.createElement('li'); row.className = 'leaderboard-row';
    const rank = document.createElement('span'); rank.className = 'leaderboard-rank'; rank.textContent = index === 0 ? '👑' : `#${index + 1}`;
    const nickname = document.createElement('span'); nickname.className = 'leaderboard-name'; nickname.textContent = entry.nickname;
    const score = document.createElement('span'); score.className = 'leaderboard-score'; score.textContent = `${Number(entry.score).toLocaleString('es-CO')} PTS`;
    row.append(rank, nickname, score); list.append(row);
  });
};

if (!ready) {
  setConnection('POR ACTIVAR');
  renderEmpty('El ranking se activará al conectar Firebase.');
  if (form) form.hidden = true;
} else {
  setConnection('CONECTANDO');
  if (formButton) formButton.disabled = true;
  if (form && pendingScore > 0) form.hidden = false;
  const app = initializeApp(config);
  const auth = getAuth(app);
  database = getDatabase(app);
  signInAnonymously(auth).then(({ user }) => {
    currentUser = user;
    if (formButton) formButton.disabled = false;
    const scoresQuery = query(ref(database, 'arcadeScores'), orderByChild('score'), limitToLast(5));
    onValue(scoresQuery, (snapshot) => {
      visibleScores = Object.entries(snapshot.val() || {})
        .map(([uid, value]) => ({ uid, nickname: value.nickname, score: Number(value.score) }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);
      setConnection('EN LÍNEA'); renderScores(visibleScores);
    }, () => { setConnection('SIN CONEXIÓN'); renderEmpty('No se pudo cargar el ranking. Intenta actualizarlo.'); });
  }).catch(() => { setConnection('SIN CONEXIÓN'); renderEmpty('No se pudo conectar. Revisa la configuración del ranking.'); });
}

window.addEventListener('arrigui:score-ready', (event) => {
  pendingScore = Math.floor(Number(event.detail?.score) || 0);
  if (form) form.hidden = !ready || pendingScore < 1;
  if (!ready) setMessage('El ranking global quedará disponible al conectar Firebase.');
  if (ready && pendingScore > 0) {
    const best = visibleScores.find((score) => score.uid === currentUser?.uid);
    if (best && best.score >= pendingScore) setMessage(`Tu mejor marca guardada es ${best.score.toLocaleString('es-CO')} puntos.`);
  }
});

form?.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!database || !currentUser || pendingScore < 1) { setMessage('El ranking aún no está disponible.'); return; }
  const input = form.elements.nickname;
  const nickname = String(input.value || '').normalize('NFC').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 16);
  if (nickname.length < 2) { setMessage('El apodo debe tener entre 2 y 16 caracteres.'); input.focus(); return; }
  if (formButton) formButton.disabled = true;
  setMessage('Guardando tu marca…');
  try {
    const ownScoreRef = ref(database, `arcadeScores/${currentUser.uid}`);
    const result = await runTransaction(ownScoreRef, (saved) => ({
      uid: currentUser.uid,
      nickname,
      score: Math.max(Number(saved?.score) || 0, pendingScore),
    }));
    if (!result.committed) throw new Error('Score transaction was not committed');
    form.hidden = true;
    const projectedLeaders = [...visibleScores.filter((entry) => entry.uid !== currentUser.uid), { uid: currentUser.uid, score: Number(result.snapshot.val()?.score) || pendingScore }]
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);
    const isChampion = projectedLeaders[0]?.uid === currentUser.uid;
    setMessage(isChampion ? `🏆 ¡${nickname} está en el #1 y gana el premio digital Dino Legendario!` : `¡Marca guardada! ${nickname}: ${pendingScore.toLocaleString('es-CO')} puntos.`);
    form.reset();
  } catch {
    setMessage('No pudimos guardar la marca. Revisa la conexión e inténtalo otra vez.');
  } finally {
    if (formButton) formButton.disabled = false;
  }
});

refresh?.addEventListener('click', () => {
  if (!ready) { setMessage('El ranking se activará al completar la configuración de Firebase.'); return; }
  setMessage('El ranking se actualiza automáticamente.');
});
