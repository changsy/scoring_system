import {
  buildRound,
  calculateTotals,
  calculateWins,
  changeRoundWinner,
  createGame,
  inferWinner,
  toCsv,
  updatePastRound,
} from '../core/scoring.js';

const game = createGame([]);
let toastTimer;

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
  historySection: document.querySelector('#historySection'),
  historyHeader: document.querySelector('#historyHeader'),
  historyBody: document.querySelector('#historyBody'),
  clearHistoryButton: document.querySelector('#clearHistoryButton'),
  chartSection: document.querySelector('#chartSection'),
  chart: document.querySelector('#chart'),
  matchRecord: document.querySelector('#matchRecord'),
  timeSeriesSection: document.querySelector('#timeSeriesSection'),
  timeSeriesChart: document.querySelector('#timeSeriesChart'),
  timeSeriesLegend: document.querySelector('#timeSeriesLegend'),
  resetButton: document.querySelector('#resetButton'),
  exportButton: document.querySelector('#exportButton'),
  confirmDialog: document.querySelector('#confirmDialog'),
  confirmTitle: document.querySelector('#confirmTitle'),
  confirmMessage: document.querySelector('#confirmMessage'),
  confirmAction: document.querySelector('#confirmAction'),
  toast: document.querySelector('#toast'),
};

function queryAll(root, selector) {
  return [...root.querySelectorAll(selector)];
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;',
  })[char]);
}

function formatNumber(value) {
  return new Intl.NumberFormat().format(value);
}

function initials(name) {
  return name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => els.toast.classList.remove('show'), 2200);
}

function addPlayer(name = '') {
  const row = document.createElement('div');
  const index = els.playerInputs.children.length + 1;
  row.className = 'player-row';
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

function getSetupPlayers() {
  const names = [...els.playerInputs.querySelectorAll('input')]
    .map(input => input.value.trim())
    .filter(Boolean);
  return [...new Set(names)];
}

function render() {
  renderScores();
  renderTable();
  renderChart();
}

function renderScores() {
  const totals = calculateTotals(game.players, game.rounds);
  const wins = calculateWins(game.players, game.rounds);
  const maxScore = Math.max(...Object.values(totals), 0);

  els.matchRecord.innerHTML = game.players.map(player => {
    const score = totals[player];
    const isWinner = game.currentWinner === player;
    const total = game.players
      .filter(name => name !== game.currentWinner)
      .reduce((sum, name) => sum + (Number(game.currentLosses[name]) || 0), 0);

    return `
      <div class="match-record-item ${score === maxScore ? 'leading' : ''} ${isWinner ? 'winner' : ''}">
        <div class="match-record-name">
          <span>${escapeHtml(player)}</span>
          <strong>${formatNumber(score)}</strong>
        </div>
        <button class="match-winner-button ${isWinner ? 'active' : ''}" type="button" data-match-winner="${escapeHtml(player)}">
          ${isWinner ? `Winner +${formatNumber(total)}` : 'Set winner'}
        </button>
        ${isWinner
          ? ''
          : `<input class="match-loss-input" type="number" min="0" step="1" inputmode="numeric" data-match-loss="${escapeHtml(player)}" value="${game.currentLosses[player] || ''}" placeholder="Loss">`}
      </div>`;
  }).join('');

  bindMatchRecordEvents();

  els.scoreList.innerHTML = game.players.map(player => {
    const score = totals[player];
    return `
      <div class="score-item ${score === maxScore ? 'leading' : ''}">
        <div class="score-avatar">${escapeHtml(initials(player))}</div>
        <div class="score-name">${escapeHtml(player)}</div>
        <div class="score-value">${formatNumber(score)}</div>
        <div class="score-wins">${wins[player]} ${wins[player] === 1 ? 'win' : 'wins'}</div>
      </div>`;
  }).join('');
}

function renderTable() {
  els.historyHeader.innerHTML = `<th>Round</th>${game.players.map(player => `
    <th>
      <button class="winner-header ${game.currentWinner === player ? 'active' : ''}" type="button" data-current-winner-header="${escapeHtml(player)}">
        ${escapeHtml(player)}<span>${game.currentWinner === player ? 'Winner' : 'Set win'}</span>
      </button>
    </th>`).join('')}`;

  queryAll(els.historyHeader, '[data-current-winner-header]').forEach(button => {
    button.addEventListener('click', () => {
      game.currentWinner = button.dataset.currentWinnerHeader;
      render();
    });
  });

  const pastRows = game.rounds.map((round, roundIndex) => {
    const winner = game.players.find(player => round[player] > 0);
    return `
      <tr class="history-row" data-round="${roundIndex}">
        <td class="round-number"><button type="button" class="delete-round" data-delete-round="${roundIndex}" title="Remove round">${roundIndex + 1}</button></td>
        ${game.players.map(player => renderPastCell(round, roundIndex, player, winner)).join('')}
      </tr>`;
  }).join('');

  els.historyBody.innerHTML = pastRows;

  bindTableEvents();
}

function renderPastCell(round, roundIndex, player, winner) {
  const isWinner = winner === player;
  const value = isWinner ? round[player] : Math.abs(round[player]);

  return `
    <td class="editable-cell ${isWinner ? 'winner-cell' : ''}">
      <button class="winner-toggle ${isWinner ? 'active' : ''}" type="button" data-row-winner="${roundIndex}" data-player="${escapeHtml(player)}" title="Set ${escapeHtml(player)} as winner">
        ${isWinner ? 'Winner' : 'Set win'}
      </button>
      ${isWinner
        ? `<div class="calculated-score">+${formatNumber(value)}</div>`
        : `<input class="loss-cell" type="number" min="0" step="1" inputmode="numeric" data-row-loss="${roundIndex}" data-player="${escapeHtml(player)}" value="${value || ''}" placeholder="0">`}
    </td>`;
}

function bindMatchRecordEvents() {
  queryAll(els.matchRecord, '[data-match-winner]').forEach(button => {
    button.addEventListener('click', () => {
      game.currentWinner = button.dataset.matchWinner;
      render();
    });
  });

  queryAll(els.matchRecord, '[data-match-loss]').forEach(input => {
    input.addEventListener('input', () => {
      game.currentLosses[input.dataset.matchLoss] = Math.max(0, Number(input.value) || 0);
      updateMatchRecordPreview();
    });

    input.addEventListener('change', () => {
      game.currentLosses[input.dataset.matchLoss] = Math.max(0, Number(input.value) || 0);

      if (!game.currentWinner) {
        const inferredWinner = inferWinner(game.players, game.currentLosses);
        if (inferredWinner) {
          const allLosersEntered = game.players.every(player =>
            player === inferredWinner || (Number(game.currentLosses[player]) || 0) > 0,
          );
          if (allLosersEntered) {
            game.currentWinner = inferredWinner;
            recordCurrentRound();
            return;
          }
        }
      }

      if (game.currentWinner) {
        const allLosersEntered = game.players.every(player =>
          player === game.currentWinner || (Number(game.currentLosses[player]) || 0) > 0,
        );
        if (allLosersEntered) {
          recordCurrentRound();
        }
      }
    });
  });
}

function updateMatchRecordPreview() {
  if (!game.currentWinner) return;
  const total = game.players
    .filter(player => player !== game.currentWinner)
    .reduce((sum, player) => sum + (Number(game.currentLosses[player]) || 0), 0);
  const winnerButton = els.matchRecord.querySelector(`[data-match-winner="${CSS.escape(game.currentWinner)}"]`);
  if (winnerButton) winnerButton.textContent = `Winner +${formatNumber(total)}`;
}

function bindTableEvents() {
  queryAll(els.historyBody, '[data-row-winner]').forEach(button => {
    button.addEventListener('click', () => {
      changeRoundWinner(game.players, game.rounds[Number(button.dataset.rowWinner)], button.dataset.player);
      render();
      showToast('Round winner updated');
    });
  });

  queryAll(els.historyBody, '[data-row-loss]').forEach(input => {
    input.addEventListener('change', () => {
      const roundIndex = Number(input.dataset.rowLoss);
      updatePastRound(game.players, game.rounds[roundIndex], input.dataset.player, input.value);
      render();
      showToast(`Round ${roundIndex + 1} updated`);
    });
  });

  queryAll(els.historyBody, '[data-delete-round]').forEach(button => {
    button.addEventListener('click', () => {
      const roundIndex = Number(button.dataset.deleteRound);
      game.rounds.splice(roundIndex, 1);
      render();
      showToast(`Round ${roundIndex + 1} removed`);
    });
  });
}

function recordCurrentRound() {
  if (!game.currentWinner) return;
  const round = buildRound(game.players, game.currentWinner, game.currentLosses);
  if (!game.players.some(player => player !== game.currentWinner && round[player] !== 0)) return;

  game.rounds.push(round);
  game.currentLosses = {};
  game.currentWinner = null;
  els.roundLabel.textContent = `Round ${game.rounds.length + 1}`;
  render();
  showToast(`Round ${game.rounds.length} recorded`);
}

function renderChart() {
  const totals = calculateTotals(game.players, game.rounds);
  const positiveValues = Object.values(totals).map(value => Math.max(value, 0));
  const max = Math.max(...positiveValues, 1);

  els.chart.innerHTML = game.players.map(player => {
    const score = totals[player];
    const height = Math.max(3, (Math.max(score, 0) / max) * 120);
    return `<div class="chart-player" title="${escapeHtml(player)}: ${formatNumber(score)}"><div class="chart-bar" style="height:${height}px"></div><span class="chart-label">${escapeHtml(player)}</span></div>`;
  }).join('');

  renderTimeSeries();
}

function renderTimeSeries() {
  const width = 820;
  const height = 280;
  const margin = { top: 18, right: 18, bottom: 42, left: 48 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const roundCount = game.rounds.length;
  const cumulative = Object.fromEntries(game.players.map(player => [player, [0]]));

  game.rounds.forEach(round => {
    game.players.forEach(player => {
      const previous = cumulative[player].at(-1);
      cumulative[player].push(previous + (round[player] || 0));
    });
  });

  const allValues = Object.values(cumulative).flat();
  const rawMin = Math.min(0, ...allValues);
  const rawMax = Math.max(0, ...allValues);
  const range = rawMax - rawMin || 1;
  const yMin = rawMin;
  const yMax = rawMax;

  const x = index => margin.left + (roundCount ? (index / roundCount) * plotWidth : 0);
  const y = value => margin.top + ((yMax - value) / (yMax - yMin || 1)) * plotHeight;
  const colors = ['#1f6b46', '#dcae55', '#4b79a8', '#a85d72', '#7562a8', '#d17b45'];

  const yTicks = 4;
  const grid = Array.from({ length: yTicks + 1 }, (_, index) => {
    const value = yMin + ((yMax - yMin) * index) / yTicks;
    const lineY = y(value);
    return `
      <line x1="${margin.left}" y1="${lineY}" x2="${width - margin.right}" y2="${lineY}" class="plot-grid-line"/>
      <text x="${margin.left - 8}" y="${lineY + 4}" text-anchor="end" class="plot-label">${formatNumber(Math.round(value))}</text>`;
  }).join('');

  const xTicks = Array.from({ length: roundCount + 1 }, (_, index) => `
    <text x="${x(index)}" y="${height - 12}" text-anchor="middle" class="plot-label">${index}</text>`).join('');

  const baselineY = y(0);
  const series = game.players.map((player, index) => {
    const points = cumulative[player].map((value, pointIndex) => `${x(pointIndex)},${y(value)}`).join(' ');
    const circles = cumulative[player].map((value, pointIndex) => `
      <circle cx="${x(pointIndex)}" cy="${y(value)}" r="3.5" fill="${colors[index % colors.length]}"/>
    `).join('');
    return `
      <polyline points="${points}" fill="none" stroke="${colors[index % colors.length]}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      ${circles}`;
  }).join('');

  els.timeSeriesChart.setAttribute('viewBox', `0 0 ${width} ${height}`);
  els.timeSeriesChart.innerHTML = `
    ${grid}
    <line x1="${margin.left}" y1="${baselineY}" x2="${width - margin.right}" y2="${baselineY}" class="plot-baseline"/>
    ${xTicks}
    ${series}
    <text x="${margin.left + plotWidth / 2}" y="${height - 2}" text-anchor="middle" class="plot-axis-title">Round</text>`;

  els.timeSeriesLegend.innerHTML = game.players.map((player, index) => `
    <span><i style="background:${colors[index % colors.length]}"></i>${escapeHtml(player)}</span>`).join('');
}

els.addPlayerButton.addEventListener('click', () => addPlayer());

els.startButton.addEventListener('click', () => {
  const players = getSetupPlayers();
  if (players.length < 2) {
    showToast('Add at least two unique players');
    return;
  }

  Object.assign(game, createGame(players));
  els.setupArea.classList.add('hidden');
  els.emptyState.classList.add('hidden');
  els.historySection.classList.remove('hidden');
  els.chartSection.classList.remove('hidden');
  els.timeSeriesSection.classList.remove('hidden');
  els.statusChip.textContent = 'Live game';
  els.statusChip.classList.add('live');
  els.roundLabel.textContent = 'Round 1';
  els.gameTitle.textContent = 'Record this round';
  render();
  showToast('Game started');
});

els.clearHistoryButton.addEventListener('click', () => {
  if (!game.rounds.length) return;
  openConfirm('Clear round history?', 'This removes every recorded round and resets all scores.', 'Clear', () => {
    game.rounds = [];
    game.currentLosses = {};
    game.currentWinner = null;
    els.roundLabel.textContent = 'Round 1';
    render();
    showToast('Round history cleared');
  });
});

function openConfirm(title, message, actionLabel, action) {
  els.confirmTitle.textContent = title;
  els.confirmMessage.textContent = message;
  els.confirmAction.textContent = actionLabel;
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
  Object.assign(game, createGame([]));
  els.playerInputs.innerHTML = '';
  els.setupArea.classList.remove('hidden');
  els.emptyState.classList.remove('hidden');
  els.historySection.classList.add('hidden');
  els.chartSection.classList.add('hidden');
  els.timeSeriesSection.classList.add('hidden');
  els.statusChip.textContent = 'Not started';
  els.statusChip.classList.remove('live');
  els.roundLabel.textContent = 'Round setup';
  els.gameTitle.textContent = 'Set up the table';
  els.scoreList.innerHTML = '';
  els.matchRecord.innerHTML = '';
  addPlayer('Player 1');
  addPlayer('Player 2');
  showToast('Game reset');
}

els.exportButton.addEventListener('click', () => {
  if (!game.players.length) {
    showToast('Start a game before exporting');
    return;
  }

  const blob = new Blob([toCsv(game.players, game.rounds)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${new Date().toISOString().slice(0, 10)}_score.csv`;
  link.click();
  URL.revokeObjectURL(url);
  showToast('CSV exported');
});

addPlayer('Player 1');
addPlayer('Player 2');
