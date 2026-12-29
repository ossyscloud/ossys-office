// LibreOffice Impress in a window of its own (components/ossys-office, GTK 3 on the desktop's X server): a presentation
// opened, its first slide's title typed over, saved as .odp (Ctrl+S) and as .pptx (Save As, the system's file chooser, then
// LibreOffice's question of keeping the format), each saved file then converted headless to a PDF that must hold the
// new text. deck.odp is tests/fixtures/deck.odp (made by make.py), typed in as base64. Skipped when the image has no
// LibreOffice (OSSYS_LIBREOFFICE=1 pnpm ports libreoffice).
import { readFileSync } from "node:fs";
import { expect, test, type Locator } from "@playwright/test";
import { boot, openTerminal, sh } from "@ossys/test-kit/e2e";

const DECK = readFileSync(new URL("fixtures/deck.odp", import.meta.url)).toString("base64");

/** The pixels of a canvas region, as numbers 0xRRGGBB. */
const rgb = (canvas: Locator, x: number, y: number, w: number, h: number) =>
  canvas.evaluate((c, r) => {
    const d = (c as HTMLCanvasElement).getContext("2d")!.getImageData(r.x, r.y, r.w, r.h).data;
    const out: number[] = [];
    for (let i = 0; i < d.length; i += 4) out.push((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!);
    return out;
  }, { x, y, w, h });

test("Impress: a presentation opened, a slide's title typed over, saved as .odp and as .pptx", async ({ page }) => {
  test.setTimeout(900_000);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await boot(page);
  const term = await openTerminal(page);
  test.skip(!(await sh(page, term, "test -x /usr/libexec/libreoffice/program/soffice.bin && echo yes || echo no")).includes("yes"), "no LibreOffice in the image");
  await sh(page, term, `echo ${DECK} | base64 -d > /home/deck.odp`);
  await sh(page, term, "soffice /home/deck.odp >/tmp/soffice.log 2>&1 &");

  const canvases = page.locator('.window[data-kind="canvas"]');
  const titled = (title: RegExp) => canvases.filter({ has: page.locator(".titlebar .title", { hasText: title }) });
  const impress = titled(/^deck\.odp — LibreOffice Impress$/);
  await expect(impress).toBeVisible({ timeout: 600_000 });
  const canvas = impress.locator("canvas");
  // The slide drawn: the deck's title box is green, at the top left of the slide in the middle of the window.
  const title = { x: 270, y: 270, w: 500, h: 80 };
  const green = (px: number[]) => px.filter((p) => (p >> 8 & 255) > 120 && (p >> 16) < 80 && (p & 255) < 80).length;
  await expect.poll(async () => green(await rgb(canvas, title.x, title.y, title.w, title.h)), { timeout: 120_000 }).toBeGreaterThan(10_000);
  await page.screenshot({ path: test.info().outputPath("impress-1-open.png") });

  // A double-click on the title's text edits it; its line is replaced by what is typed.
  const before = JSON.stringify(await rgb(canvas, title.x, title.y, title.w, title.h));
  const box = (await canvas.boundingBox())!;
  await page.mouse.dblclick(box.x + 330, box.y + 285);
  await page.waitForTimeout(2000);
  await page.keyboard.press("Home");
  await page.keyboard.press("Shift+End");
  // (Lower case: Playwright types a capital with no Shift held, which reaches an X program as the small letter. LibreOffice's
  // AutoCorrect makes the first letter a capital.)
  await page.keyboard.type("edited in ossys");
  await expect.poll(async () => JSON.stringify(await rgb(canvas, title.x, title.y, title.w, title.h)) !== before, { timeout: 60_000 }).toBe(true);
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await page.screenshot({ path: test.info().outputPath("impress-2-typed.png") });

  // Ctrl+S saves it as it is, .odp.
  await page.keyboard.press("Control+KeyS");

  // Save As (Ctrl+Shift+S): the system's file chooser (ADR 0164), the whole path typed as the name; its extension chooses the format. (Pressed
  // until the chooser comes: while LibreOffice saves, a bar in its status bar, it takes no keys.)
  const chooser = page.locator('.window[data-kind="icons"]').filter({ has: page.locator(".title", { hasText: / asks where to save a file$/ }) });
  await expect(async () => {
    if (!(await chooser.count())) await page.keyboard.press("Control+Shift+KeyS");
    await expect(chooser).toBeVisible({ timeout: 15_000 });
  }).toPass({ timeout: 300_000 });
  await chooser.locator('.toolbar input[data-name="name"]').fill("/home/deck2.pptx");
  await chooser.locator('.toolbar input[data-name="name"]').press("Enter");
  await expect(chooser).toHaveCount(0, { timeout: 60_000 });
  // LibreOffice asks whether to keep the format: a window with no title of its own, so called by its class, its PowerPoint button at the
  // right of its foot.
  const ask = titled(/^Soffice$/);
  await expect(ask).toBeVisible({ timeout: 60_000 });
  const a = (await ask.locator("canvas").boundingBox())!;
  await page.screenshot({ path: test.info().outputPath("impress-3-keep.png") });
  await page.mouse.click(a.x + a.width - 145, a.y + a.height - 32);
  await expect(titled(/^deck2\.pptx — LibreOffice Impress$/)).toBeVisible({ timeout: 120_000 });

  // Closed from its title bar; then each saved file is converted to a PDF that has the new title.
  await titled(/LibreOffice Impress$/).locator(".titlebar .close").click();
  await expect(titled(/LibreOffice Impress$/)).toHaveCount(0, { timeout: 120_000 });
  await term.locator(".titlebar .title").click();
  const mutool = (await sh(page, term, "test -x /usr/bin/mutool && echo yes || echo no")).includes("yes");
  const said = await sh(page, term, [
    "cd /home && soffice --convert-to pdf --outdir odp deck.odp >/dev/null 2>&1; soffice --convert-to pdf --outdir pptx deck2.pptx >/dev/null 2>&1",
    mutool ? "for f in odp/deck.pdf pptx/deck2.pdf; do mutool draw -q -F txt $f | head -2 | tr -s ' \\n' ' '; echo; done" : "head -c 5 odp/deck.pdf pptx/deck2.pdf",
  ].join("; "), 600_000);
  if (mutool) expect(said.replace(/\s+/g, " ")).toMatch(/Edited in ossys.*Edited in ossys/s);
  else expect(said.split("%PDF-").length - 1).toBe(2);
});
