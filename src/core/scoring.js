export function createGame(players, rosters = {}) {
  return {
    players,
    rosters,
    rounds: [],
    currentLosses: {},
    currentWinner: null,
    currentMembers: Object.fromEntries(players.map(team => [team, rosters[team]?.[0] || ''])),
  };
}

export function inferWinner(players, losses) {
  const blanks = players.filter(player => !Number(losses[player]));
  return blanks.length === 1 ? blanks[0] : null;
}

export function buildRound(players, winner, losses) {
  const round = Object.fromEntries(players.map(player => [player, 0]));
  let winnerScore = 0;

  players.forEach(player => {
    if (player === winner) return;
    const loss = Math.max(0, Number(losses[player]) || 0);
    round[player] = -loss;
    winnerScore += loss;
  });

  round[winner] = winnerScore;
  return round;
}

export function calculateTotals(players, rounds) {
  return Object.fromEntries(players.map(player => [
    player,
    rounds.reduce((total, round) => total + (round[player] || 0), 0),
  ]));
}

export function calculateMemberTotals(teams, rosters, rounds) {
  return Object.fromEntries(teams.map(team => [
    team,
    Object.fromEntries(rosters[team].map(member => [
      member,
      rounds.reduce((total, round) => {
        const assignedMember = round.members?.[team] || rosters[team][0];
        return total + (assignedMember === member ? round[team] || 0 : 0);
      }, 0),
    ])),
  ]));
}

export function calculateMemberWins(teams, rosters, rounds) {
  const wins = Object.fromEntries(teams.map(team => [
    team,
    Object.fromEntries(rosters[team].map(member => [member, 0])),
  ]));

  rounds.forEach(round => {
    const winner = teams.find(team => round[team] > 0);
    if (!winner) return;
    const member = round.members?.[winner] || rosters[winner][0];
    if (member in wins[winner]) wins[winner][member] += 1;
  });

  return wins;
}

export function calculateWins(players, rounds) {
  const wins = Object.fromEntries(players.map(player => [player, 0]));
  rounds.forEach(round => {
    const winner = players.find(player => round[player] > 0);
    if (winner) wins[winner] += 1;
  });
  return wins;
}

export function updatePastRound(players, round, loser, loss) {
  const winner = players.find(player => round[player] > 0);
  round[loser] = -Math.max(0, Number(loss) || 0);

  if (winner) {
    round[winner] = players.reduce((total, player) => {
      return player === winner ? total : total + Math.abs(round[player] || 0);
    }, 0);
  }

  return round;
}

export function changeRoundWinner(players, round, winner) {
  const loserTotal = players.reduce((total, player) => {
    return player === winner ? total : total + Math.abs(round[player] || 0);
  }, 0);

  players.forEach(player => {
    round[player] = player === winner ? loserTotal : -Math.abs(round[player] || 0);
  });

  return round;
}

export function toCsv(players, rounds) {
  const rows = [
    ['Round', ...players.flatMap(team => [`${team} score`, `${team} player`])],
    ...rounds.map((round, index) => [
      index + 1,
      ...players.flatMap(team => [round[team], round.members?.[team] || '']),
    ]),
  ];

  return rows
    .map(row => row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','))
    .join('\n');
}
