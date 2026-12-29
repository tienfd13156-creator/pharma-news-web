import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { FIGURES, figureImage, figureOf, otherFigure, type Figure } from "../lib/figures.ts";

const story = (title: string, summary = "", topic = "other", region = "vietnam") =>
  figureOf({ title, summary, topic, region } as Parameters<typeof figureOf>[0]);

test("nói về hoạt chất, nguyên liệu thì dùng phân tử", () => {
  assert.equal(story("Giá nguyên liệu làm thuốc tăng mạnh"), "artemisinin");
  assert.equal(story("Ấn Độ siết xuất khẩu API", "", "supply_chain", "world"), "penicillin");
  assert.equal(story("Hoạt chất aspirin khan hiếm"), "aspirin");
});

test("nói về thuốc thì dùng hình thuốc đúng dạng", () => {
  assert.equal(story("Thu hồi lô thuốc Meyer Vita BP", "Lô 0020 viên nén bao phim"), "tablet");
  assert.equal(story("Thu hồi thuốc chứa hoạt chất X", "Dạng viên nang."), "capsule");
  assert.equal(story("Nhật Bản phê duyệt Rynfobel", "Rynfobel 1 g truyền tĩnh mạch, một chất ức chế mới. Thuốc dùng cùng cefepim", "approval", "world"), "vial");
  assert.equal(story("FDA nhận hồ sơ intismeran", "Liệu pháp mRNA", "registration", "world"), "capsule");
});

test("nhắc thoáng qua vaccine thì không đổi hình, trùng mục trước thì tránh", () => {
  assert.equal(story("634 thuốc được cấp đăng ký", "65 thuốc và 1 vaccine đàm phán giá"), "tablet");
  assert.equal(story("Thêm vaccine cúm mới"), "vial");
  assert.equal(figureOf({ title: "634 thuốc", summary: "", topic: "registration", region: "vietnam" }, "tablet"), "capsule");
});

test("không nhắc tới thuốc thì dùng phân tử", () => {
  assert.equal(story("Thu hồi 41 mỹ phẩm", "Không áp dụng CGMP-ASEAN", "gmp_quality"), "artemisinin");
  assert.equal(story("Siết quảng cáo thuốc lá"), "artemisinin");
});

test("hình nào cũng có ảnh cho ô tin, và một tin luôn dùng một ảnh", () => {
  for (const figure of Object.keys(FIGURES) as Figure[])
    for (let i = 0; i < 20; i++) assert.ok(existsSync(`public${figureImage(figure, `tin-${i}`)}`));
  assert.equal(figureImage("vial", "tin-a"), figureImage("vial", "tin-a"));
});

test("hình thay thế: tin chung thì đổi, tin nêu đích danh thì giữ", () => {
  const s = (title: string, topic = "regulatory") => ({ title, summary: "", topic, region: "vietnam" }) as Parameters<typeof figureOf>[0];
  assert.equal(otherFigure(s("Luật mới"), "artemisinin"), "aspirin");
  assert.equal(otherFigure(s("Hoạt chất artemisinin tăng giá"), "artemisinin"), "artemisinin");
  assert.equal(otherFigure(s("634 thuốc được cấp phép", "registration"), "tablet"), "capsule");
});
