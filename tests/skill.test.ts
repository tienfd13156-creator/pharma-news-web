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

test("ghi chú lượt chạy: câu đóng lượt khớp với câu lấy mốc quét và câu đọc danh sách theo dõi", () => {
  const skill = readFileSync(join(dirs[0], "SKILL.md"), "utf8");
  const closing = skill.match(/note = '([^']+)'\s*\|\| '([^']+)' \|\| \(\$td\$(.+?)\$td\$::jsonb\)::text/);
  assert.ok(closing, "không thấy câu đóng lượt chạy");
  const list = JSON.parse(closing[3]) as Record<string, unknown>[];
  const note = closing[1] + closing[2] + JSON.stringify(list);
  const patterns = [...skill.matchAll(/note like '([^']+)'/g)].map((m) => m[1]);
  assert.ok(patterns.some((p) => p.includes("theo-doi")) && patterns.includes("tim-nguon-tin:%"));
  for (const pattern of patterns) {
    const regex = pattern.split("%").map((part) => part.replace(/[[\]\\.*+?^${}()|]/g, "\\$&")).join("[^]*");
    assert.match(note, new RegExp(`^${regex}$`), pattern);
  }
  const reading = skill.match(/substring\(note from '([^']+)'\)/)?.[1];
  assert.deepEqual(JSON.parse(note.match(new RegExp(reading!, "s"))![1]), list);
  const columns = skill.match(/jsonb_to_recordset\(r\.ds\) as x\(([^)]+)\)/)![1].split(",").map((c) => c.trim().split(" ")[0]);
  assert.deepEqual(columns, Object.keys(list[0]), "câu đọc và câu ghi dùng tên trường khác nhau");
});
