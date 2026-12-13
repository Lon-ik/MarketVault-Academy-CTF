#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

docker compose exec -T postgres sh -c 'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' <<'SQL'
BEGIN READ ONLY;
SELECT service, COUNT(*) AS active,
       COUNT(*) FILTER (WHERE btrim(hint_1) <> '' AND btrim(hint_2) <> ''
                         AND btrim(hint_1) <> btrim(hint_2)) AS both_hints,
       COUNT(*) FILTER (WHERE btrim(description) <> '' AND btrim(solution_payload) <> ''
                         AND btrim(vulnerable_code) <> '' AND btrim(secure_code) <> '') AS with_review
FROM academy.challenges
WHERE is_active
GROUP BY ROLLUP(service)
ORDER BY service NULLS LAST;

-- Browser identifiers are private. Only print totals.
SELECT COUNT(DISTINCT device_id) AS browsers,
       COUNT(*) FILTER (WHERE is_solved) AS solved,
       COUNT(*) FILTER (WHERE hints_used > 0) AS with_hints
FROM academy.device_progress;
COMMIT;
SQL
