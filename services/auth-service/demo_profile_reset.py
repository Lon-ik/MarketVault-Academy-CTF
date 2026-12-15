"""Opt-in housekeeping for one built-in demo fixture. No HTTP entry point."""
import asyncio
import logging
import os

DEMO_ID = "11111111-1111-1111-1111-111111111111"
DEMO_USERNAME = "student"
DEMO_ROLE = "student"
DEMO_EMAIL = "student@academy.local"
INTERVAL_SECONDS = 300
logger = logging.getLogger(__name__)

RESET_SQL = """
WITH target AS (
    SELECT account.id
    FROM auth.users AS account
    WHERE account.id = $1::text::uuid
      AND account.username = $2
      AND account.role = $3
      AND account.email IS DISTINCT FROM $4
      AND NOT EXISTS (
          SELECT 1 FROM auth.users AS other
          WHERE other.email = $4 AND other.id <> account.id
      )
    FOR UPDATE OF account SKIP LOCKED
)
UPDATE auth.users AS account
SET email = $4
FROM target
WHERE account.id = target.id
"""


async def restore_demo_email(execute):
    return await asyncio.wait_for(
        execute(RESET_SQL, DEMO_ID, DEMO_USERNAME, DEMO_ROLE, DEMO_EMAIL),
        timeout=5,
    )


async def _run(execute):
    while True:
        await asyncio.sleep(INTERVAL_SECONDS)
        try:
            await restore_demo_email(execute)
        except Exception as exc:
            # No email values or DB diagnostics in logs.
            logger.warning("Demo email restoration skipped (%s)", type(exc).__name__)


def start_demo_profile_reset(execute):
    if os.environ.get("DEMO_PROFILE_RESET_ENABLED") != "1":
        return None
    return asyncio.create_task(_run(execute), name="academy-demo-profile-reset")


async def stop_demo_profile_reset(task):
    if task is None:
        return
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass
