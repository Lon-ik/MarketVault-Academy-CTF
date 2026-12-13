import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TRACKS, CATEGORY_MODULES } from "../../services/frontend/src/learn.js";
import { completedTracks, scoreFor, maxScoreFor } from "../../services/frontend/src/game.js";
import { nextLesson, practice } from "../../services/frontend/src/study.js";
import { primers } from "../../services/frontend/src/primers.js";
import { examples } from "../../services/frontend/src/examples.js";

const lessons = JSON.parse(readFileSync(new URL("./lessons.json", import.meta.url), "utf8"));
const sequence = TRACKS.flatMap(track => track.slugs);
assert.equal(TRACKS.length, 5);
assert.equal(lessons.length, 32);
assert.equal(new Set(sequence).size, sequence.length, "A lesson must occur only once");
assert.deepEqual(sequence.slice().sort(), lessons.map(item => item.slug).sort());
assert.deepEqual(Object.keys(primers).sort(), sequence.slice().sort());
assert.deepEqual(Object.keys(examples).sort(), sequence.slice().sort());
assert.equal(new Set(Object.values(examples).map(example => example.question)).size, sequence.length);

for (const { slug, category } of lessons) {
  const [question, answer] = primers[slug];
  const topic = examples[slug];
  assert.equal(typeof topic.answer, "boolean");
  assert.ok([topic.term, topic.meaning, topic.situation, topic.question, topic.explanation].every(text => text.trim()), slug);
  assert.ok(question.trim() && answer.trim() && question !== answer, slug);
  assert.ok(CATEGORY_MODULES[category].check.length && CATEGORY_MODULES[category].defense.length, category);
}
for (const track of TRACKS) {
  const quiz = practice[track.id];
  assert.ok(quiz.goal && quiz.question);
  assert.equal(quiz.choices.length, 3);
  assert.equal(quiz.choices.filter(([, , correct]) => correct).length, 1);
  assert.ok(quiz.choices.every(([option, feedback]) => option && feedback));
}
assert.equal(completedTracks(lessons), 0);
assert.equal(nextLesson([]), undefined);
assert.equal(nextLesson(lessons, sequence.at(-1)).slug, sequence[0]);
assert.equal(nextLesson(lessons, sequence[0]).slug, sequence[1]);
assert.equal(nextLesson([lessons[0]], lessons[0].slug), undefined);
for (const [i, track] of TRACKS.entries()) {
  for (const slug of track.slugs) {
    const next = nextLesson(lessons);
    assert.equal(next.slug, slug);
    next.is_solved = true;
  }
  assert.equal(completedTracks(lessons), i + 1);
}
assert.equal(nextLesson(lessons), undefined);
assert.equal(scoreFor(lessons), maxScoreFor(lessons));
console.log("32 unique lessons, 5 tracks, primers, self-check feedback, progression and XP OK");
