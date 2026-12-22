const state = {
  players: [],
  rounds: [],
  wins: {},
  started: false,
  winner: null,
  editingRound: null,
  currentWinner: null,
  currentLosses: {},
};

const els = {
  playerInputs: document.querySelector('#playerInputs'),
  playerCount: document.querySelector('#playerCount'),
  addPlayerButton: document.querySelector('#addPlayerButton'),
  startButton: document.querySelector('#startButton'),
  setupArea: document.querySelector('#setupArea'),
  scoreList: document.querySelector('#scoreList'),
  roundLabel: document.querySelector('#roundLabel'),
  gameTitle: document.querySelector('#gameTitle'),
  statusChip: document.querySelector('#statusChip'),
  emptyState: document.querySelector('#emptyState'),
  roundForm: document.querySelector('#roundForm'),
  winnerOptions: document.querySelector('#winnerOptions'),
  lossInputs: document.querySelector('#lossInputs'),
  totalLost: document.querySelector('#totalLost'),
  winnerGain: document.querySelector('#winnerGain'),
  recordButton: document.querySelector('#recordButton'),
  historySection: document.querySelector('#historySection'),
  historyHeader: document.querySelector('#historyHeader'),
  historyBody: document.querySelector('#historyBody'),
  clearHistoryButton: document.querySelector('#clearHistoryButton'),
  correctButton: document.querySelector('#correctButton'),
  chartSection: document.querySelector('#chartSection'),
  chart: document.querySelector('#chart'),
  resetButton: document.querySelector('#resetButton'),
  exportButton: document.querySelector('#exportButton'),
  confirmDialog: document.querySelector('#confirmDialog'),
  confirmTitle: document.querySelector('#confirmTitle'),
  confirmMessage: document.querySelector('#confirmMessage'),
  confirmAction: document.querySelector('#confirmAction'),
  toast: document.querySelector('#toast'),
};

function makeInitialPlayers() {
  ['Player 1', 'Player 2'].forEach(name => addPlayer(name));
}

function addPlayer(name = '') {
  const row = document.createElement('div');
  row.className = 'player-row';
  const index = els.playerInputs.children.length + 1;
  row.innerHTML = `
    <span class="player-number">${index}</span>
    <input type="text" maxlength="24" aria-label="Player ${index} name" value="${escapeHtml(name)}" placeholder="Player name">
    <button class="remove-player" type="button" aria-label="Remove player" title="Remove player">&times;</button>`;
  row.querySelector('.remove-player').addEventListener('click', () => {
    row.remove();
    renumberPlayers();
  });
  els.playerInputs.appendChild(row);
  updatePlayerCount();
}

function renumberPlayers() {
  [...els.playerInputs.children].forEach((row, index) => {
    row.querySelector('.player-number').textContent = index + 1;
    row.querySelector('input').setAttribute('aria-label', `Player ${index + 1} name`);
  });
  updatePlayerCount();
}

function updatePlayerCount() {
  els.playerCount.textContent = els.playerInputs.children.length;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function getSetupPlayers() {
  const names = [...els.playerInputs.querySelectorAll('input')]
    .map(input => input.value.trim())
    .filter(Boolean);
  return [...new Set(names)];
}

els.addPlayerButton.addEventListener('click', () => addPlayer());

els.startButton.addEventListener('click', () => {
  const names = getSetupPlayers();
  if (names.length < 2) {
    showToast('Add at least two unique players');
    return;
  }
  state.players = names;
  state.rounds = [];
  state.wins = Object.fromEntries(names.map(name => [name, 0]));
  state.started = true;
  state.winner = null;
  state.currentWinner = null;
  state.currentLosses = {};
  els.setupArea.classList.add('hidden');
  els.emptyState.classList.add('hidden');
  els.historySection.classList.remove('hidden');
  els.chartSection.classList.remove('hidden');
  els.statusChip.textContent = 'Live game';
  els.statusChip.classList.add('live');
  els.roundLabel.textContent = 'Round 1';
  els.gameTitle.textContent = 'Record this round';
  renderGame();
  showToast('Game started');
});

function renderGame() {
  renderScores();
  renderHistory();
  renderChart();
}

function totals() {
  const result = Object.fromEntries(state.players.map(name => [name, 0]));
  state.rounds.forEach(round => {
    state.players.forEach(name => { result[name] += round[name]; });
  });
  return result;
}

function renderScores() {
  const scoreTotals = totals();
  const maxScore = Math.max(...Object.values(scoreTotals), 0);
  els.scoreList.innerHTML = state.players.map(name => {
    const score = scoreTotals[name];
    const leading = score === maxScore;
    return `
      <div class="score-item ${leading ? 'leading' : ''}">
        <div class="score-avatar">${escapeHtml(initials(name))}</div>
        <div class="score-name">${escapeHtml(name)}</div>
        <div class="score-value">${formatNumber(score)}</div>
        <div class="score-wins">${state.wins[name]} ${state.wins[name] === 1 ? 'win' : 'wins'}</div>
      </div>`;
  }).join('');
}

function initials(name) {
  return name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
}

function renderWinnerOptions() {
  els.winnerOptions.innerHTML = state.players.map(name => `
    <label class="winner-option">
      <input type="radio" name="winner" value="${escapeHtml(name)}">
      <span>${escapeHtml(name)}</span>
    </label>`).join('');
  els.winnerOptions.querySelectorAll('input').forEach(input => {
    input.addEventListener('change', () => {
      state.winner = input.value;
      renderLossInputs();
      updateSummary();
    });
  });
}

function renderLossInputs() {
  els.lossInputs.innerHTML = state.players.map(name => {
    const isWinner = name === state.winner;
    return `
      <div class="loss-input-wrap ${isWinner ? 'disabled' : ''}">
        <label for="loss-${encodeURIComponent(name)}">${escapeHtml(name)}</label>
        <input id="loss-${encodeURIComponent(name)}" type="number" min="0" step="1" value="0" data-player="${escapeHtml(name)}" ${isWinner ? 'disabled' : ''}>
        <span class="unit">pts</span>
      </div>`;
  }).join('');
  els.lossInputs.querySelectorAll('input').forEach(input => input.addEventListener('input', updateSummary));
  updateSummary();
}

function getLosses() {
  const losses = {};
  els.lossInputs.querySelectorAll('input').forEach(input => {
    losses[input.dataset.player] = Math.max(0, Number(input.value) || 0);
  });
  return losses;
}

function renderHistory() {
  els.historyHeader.innerHTML = `<th>Round</th>${state.players.map(name => `
    <th>
      <button class="winner-header ${state.currentWinner === name ? 'active' : ''}" type="button" data-current-winner="${escapeHtml(name)}">
        ${escapeHtml(name)}
        <span>${state.currentWinner === name ? 'Winner' : 'Set win'}</span>
      </button>
    </th>`).join('')}`;

  els.historyHeader.querySelectorAll('[data-current-winner]').forEach(button => {
    button.addEventListener('click', () => {
      state.currentWinner = button.dataset.currentWinner;
      renderHistory();
    });
  });

  const pastRows = state.rounds.map((round, roundIndex) => {
    const winner = state.players.find(name => round[name] > 0);
    return `
      <tr class="history-row" data-round="${roundIndex}">
        <td class="round-number"><button type="button" class="delete-round" data-delete-round="${roundIndex}" title="Remove round">${roundIndex + 1}</button></td>
        ${state.players.map(name => renderEditableRoundCell(round, roundIndex, name, winner)).join('')}
      </tr>`;
  }).join('');

  els.historyBody.innerHTML = `
    <tr class="current-row" data-round="current">
      <td class="round-number"><span>Now</span></td>
      ${state.players.map(name => renderCurrentCell(name)).join('')}
    </tr>${pastRows}`;

  bindTableEvents();
}

function renderCurrentCell(name) {
  const isWinner = state.currentWinner === name;
  const losers = state.players.filter(player => player !== state.currentWinner);
  const total = losers.reduce((sum, player) => sum + (Number(state.currentLosses[player]) || 0), 0);
  return `
    <td class="editable-cell ${isWinner ? 'winner-cell' : ''}">
      <button class="winner-toggle ${isWinner ? 'active' : ''}" type="button" data-current-winner="${escapeHtml(name)}" title="Set ${escapeHtml(name)} as winner">
        ${isWinner ? 'Winner' : 'Set win'}
      </button>
      ${isWinner
        ? `<div class="calculated-score">+${formatNumber(total)}</div>`
        : `<input class="loss-cell" type="number" min="0" step="1" inputmode="numeric" data-current-loss="${escapeHtml(name)}" value="${state.currentLosses[name] || ''}" placeholder="0">`}
    </td>`;
}

function renderEditableRoundCell(round, roundIndex, name, winner) {
  const isWinner = winner === name;
  const value = isWinner ? round[name] : Math.abs(round[name]);
  return `
    <td class="editable-cell ${isWinner ? 'winner-cell' : ''}">
      <button class="winner-toggle ${isWinner ? 'active' : ''}" type="button" data-row-winner="${roundIndex}" data-player="${escapeHtml(name)}" title="Set ${escapeHtml(name)} as winner">
        ${isWinner ? 'Winner' : 'Set win'}
      </button>
      ${isWinner
        ? `<div class="calculated-score">+${formatNumber(value)}</div>`
        : `<input class="loss-cell" type="number" min="0" step="1" inputmode="numeric" data-row-loss="${roundIndex}" data-player="${escapeHtml(name)}" value="${value || ''}" placeholder="0">`}
    </td>`;
}

function bindTableEvents() {
  els.historyBody.querySelectorAll('[data-current-winner]').forEach(button => {
    button.addEventListener('click', () => {
      state.currentWinner = button.dataset.currentWinner;
      renderHistory();
    });
  });

  els.historyBody.querySelectorAll('[data-row-winner]').forEach(button => {
    button.addEventListener('click', () => {
      setRoundWinner(Number(button.dataset.rowWinner), button.dataset.player);
    });
  });

  els.historyBody.querySelectorAll('[data-current-loss]').forEach(input => {
    input.addEventListener('input', () => {
      state.currentLosses[input.dataset.currentLoss] = Math.max(0, Number(input.value) || 0);

      if (!state.currentWinner) {
        const blankPlayers = state.players.filter(name => {
          const loss = Number(state.currentLosses[name]) || 0;
          return !loss;
        });
        const enteredLosers = state.players.length - blankPlayers.length;
        if (blankPlayers.length === 1 && enteredLosers === state.players.length - 1) {
          state.currentWinner = blankPlayers[0];
          recordCurrentRound();
          return;
        }
      }

      if (state.currentWinner && allLosersEntered()) {
        recordCurrentRound();
        return;
      }

      updateCurrentWinnerPreview();
    });
  });

  els.historyBody.querySelectorAll('[data-row-loss]').forEach(input => {
    input.addEventListener('change', () => {
      const roundIndex = Number(input.dataset.rowLoss);
      const player = input.dataset.player;
      const round = state.rounds[roundIndex];
      const winner = state.players.find(name => round[name] > 0);
      round[player] = -Math.max(0, Number(input.value) || 0);
      if (winner) round[winner] = -state.players.reduce((sum, name) => sum + Math.min(round[name], 0), 0);
      recomputeWins();
      renderGame();
      showToast(`Round ${roundIndex + 1} updated`);
    });
  });

  els.historyBody.querySelectorAll('[data-delete-round]').forEach(button => {
    button.addEventListener('click', () => {
      const roundIndex = Number(button.dataset.deleteRound);
      state.rounds.splice(roundIndex, 1);
      recomputeWins();
      renderGame();
      showToast(`Round ${roundIndex + 1} removed`);
    });
  });
}

function updateCurrentWinnerPreview() {
  if (!state.currentWinner) return;
  const calculated = els.historyBody.querySelector('[data-round="current"] .winner-cell .calculated-score');
  if (!calculated) return;
  const total = state.players
    .filter(name => name !== state.currentWinner)
    .reduce((sum, name) => sum + (Number(state.currentLosses[name]) || 0), 0);
  calculated.textContent = `+${formatNumber(total)}`;
}

function allLosersEntered() {
  return state.players.every(name => name === state.currentWinner || (Number(state.currentLosses[name]) || 0) > 0);
}

function recordCurrentRound() {
  if (!state.currentWinner) return;
  const round = Object.fromEntries(state.players.map(name => [name, 0]));
  let total = 0;
  state.players.forEach(name => {
    if (name === state.currentWinner) return;
    const loss = Number(state.currentLosses[name]) || 0;
    round[name] = -loss;
    total += loss;
  });
  round[state.currentWinner] = total;
  state.rounds.push(round);
  state.currentLosses = {};
  state.currentWinner = null;
  recomputeWins();
  renderGame();
  showToast(`Round ${state.rounds.length} recorded`);
}

function setRoundWinner(roundIndex, player) {
  const round = state.rounds[roundIndex];
  const losers = state.players.filter(name => name !== player);
  let total = 0;
  losers.forEach(name => { total += Math.abs(round[name] || 0); });
  state.players.forEach(name => { round[name] = name === player ? total : -Math.abs(round[name] || 0); });
  recomputeWins();
  renderGame();
  showToast(`Winner changed for round ${roundIndex + 1}`);
}

function recomputeWins() {
  state.wins = Object.fromEntries(state.players.map(name => [name, 0]));
  state.rounds.forEach(round => {
    const winner = state.players.find(name => round[name] > 0);
    if (winner) state.wins[winner] += 1;
  });
}

function renderChart() {
  const scoreTotals = totals();
  const positiveValues = Object.values(scoreTotals).map(value => Math.max(value, 0));
  const max = Math.max(...positiveValues, 1);
  els.chart.innerHTML = state.players.map(name => {
    const score = scoreTotals[name];
    const height = Math.max(3, (Math.max(score, 0) / max) * 120);
    return `<div class="chart-player" title="${escapeHtml(name)}: ${formatNumber(score)}"><div class="chart-bar" style="height:${height}px"></div><span class="chart-label">${escapeHtml(name)}</span></div>`;
  }).join('');
}

els.clearHistoryButton.addEventListener('click', () => {
  if (!state.rounds.length) return;
  openConfirm('Clear round history?', 'This removes every recorded round and resets all scores.', 'Clear', () => {
    state.rounds = [];
    state.wins = Object.fromEntries(state.players.map(name => [name, 0]));
    state.winner = null;
    els.roundLabel.textContent = 'Round 1';
    renderGame();
    showToast('Round history cleared');
  });
});

function openConfirm(title, message, actionLabel, action) {
  els.confirmTitle.textContent = title;
  els.confirmMessage.textContent = message;
  els.confirmAction.textContent = actionLabel;
  els.confirmAction.value = 'confirm';
  els.confirmDialog.returnValue = '';
  els.confirmDialog.showModal();
  els.confirmAction.onclick = () => {
    els.confirmDialog.close('confirm');
    action();
  };
}

els.resetButton.addEventListener('click', () => {
  openConfirm('Reset game?', 'This clears all players and recorded rounds.', 'Reset', resetGame);
});

function resetGame() {
  state.players = [];
  state.rounds = [];
  state.wins = {};
  state.started = false;
  state.winner = null;
  state.editingRound = null;
  els.playerInputs.innerHTML = '';
  els.setupArea.classList.remove('hidden');
  els.emptyState.classList.remove('hidden');
  els.historySection.classList.add('hidden');
  els.chartSection.classList.add('hidden');
  els.statusChip.textContent = 'Not started';
  els.statusChip.classList.remove('live');
  els.roundLabel.textContent = 'Round setup';
  els.gameTitle.textContent = 'Set up the table';
  els.scoreList.innerHTML = '';
  makeInitialPlayers();
  showToast('Game reset');
}

els.exportButton.addEventListener('click', () => {
  if (!state.started) {
    showToast('Start a game before exporting');
    return;
  }
  const header = ['Round', ...state.players];
  const rows = state.rounds.map((round, index) => [index + 1, ...state.players.map(name => round[name])]);
  const csv = [header, ...rows].map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${new Date().toISOString().slice(0, 10)}_score.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast('CSV exported');
});

function formatNumber(value) {
  return new Intl.NumberFormat().format(value);
}

let toastTimer;
function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2200);
}

makeInitialPlayers();
