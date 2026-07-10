import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("sidebar link follows the host collapse state", async () => {
  const ui = await readFile(new URL("../src/ui/index.js", import.meta.url), "utf8");
  assert.match(ui, /MessageSquareIcon/);
  assert.match(ui, /ResizeObserver/);
  assert.match(ui, /width <= 80/);
  assert.match(ui, /ac-sidebar-label-collapsed/);
  assert.match(ui, /useHostNavigation/);
  assert.doesNotMatch(ui, /h\("span", \{ style: \{ fontSize: "15px" \} \}, "\\uD83D\\uDCAC"\)/);
});
