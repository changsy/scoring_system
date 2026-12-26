import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calculateMemberWins,
  calculateMemberTotals,
  createGame,
  toCsv,
} from '../src/core/scoring.js';

test('createGame selects the first roster member for each team', () => {
  const game = createGame(['Owls', 'Foxes'], {
    Owls: ['Ari', 'Mina'],
    Foxes: ['Lee'],
  });

  assert.deepEqual(game.currentMembers, { Owls: 'Ari', Foxes: 'Lee' });
});

test('member totals attribute each team round to its selected member', () => {
  const rosters = {
    Owls: ['Ari', 'Mina'],
    Foxes: ['Lee', 'Noah'],
  };
  const rounds = [
    { Owls: 8, Foxes: -8, members: { Owls: 'Ari', Foxes: 'Noah' } },
    { Owls: -5, Foxes: 5, members: { Owls: 'Mina', Foxes: 'Lee' } },
    { Owls: 3, Foxes: -3, members: { Owls: 'Mina', Foxes: 'Noah' } },
  ];

  assert.deepEqual(calculateMemberTotals(Object.keys(rosters), rosters, rounds), {
    Owls: { Ari: 8, Mina: -2 },
    Foxes: { Lee: 5, Noah: -11 },
  });
});

test('member wins are attributed to the selected winner in each round', () => {
  const rosters = {
    Owls: ['Ari', 'Mina'],
    Foxes: ['Lee', 'Noah'],
  };
  const rounds = [
    { Owls: 8, Foxes: -8, members: { Owls: 'Ari', Foxes: 'Noah' } },
    { Owls: -5, Foxes: 5, members: { Owls: 'Mina', Foxes: 'Lee' } },
    { Owls: 3, Foxes: -3 },
  ];

  assert.deepEqual(calculateMemberWins(Object.keys(rosters), rosters, rounds), {
    Owls: { Ari: 2, Mina: 0 },
    Foxes: { Lee: 1, Noah: 0 },
  });
});

test('CSV exports each team score with its selected member', () => {
  const csv = toCsv(['Owls', 'Foxes'], [
    { Owls: 8, Foxes: -8, members: { Owls: 'Ari', Foxes: 'Noah' } },
  ]);

  assert.equal(csv, [
    '"Round","Owls score","Owls player","Foxes score","Foxes player"',
    '"1","8","Ari","-8","Noah"',
  ].join('\n'));
});
