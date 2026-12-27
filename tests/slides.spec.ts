// LibreOffice on the desktop (components/ossys-office): a presentation converted in a Terminal; a double-click on an .odp
// opening it in Impress; the file's menu entry View as PDF (Office/!Slides's !Boot, `filer openwith`) on .pptx, .ppt and
// .odp, which has LibreOffice make a PDF that the PDF application's viewer (ossys-agpl's mutool view) shows; and each of
// the applications Write, Sheets and Slides, double-clicked in /apps/Office, starting its module with a new document; and
// a drawing and a formula, double-clicked, opening in Diagrams (Draw) and Formula (Math). deck.odp, sketch.odg and sum.mml
// are tests/fixtures' (made by make.py), typed in as base64.
import { expect, test } from "@playwright/test";
import { boot, item, openTerminal, sh, viewer } from "@ossys/test-kit/e2e";

const DECK = "UEsDBBQAAAAAAAAAIQAzJqyoLwAAAC8AAAAIAAAAbWltZXR5cGVhcHBsaWNhdGlvbi92bmQub2FzaXMub3BlbmRvY3VtZW50LnByZXNlbnRhdGlvblBLAwQUAAAACAAAACEAmQd4Y4cBAAC3BQAACwAAAGNvbnRlbnQueG1szVTBboMwDP2VKHfG2k5aFQE9bOq1h3YfQImBaJAgElr4+zmBMjqtK9qppyTPfo7t5yTYtGVBTlBroWRIF0/PlIBMFBcyC+nHYeut6SYKVJqKBBhXSVOCNF6ipMGVIFlq1ltD2tSSqVgLzWRcgmYmYaoCeWGxqTdzV/WINl0xm+6cp2wDrZlLtr5TLq/j81yu9cWuTOmpmktudeGlCvtWVrERx+sK9CmbXf0puxGkqkGjHxqskPOiTTl9rEGcyUCs6Ch/3BhVonPiORG0P1qOinfjYRo1CmzbWBVnQNzOphNSe17QHiljbaD2LOT11ndI46YwdCCnNaIEK2dtSJdJSd2+m+zPgpsczy8XIAeR5TgVKwSGKFZ676jaKHBDUBG3uEKGaw/CFECj3X7fabJztQR+7xwF/o8g/ndq99J8vZvm+naa0VbU2hBdCA6oDjE5YOaIcEg+Z6bnjxr8IcfyQeXYA342vG/AA8jxpiQ+DgOcCKmtJm5c/iGE/+tr8a8elH/j342+AFBLAwQUAAAACAAAACEAXW3xkHABAAA0BAAACgAAAHN0eWxlcy54bWyNU8tugzAQ/BXkO6FplDaygFyq3ir1kH6AYwxY8ku2yaNfXxscMLSVuCDY3Zmd8Zj8eOMsuRBtqBQF2G6eQEIElhUVTQG+Tu/pARzLXNY1xQRWEnecCJsae2fEJA4rDByaBei0gBIZaqBAnBhoMZSKiAcIxtOw3zRUerK18H44Rltys2vBfjbGVhpd12L9rDuUGF7LteCbYWktUyy5Qpae5w7MpVnt/tL8Q6I0MW7ONXyO69hizMAVwonuww6M6Q+hl/kQQf9Mhne/pAAnahkBoVQjTtm9AApp1GikWvAA+hBSpZ0ebam7RLV0B+nvFP12JLsXZcFYuxLatC7es2QVyMo8i3a7r4Ww8Ik6K7kzhdO5YoUakjJ0l52d6f782II/ZhYa+86VVrYtwPMBczAW2yByu9+87n0jUGnqHEhNp1gYEpXBSJHIS7RxcvTbQmhwZCzRC2Oh6Jlmxt5IjTpmR0GRt8l5Nm1dkGd///XlD1BLAwQUAAAACAAAACEA46Q1w7wAAADGAQAAFQAAAE1FVEEtSU5GL21hbmlmZXN0LnhtbJWR0QrCMAxFf2XkfaviixSrb36BfkDpMi20aVkycX9vHagTEfSpDbn3noRsdtcYqgv27BMZWDYLqJBcaj2dDBwP+3oNu+0mWvIdsujHpyo24mdpYOhJJ8ueNdmIrMXplJHa5IaIJPpdryfQs5rxVzCjdT5gXdz9+NJ2Qwh1tnI2oGYREVtvaxkzGrA5B++slEh1obaZ5mrm4zS5Ry7vpAH1O9Ilkru/rPMFLngVdW//kcoyBuQfQ9XHMbY3UEsBAhQDFAAAAAAAAAAhADMmrKgvAAAALwAAAAgAAAAAAAAAAAAAAIABAAAAAG1pbWV0eXBlUEsBAhQDFAAAAAgAAAAhAJkHeGOHAQAAtwUAAAsAAAAAAAAAAAAAAIABVQAAAGNvbnRlbnQueG1sUEsBAhQDFAAAAAgAAAAhAF1t8ZBwAQAANAQAAAoAAAAAAAAAAAAAAIABBQIAAHN0eWxlcy54bWxQSwECFAMUAAAACAAAACEA46Q1w7wAAADGAQAAFQAAAAAAAAAAAAAAgAGdAwAATUVUQS1JTkYvbWFuaWZlc3QueG1sUEsFBgAAAAAEAAQA6gAAAIwEAAAAAA==";
const SKETCH = "UEsDBBQAAAAAAAAAIQCfAy7EKwAAACsAAAAIAAAAbWltZXR5cGVhcHBsaWNhdGlvbi92bmQub2FzaXMub3BlbmRvY3VtZW50LmdyYXBoaWNzUEsDBBQAAAAIAAAAIQBXNUkvVgEAAMkDAAALAAAAY29udGVudC54bWyNU8lugzAQ/RXLd0qTVFFkAVGlqNce0n6AYwZiCduIMQn8fW2W1EGKxAExy3vzmIXk2KmK3KBBaXRKN2/vlIAWJpe6TOnvz1d0oMcsMUUhBbDciFaBtpEw2ro3cWSNbMymtG00MxwlMs0VILOCmRr0zGIhmg1SYwRtX62mD+CQbaGza8keG3Lzht/Xcj3WTSWkF2YtucMqKoybm6q5lZfnDvBWru7+Vr4oUjeADucSfpHrqoWcsda0nOAgdvSxft5aoxxYRMMSMH5kLibv/69kHFSWeIPVvAQyWP5LUur9DR0jiqOFJvKhaMyeoOBtZelEbkBY4npmXUq3QtHB7gP7LnN7Telh9q8gy6s7h50LZMmw7jr7Pp97JCfJy4YrTOIpnMQPjUkOqkrWCLPiJpTcLyT3S8mPUPKTXExHuM7dQ6ayS+EpPLt+Cs5eDjF+GnH84k/M/gBQSwMEFAAAAAgAAAAhAF1t8ZBwAQAANAQAAAoAAABzdHlsZXMueG1sjVPLboMwEPwV5DuhaZQ2soBcqt4q9ZB+gGMMWPJLtsmjX18bHDC0lbgg2N2ZnfGY/HjjLLkQbagUBdhunkBCBJYVFU0Bvk7v6QEcy1zWNcUEVhJ3nAibGntnxCQOKwwcmgXotIASGWqgQJwYaDGUiogHCMbTsN80VHqytfB+OEZbcrNrwX42xlYaXddi/aw7lBhey7Xgm2FpLVMsuUKWnucOzKVZ7f7S/EOiNDFuzjV8juvYYszAFcKJ7sMOjOkPoZf5EEH/TIZ3v6QAJ2oZAaFUI07ZvQAKadRopFrwAPoQUqWdHm2pu0S1dAfp7xT9diS7F2XBWLsS2rQu3rNkFcjKPIt2u6+FsPCJOiu5M4XTuWKFGpIydJednen+/NiCP2YWGvvOlVa2LcDzAXMwFtsgcrvfvO59I1Bp6hxITadYGBKVwUiRyEu0cXL020JocGQs0QtjoeiZZsbeSI06ZkdBkbfJeTZtXZBnf//15Q9QSwMEFAAAAAgAAAAhAAZtx3+8AAAAwgEAABUAAABNRVRBLUlORi9tYW5pZmVzdC54bWyVkdEKwjAMRX9l5H2r4osUq29+gX5A6TIttGlZsuH+3jlwTkTQt4Tk3nNDdodbDEWPLftEBtbVCgokl2pPFwPn07HcwmG/i5Z8gyz6WRSjjHhuDXQt6WTZsyYbkbU4nTJSnVwXkUS/7+sJNHcL/gYWtMYHLEd1O7x2my6EMlu5GlALi4i1t6UMGQ3YnIN3VkZL1VNdTbmqZZzq0tp89Y5B/Y5zieShHU/5Aha8iXqM/3BlGQLyj6bq4xH7O1BLAQIUAxQAAAAAAAAAIQCfAy7EKwAAACsAAAAIAAAAAAAAAAAAAACAAQAAAABtaW1ldHlwZVBLAQIUAxQAAAAIAAAAIQBXNUkvVgEAAMkDAAALAAAAAAAAAAAAAACAAVEAAABjb250ZW50LnhtbFBLAQIUAxQAAAAIAAAAIQBdbfGQcAEAADQEAAAKAAAAAAAAAAAAAACAAdABAABzdHlsZXMueG1sUEsBAhQDFAAAAAgAAAAhAAZtx3+8AAAAwgEAABUAAAAAAAAAAAAAAIABaAMAAE1FVEEtSU5GL21hbmlmZXN0LnhtbFBLBQYAAAAABAAEAOoAAABXBAAAAAA=";
const SUM = "PG1hdGggeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzE5OTgvTWF0aC9NYXRoTUwiPjxtcm93PjxtaT5lPC9taT48bW8+PTwvbW8+PG1pPm08L21pPjxtc3VwPjxtaT5jPC9taT48bW4+MjwvbW4+PC9tc3VwPjwvbXJvdz48L21hdGg+Cg==";

test("a presentation converted in a Terminal, .odp opened in Impress by a double-click, and .pptx, .ppt and .odp shown by View as PDF", async ({ page }) => {
  test.setTimeout(240_000);
  await boot(page);
  const term = await openTerminal(page);
  test.skip(!(await sh(page, term, "test -x /usr/libexec/libreoffice/program/soffice.bin && echo yes || echo no")).includes("yes"), "no LibreOffice in the image");
  await sh(page, term, `echo ${DECK} | base64 -d > /home/deck.odp`);
  expect(await sh(page, term, "cd /home && soffice --convert-to pdf deck.odp >/dev/null; echo rc=$?", 120_000)).toContain("rc=0");
  // (Compared without white space: the Terminal's text is read as the screen shows it.)
  const read = (await sh(page, term, "mutool info deck.pdf | grep Pages; mutool draw -q -F txt deck.pdf", 60_000)).replace(/\s+/g, "");
  expect(read).toContain("Pages:2");
  expect(read).toContain("OSSysOfficeFirstslideofthetestdeckSecondslideConvertedinsideOSSys");
  expect(await sh(page, term, "soffice --convert-to pptx deck.odp >/dev/null && soffice --convert-to ppt deck.odp >/dev/null; echo rc=$?", 120_000)).toContain("rc=0");
  await term.locator(".close").click();
  await page.locator('#iconbar .icon[data-icon-name="Files"]').click();
  // A double-click opens the presentation in Impress.
  await item(viewer(page, "/home"), "deck.odp").dblclick();
  const impress = page.locator('.window[data-kind="canvas"]').filter({ has: page.locator(".titlebar .title", { hasText: /^deck\.odp — LibreOffice Impress$/ }) });
  await expect(impress).toBeVisible({ timeout: 600_000 });
  await impress.locator(".titlebar .close").click();
  await expect(impress).toHaveCount(0, { timeout: 120_000 });
  // File ▸ View as PDF: converted, and shown in the PDF application's viewer.
  for (const name of ["deck.pptx", "deck.ppt", "deck.odp"]) {
    await item(viewer(page, "/home"), name).click({ button: "right" });
    await page.locator(`.menu > .entry[data-text="File '${name}'"]`).hover();
    await page.locator('.menu .entry[data-text="View as PDF"]').click();
    const win = page.locator('.window[data-kind="canvas"]').filter({ has: page.locator(".title", { hasText: /^deck\.pdf - 1\/2/ }) });
    await expect(win).toBeVisible({ timeout: 120_000 });
    await win.locator(".close").click();
    await expect(win).toHaveCount(0, { timeout: 20_000 });
  }
});

test("Write, Sheets and Slides each start their LibreOffice module with a new document", async ({ page }) => {
  test.setTimeout(900_000);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await boot(page);
  const term = await openTerminal(page);
  test.skip(!(await sh(page, term, "test -x /usr/libexec/libreoffice/program/soffice.bin && echo yes || echo no")).includes("yes"), "no LibreOffice in the image");
  const types = await sh(page, term, "filer types | tr '\\t' =");
  for (const t of ["odt=/apps/Office/!Write/!Run", "csv=/apps/Office/!Sheets/!Run", "pptx=/apps/Office/!Slides/!Run"]) expect(types).toContain(t);
  await term.locator(".close").click();
  await page.locator('#iconbar .icon[data-icon-name="Apps"]').click();
  const apps = viewer(page, "/apps");
  await item(apps, "Office").dblclick();
  const office = viewer(page, "/apps/Office");
  for (const [app, module] of [["!Write", "Writer"], ["!Sheets", "Calc"], ["!Slides", "Impress"]]) {
    await item(office, app!).dblclick();
    const win = page.locator('.window[data-kind="canvas"]').filter({ has: page.locator(".titlebar .title", { hasText: new RegExp(`^Untitled \\d+ — LibreOffice ${module}$`) }) });
    await expect(win).toBeVisible({ timeout: 600_000 });
    await win.locator(".titlebar .close").click();
    await expect(win).toHaveCount(0, { timeout: 120_000 });
  }
});

test("a drawing opens in Diagrams and a formula in Formula by a double-click", async ({ page }) => {
  test.setTimeout(900_000);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await boot(page);
  const term = await openTerminal(page);
  test.skip(!(await sh(page, term, "test -x /usr/libexec/libreoffice/program/soffice.bin && echo yes || echo no")).includes("yes"), "no LibreOffice in the image");
  const types = await sh(page, term, "filer types | tr '\\t' =");
  for (const t of ["odg=/apps/Office/!Diagrams/!Run", "vsdx=/apps/Office/!Diagrams/!Run", "odf=/apps/Office/!Formula/!Run", "mml=/apps/Office/!Formula/!Run", "svg=/apps/!Paint/!Run"]) expect(types).toContain(t);
  await sh(page, term, `echo ${SKETCH} | base64 -d > /home/sketch.odg`);
  await sh(page, term, `echo ${SUM} | base64 -d > /home/sum.mml`);
  await term.locator(".close").click();
  await page.locator('#iconbar .icon[data-icon-name="Files"]').click();
  for (const [name, module] of [["sketch.odg", "Draw"], ["sum.mml", "Math"]]) {
    await item(viewer(page, "/home"), name!).dblclick();
    const win = page.locator('.window[data-kind="canvas"]').filter({ has: page.locator(".titlebar .title", { hasText: new RegExp(`^${name!.replace(".", "\\.")} — LibreOffice ${module}$`) }) });
    await expect(win).toBeVisible({ timeout: 600_000 });
    await win.locator(".titlebar .close").click();
    await expect(win).toHaveCount(0, { timeout: 120_000 });
  }
});
