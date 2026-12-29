"""Cargo の resolver が再検査しないロック済みの直接・間接依存をビルド前に検査する。"""

import datetime as dt
import json
import re
import sys
import time
import tomllib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.request import Request, urlopen

CRATES_IO = "registry+https://github.com/rust-lang/crates.io-index"
WAIT = dt.timedelta(days=7)


def index_path(name):
    if not re.fullmatch(r"[A-Za-z0-9_-]+", name):
        raise ValueError(f"不正なクレート名 {name!r}")
    name = name.lower()
    size = len(name)
    if size < 3:
        return f"{size}/{name}"
    if size == 3:
        return f"3/{name[0]}/{name}"
    return f"{name[:2]}/{name[2:4]}/{name}"


def release_fields(line):
    # 全バージョンの依存グラフをメモリに保持しない。
    entry = json.loads(line)
    return {key: entry.get(key) for key in ("name", "vers", "pubtime", "cksum")}


def fetch(name):
    url = "https://index.crates.io/" + index_path(name)
    request = Request(url, headers={"User-Agent": "ml-composer-cooldown/1.0"})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=15) as response:
                return [release_fields(line) for line in response]
        except OSError:
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)


def check_version(package, release, now):
    label = f"{package['name']}@{package['version']}"
    if not release or not release.get("pubtime"):
        raise ValueError(f"{label} の公開日時を確認できません")
    if not release.get("cksum") or package.get("checksum") != release["cksum"]:
        raise ValueError(f"{label} のチェックサムが crates.io と一致しません")
    published = dt.datetime.fromisoformat(release["pubtime"])
    if published.tzinfo is None:
        raise ValueError(f"{label} の公開日時にタイムゾーンがありません")
    ready = published + WAIT
    if now < ready:
        raise ValueError(f"{label} は公開から7日未満です。利用可能日時 {ready.isoformat()}")


def check(packages, now, lookup=fetch):
    external = [p for p in packages if "source" in p]
    for package in external:
        if package["source"] != CRATES_IO:
            raise ValueError(f"{package['name']} は crates.io 以外の取得元です")
    names = sorted({p["name"] for p in external})
    with ThreadPoolExecutor(max_workers=6) as pool:
        rows = pool.map(lookup, names)
        releases = {(r["name"], r["vers"]): r for versions in rows for r in versions}
    for package in external:
        release = releases.get((package["name"], package["version"]))
        check_version(package, release, now)
    return len(external)


if __name__ == "__main__":
    try:
        lock = tomllib.loads(Path("Cargo.lock").read_text(encoding="utf-8"))
        count = check(lock["package"], dt.datetime.now(dt.UTC))
        print(f"Cargo.lock の待機期間を確認しました（外部依存 {count} 件）")
    except (ValueError, KeyError, OSError) as error:
        sys.exit(f"Rust の依存検査に失敗しました。{error}")
