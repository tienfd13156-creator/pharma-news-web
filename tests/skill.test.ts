import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";

const dirs = ["tim-nguon-tin", "duyet-tin"].map((name) => join(import.meta.dirname, "../.claude/skills", name));
const files = dirs.flatMap((dir) => readdirSync(dir).filter((f) => f.endsWith(".md")).map((f) => join(dir, f)));

/** Tên neo mà GitHub đặt cho mỗi đề mục. */
const anchors = (file: string) => [...readFileSync(file, "utf8").matchAll(/^#+ (.+)$/gm)]
  .map(([, title]) => title.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-"));

for (const file of files) {
  test(`liên kết trong ${file.split("/").slice(-2).join("/")} dẫn tới đúng chỗ`, () => {
    for (const [, link] of readFileSync(file, "utf8").matchAll(/\]\((?!https?:)([^)\s]+)\)/g)) {
      const [path, anchor] = link.split("#");
      const target = path ? resolve(dirname(file), path) : file;
      assert.ok(existsSync(target), `không có tệp: ${link}`);
      if (anchor) assert.ok(anchors(target).includes(anchor), `không có đề mục: ${link}`);
    }
  });
}
