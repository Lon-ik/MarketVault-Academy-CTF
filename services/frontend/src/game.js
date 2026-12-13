import { TRACKS } from "./learn.js";

export const DIFFICULTY_POINTS = {
  easy: 100,
  medium: 200,
  hard: 300,
};

export const DIFFICULTY_LABELS = {
  easy: "Базовая",
  medium: "Средняя",
  hard: "Высокая",
};

export function pointsFor(challenge) {
  return DIFFICULTY_POINTS[challenge && challenge.difficulty] || 100;
}

export function scoreFor(challenges) {
  return (challenges || [])
    .filter(function (challenge) { return challenge.is_solved; })
    .reduce(function (total, challenge) { return total + pointsFor(challenge); }, 0);
}

export function maxScoreFor(challenges) {
  return (challenges || []).reduce(function (total, challenge) {
    return total + pointsFor(challenge);
  }, 0);
}

export function completedTracks(challenges) {
  return TRACKS.filter(track => track.slugs.every(slug =>
    challenges.some(item => item.slug === slug && item.is_solved)
  )).length;
}

function trackState(track, challenges) {
  const items = (challenges || []).filter(function (challenge) {
    return track.slugs.indexOf(challenge.slug) !== -1;
  });
  const solved = items.filter(function (challenge) { return challenge.is_solved; });
  return { total: items.length, solved: solved.length, complete: items.length > 0 && solved.length === items.length };
}

export function achievementsFor(challenges) {
  const list = challenges || [];
  const solved = list.filter(function (challenge) { return challenge.is_solved; });
  const byTrack = {};
  TRACKS.forEach(function (track) {
    byTrack[track.id] = trackState(track, list);
  });

  const noHint = solved.filter(function (challenge) { return !challenge.hints_used; });
  const categoryCount = {};
  solved.forEach(function (challenge) {
    categoryCount[challenge.category] = (categoryCount[challenge.category] || 0) + 1;
  });

  return [
    {
      id: "first",
      title: "First Blood",
      description: "Закрыть первое задание",
      unlocked: solved.length >= 1,
    },
    {
      id: "recon",
      title: "Recon Master",
      description: "Пройти трек «Разведка и доступ к данным»",
      unlocked: byTrack.recon ? byTrack.recon.complete : false,
    },
    {
      id: "auth",
      title: "Auth Breaker",
      description: "Пройти трек «Аутентификация»",
      unlocked: byTrack.auth ? byTrack.auth.complete : false,
    },
    {
      id: "tokens",
      title: "Token Forger",
      description: "Закрыть все задания про JWT",
      unlocked: byTrack.tokens ? byTrack.tokens.complete : false,
    },
    {
      id: "injection",
      title: "Injection Master",
      description: "Пройти трек «Серверные инъекции»",
      unlocked: byTrack.injection ? byTrack.injection.complete : false,
    },
    {
      id: "client",
      title: "Client Side",
      description: "Пройти трек «Клиент, логика и состояние»",
      unlocked: byTrack.client ? byTrack.client.complete : false,
    },
    {
      id: "clean",
      title: "No Hints",
      description: "Закрыть 5 заданий, не открывая подсказки",
      unlocked: noHint.length >= 5,
    },
    {
      id: "half",
      title: "Halfway There",
      description: "Пройти половину стенда",
      unlocked: list.length > 0 && solved.length >= Math.ceil(list.length / 2),
    },
    {
      id: "legend",
      title: "Full Clear",
      description: "Закрыть все задания на стенде",
      unlocked: list.length > 0 && solved.length === list.length,
    },
  ];
}

export function emptyState() {
  return "Ещё нет решённых заданий.";
}
