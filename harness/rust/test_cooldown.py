"""外部レジストリに接続せずに、実際の設定とロック済み依存の拒否条件を確かめる。"""

import datetime as dt
import tomllib
import unittest
from pathlib import Path
from unittest.mock import Mock

from cooldown import CRATES_IO, check, index_path

NOW = dt.datetime(2026, 8, 8, tzinfo=dt.UTC)
PACKAGE = dict(name="example", version="1.0.0", source=CRATES_IO, checksum="a" * 64)
RELEASE = dict(name="example", vers="1.0.0", cksum="a" * 64, pubtime="2026-08-01T00:00:00Z")


class Cooldown(unittest.TestCase):
    def test_resolver_settings(self):
        path = Path(__file__).resolve().parents[2] / ".cargo/config.toml"
        config = tomllib.loads(path.read_text(encoding="utf-8"))
        self.assertEqual(config["registry"]["global-min-publish-age"], "7 days")
        self.assertEqual(config["resolver"]["incompatible-publish-age"], "deny")

    def test_index_layout(self):
        self.assertEqual([index_path(n) for n in ("A", "ab", "Abc", "test-crate")],
                         ["1/a", "2/ab", "3/a/abc", "te/st/test-crate"])

    def test_local_workspaces_need_no_lookup(self):
        lookup = Mock()
        check([{"name": "ml-composer"}], NOW, lookup)
        lookup.assert_not_called()

    def test_seven_days_is_accepted(self):
        check([PACKAGE], NOW, lambda _: [RELEASE])

    def test_one_second_early_is_rejected_even_for_a_locked_transitive_version(self):
        parent = dict(PACKAGE, version="2.0.0", dependencies=["example 1.0.0"])
        child = dict(RELEASE, pubtime="2026-08-01T00:00:01Z")
        lookup = Mock(return_value=[child, dict(RELEASE, vers="2.0.0")])
        with self.assertRaisesRegex(ValueError, "example@1.0.0.*7日未満"):
            check([parent, PACKAGE], NOW, lookup)
        lookup.assert_called_once_with("example")

    def test_missing_or_invalid_evidence_is_rejected(self):
        for rows in ([], [dict(RELEASE, pubtime=None)], [dict(RELEASE, cksum="b" * 64)],
                     [dict(RELEASE, pubtime="2026-08-01T00:00:00")]):
            with self.subTest(rows=rows), self.assertRaises(ValueError):
                check([PACKAGE], NOW, lambda _: rows)

    def test_lookup_failure_stops_check(self):
        with self.assertRaises(OSError):
            check([PACKAGE], NOW, Mock(side_effect=OSError("offline")))

    def test_non_registry_sources_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "取得元"):
            check([dict(PACKAGE, source="git+https://example.invalid/repo")], NOW)
