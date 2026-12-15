import asyncio
import importlib.util
import os
import sqlite3
import unittest
from pathlib import Path
from unittest.mock import patch

path = Path(__file__).with_name("demo_profile_reset.py")
spec = importlib.util.spec_from_file_location("demo_profile_reset", path)
reset = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reset)


class GuardTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.db = sqlite3.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.executescript("ATTACH ':memory:' AS auth; CREATE TABLE auth.users(id TEXT PRIMARY KEY, username TEXT, role TEXT, email TEXT UNIQUE, password_hash TEXT); CREATE TABLE progress(value TEXT); INSERT INTO progress VALUES ('complete');")
        self.add_account(reset.DEMO_ID, "student", "student", "changed@example.invalid", "unchanged")
        self.add_account("two", "other", "student", "untouched@example.invalid", "other hash")

    def add_account(self, *values):
        self.db.execute("INSERT INTO auth.users VALUES (?, ?, ?, ?, ?)", values)

    async def run_query(self, query, *params):
        # SQLite executes the same predicates and write; no PostgreSQL row lock emulation.
        statement = query.replace("::text::uuid", "").replace("FOR UPDATE OF account SKIP LOCKED", "")
        for i in range(1, 5):
            statement = statement.replace(f"${i}", f"?{i}")
        self.db.execute(statement, params)
        return self.db.execute("SELECT changes()").fetchone()[0]

    async def test_only_demo_email_repaired_idempotently(self):
        self.assertEqual(await reset.restore_demo_email(self.run_query), 1)
        self.assertEqual(await reset.restore_demo_email(self.run_query), 0)
        self.assertEqual(self.db.execute("SELECT email, password_hash FROM auth.users ORDER BY id").fetchall(),
                         [(reset.DEMO_EMAIL, "unchanged"), ("untouched@example.invalid", "other hash")])
        self.assertEqual(self.db.execute("SELECT value FROM progress").fetchone(), ("complete",))

    async def test_collision_and_role_mismatch_fail_closed(self):
        self.db.execute("UPDATE auth.users SET email=? WHERE id='two'", (reset.DEMO_EMAIL,))
        self.assertEqual(await reset.restore_demo_email(self.run_query), 0)
        self.db.execute("UPDATE auth.users SET role='admin' WHERE id=?", (reset.DEMO_ID,))
        self.db.execute("UPDATE auth.users SET email='other@example.invalid' WHERE id='two'")
        self.assertEqual(await reset.restore_demo_email(self.run_query), 0)

    async def test_disabled_default_and_cancellable_runner(self):
        with patch.dict(os.environ, {}, clear=True):
            self.assertIsNone(reset.start_demo_profile_reset(self.run_query))
        with patch.dict(os.environ, {"DEMO_PROFILE_RESET_ENABLED":"1"}, clear=True):
            task = reset.start_demo_profile_reset(self.run_query)
            self.assertIsNotNone(task)
            await reset.stop_demo_profile_reset(task)
            self.assertTrue(task.done())
        self.assertEqual(reset.INTERVAL_SECONDS, 300)


if __name__ == "__main__":
    unittest.main()
