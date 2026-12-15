const express = require("express");
const { one, pool } = require("../db");
const { requireUser } = require("../auth");
const { makeCodec, update, cookieOptions, EMPTY } = require("../academy-progress-cookie");

const router = express.Router();

function academyFailure(res, error) {
  console.error("Academy request failed", error.code || error.name);
  return res.status(500).json({ error: "Не удалось загрузить данные обучения. Повторите попытку через минуту." });
}

const codec = makeCodec(process.env.ACADEMY_PROGRESS_SECRET);
const allowLoopback = process.env.ACADEMY_PROGRESS_ALLOW_INSECURE_LOOPBACK === "1";

function readProgress(req, res, next) {
  res.set("Cache-Control", "private, no-store");
  if (!codec) return res.status(503).json({ error: "Хранилище прогресса пока не настроено." });
  req.academyProgress = codec.read(req.cookies);
  return next();
}

function saveProgress(req, res, id, action) {
  const [taskId, row] = update(req.academyProgress, id, action);
  const [name, value] = codec.write(taskId, row);
  res.cookie(name, value, cookieOptions(req, allowLoopback));
}

async function activeCatalog() {
  const result = await pool.query(
    `SELECT id, slug, title, service, category, difficulty, description, order_index
       FROM academy.challenges WHERE is_active = TRUE ORDER BY order_index`
  );
  return result.rows;
}

function view(row, map) {
  const [solvedAt, hints] = map.get(Number(row.id)) || EMPTY;
  return { ...row, is_solved: solvedAt > 0, solved_at: solvedAt ? new Date(solvedAt * 1000).toISOString() : null, hints_used: hints };
}

function summarize(rows) {
  const total = rows.length;
  const solved = rows.filter(row => row.is_solved).length;
  return { total, solved, percent: total ? Math.round((1000 * solved) / total) / 10 : 0 };
}

router.get("/challenges", requireUser, readProgress, async (req, res) => {
  try {
    const rows = await activeCatalog();
    return res.json({ challenges: rows.map(row => view(row, req.academyProgress)) });
  } catch (error) {
    return academyFailure(res, error);
  }
});

router.get("/progress", requireUser, readProgress, async (req, res) => {
  try {
    const rows = (await activeCatalog()).map(row => view(row, req.academyProgress));
    const groups = new Map();
    for (const row of rows) {
      const group = groups.get(row.service) || { service: row.service, total: 0, solved: 0 };
      group.total++;
      if (row.is_solved) group.solved++;
      groups.set(row.service, group);
    }
    const byService = [...groups.values()].sort((a, b) => a.service.localeCompare(b.service));
    const recent = rows.filter(row => row.is_solved)
      .sort((a, b) => b.solved_at.localeCompare(a.solved_at))
      .slice(0, 5).map(({ slug, title, solved_at }) => ({ slug, title, solved_at }));
    return res.json({ ...summarize(rows), byService, recent });
  } catch (error) {
    return academyFailure(res, error);
  }
});

router.get("/challenges/:slug/hints", requireUser, readProgress, async (req, res) => {
  try {
    const challenge = await one(
      "SELECT id, hint_1, hint_2 FROM academy.challenges WHERE slug = $1 AND is_active = TRUE",
      [req.params.slug]
    );
    if (!challenge) {
      return res.status(404).json({ error: "challenge not found" });
    }
    saveProgress(req, res, challenge.id, "hint");
    const level = Number(req.query.level || 1);
    return res.json({
      hint_1: challenge.hint_1,
      hint_2: level >= 2 ? challenge.hint_2 : null,
    });
  } catch (error) {
    return academyFailure(res, error);
  }
});

router.post("/challenges/:slug/reveal", requireUser, readProgress, async (req, res) => {
  try {
    const challenge = await one(
      `SELECT id, solution_payload, vulnerable_code, secure_code
       FROM academy.challenges WHERE slug = $1 AND is_active = TRUE`,
      [req.params.slug]
    );
    if (!challenge) {
      return res.status(404).json({ error: "challenge not found" });
    }
    saveProgress(req, res, challenge.id, "reveal");
    return res.json({
      solution_payload: challenge.solution_payload,
      vulnerable_code: challenge.vulnerable_code,
      secure_code: challenge.secure_code,
    });
  } catch (error) {
    return academyFailure(res, error);
  }
});

router.post("/challenges/:slug/solve", requireUser, readProgress, async (req, res) => {
  try {
    const challenge = await one(
      "SELECT id, flag FROM academy.challenges WHERE slug = $1 AND is_active = TRUE",
      [req.params.slug]
    );
    if (!challenge) {
      return res.status(404).json({ error: "challenge not found" });
    }
    const submitted = String(req.body.flag || "").trim();
    if (submitted !== challenge.flag) {
      saveProgress(req, res, challenge.id, "miss");
      return res.status(400).json({ solved: false, error: "wrong flag" });
    }
    const catalog = await activeCatalog();
    saveProgress(req, res, challenge.id, "solve");
    return res.json({ solved: true, progress: summarize(catalog.map(row => view(row, req.academyProgress))) });
  } catch (error) {
    return academyFailure(res, error);
  }
});

module.exports = router;
