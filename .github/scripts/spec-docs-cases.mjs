import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { Window } from "happy-dom";
import { parse } from "yaml";

const read = (path) => readFileSync(path, "utf8");
const window = new Window({ settings: {
  disableJavaScriptEvaluation: true, disableJavaScriptFileLoading: true,
  disableCSSFileLoading: true, disableIframePageLoading: true,
}});
const parser = new window.DOMParser();
const root = "docs/spec/";
const documents = new Map(readdirSync(root).filter(name => name.endsWith(".html")).map(name =>
  [name, parser.parseFromString(read(root + name), "text/html")]));
const menu = documents.get("index.html");
const links = doc => Array.from(doc.querySelectorAll("a[href]"), a => a.getAttribute("href"));
const targets = new Set(links(menu));
const readme = read("README.md");

for (const [name, doc] of documents) {
  test(name + " のリンクと画面 ID", () => {
    assert.ok(readme.includes("](" + root + name + ")"), name + " が README にありません");
    const ids = new Set();
    for (const element of doc.querySelectorAll("[id]")) {
      assert.ok(element.id && !ids.has(element.id), "空または重複した ID " + element.id);
      ids.add(element.id);
    }
    for (const href of links(doc)) {
      if (/^https?:\/\//.test(href)) {
        continue;
      }
      const [file, id] = href.split("#");
      const target = documents.get(file || name);
      assert.ok(target, href);
      if (id) {
        assert.ok(target.getElementById(decodeURIComponent(id)), href);
      }
    }
    for (const scene of doc.querySelectorAll(".jump")) {
      assert.ok(scene.id && targets.has(name + "#" + scene.id), "目次にない画面 " + scene.id);
    }
  });
}

test("GitHub Actions の参照は公式かつコミット固定", () => {
  const directory = ".github/workflows/";
  for (const name of readdirSync(directory).filter(name => /\.ya?ml$/.test(name))) {
    const workflow = parse(read(directory + name));
    const steps = Object.values(workflow.jobs).flatMap(job => [job, ...(job.steps ?? [])]);
    for (const step of steps) {
      if (step.uses) {
        assert.match(step.uses, /^actions\/[\w-]+@[a-f0-9]{40}$/, name);
      }
    }
  }
});
