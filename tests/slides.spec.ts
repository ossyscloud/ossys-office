// LibreOffice on the desktop (components/ossys-office): a presentation converted in a Terminal, then the Filer opening
// .pptx, .ppt and .odp through Office/!Slides, which has LibreOffice make a PDF that the PDF application's viewer
// (ossys-agpl's mutool view) shows. deck.odp is tests/fixtures/deck.odp (made by make.py), typed in as base64.
import { expect, test } from "@playwright/test";
import { boot, item, openTerminal, sh, viewer } from "@ossys/test-kit/e2e";

const DECK = "UEsDBBQAAAAAAAAAIQAzJqyoLwAAAC8AAAAIAAAAbWltZXR5cGVhcHBsaWNhdGlvbi92bmQub2FzaXMub3BlbmRvY3VtZW50LnByZXNlbnRhdGlvblBLAwQUAAAACAAAACEAmQd4Y4cBAAC3BQAACwAAAGNvbnRlbnQueG1szVTBboMwDP2VKHfG2k5aFQE9bOq1h3YfQImBaJAgElr4+zmBMjqtK9qppyTPfo7t5yTYtGVBTlBroWRIF0/PlIBMFBcyC+nHYeut6SYKVJqKBBhXSVOCNF6ipMGVIFlq1ltD2tSSqVgLzWRcgmYmYaoCeWGxqTdzV/WINl0xm+6cp2wDrZlLtr5TLq/j81yu9cWuTOmpmktudeGlCvtWVrERx+sK9CmbXf0puxGkqkGjHxqskPOiTTl9rEGcyUCs6Ch/3BhVonPiORG0P1qOinfjYRo1CmzbWBVnQNzOphNSe17QHiljbaD2LOT11ndI46YwdCCnNaIEK2dtSJdJSd2+m+zPgpsczy8XIAeR5TgVKwSGKFZ676jaKHBDUBG3uEKGaw/CFECj3X7fabJztQR+7xwF/o8g/ndq99J8vZvm+naa0VbU2hBdCA6oDjE5YOaIcEg+Z6bnjxr8IcfyQeXYA342vG/AA8jxpiQ+DgOcCKmtJm5c/iGE/+tr8a8elH/j342+AFBLAwQUAAAACAAAACEAXW3xkHABAAA0BAAACgAAAHN0eWxlcy54bWyNU8tugzAQ/BXkO6FplDaygFyq3ir1kH6AYwxY8ku2yaNfXxscMLSVuCDY3Zmd8Zj8eOMsuRBtqBQF2G6eQEIElhUVTQG+Tu/pARzLXNY1xQRWEnecCJsae2fEJA4rDByaBei0gBIZaqBAnBhoMZSKiAcIxtOw3zRUerK18H44Rltys2vBfjbGVhpd12L9rDuUGF7LteCbYWktUyy5Qpae5w7MpVnt/tL8Q6I0MW7ONXyO69hizMAVwonuww6M6Q+hl/kQQf9Mhne/pAAnahkBoVQjTtm9AApp1GikWvAA+hBSpZ0ebam7RLV0B+nvFP12JLsXZcFYuxLatC7es2QVyMo8i3a7r4Ww8Ik6K7kzhdO5YoUakjJ0l52d6f782II/ZhYa+86VVrYtwPMBczAW2yByu9+87n0jUGnqHEhNp1gYEpXBSJHIS7RxcvTbQmhwZCzRC2Oh6Jlmxt5IjTpmR0GRt8l5Nm1dkGd///XlD1BLAwQUAAAACAAAACEA46Q1w7wAAADGAQAAFQAAAE1FVEEtSU5GL21hbmlmZXN0LnhtbJWR0QrCMAxFf2XkfaviixSrb36BfkDpMi20aVkycX9vHagTEfSpDbn3noRsdtcYqgv27BMZWDYLqJBcaj2dDBwP+3oNu+0mWvIdsujHpyo24mdpYOhJJ8ueNdmIrMXplJHa5IaIJPpdryfQs5rxVzCjdT5gXdz9+NJ2Qwh1tnI2oGYREVtvaxkzGrA5B++slEh1obaZ5mrm4zS5Ry7vpAH1O9Ilkru/rPMFLngVdW//kcoyBuQfQ9XHMbY3UEsBAhQDFAAAAAAAAAAhADMmrKgvAAAALwAAAAgAAAAAAAAAAAAAAIABAAAAAG1pbWV0eXBlUEsBAhQDFAAAAAgAAAAhAJkHeGOHAQAAtwUAAAsAAAAAAAAAAAAAAIABVQAAAGNvbnRlbnQueG1sUEsBAhQDFAAAAAgAAAAhAF1t8ZBwAQAANAQAAAoAAAAAAAAAAAAAAIABBQIAAHN0eWxlcy54bWxQSwECFAMUAAAACAAAACEA46Q1w7wAAADGAQAAFQAAAAAAAAAAAAAAgAGdAwAATUVUQS1JTkYvbWFuaWZlc3QueG1sUEsFBgAAAAAEAAQA6gAAAIwEAAAAAA==";

test("a presentation converted in a Terminal, and .pptx, .ppt and .odp double-clicked, shown by the PDF application", async ({ page }) => {
  test.setTimeout(240_000);
  await boot(page);
  const term = await openTerminal(page);
  await sh(page, term, `echo ${DECK} | base64 -d > /home/deck.odp`);
  expect(await sh(page, term, "cd /home && soffice --convert-to pdf deck.odp >/dev/null; echo rc=$?", 120_000)).toContain("rc=0");
  // (Compared without white space: the Terminal's text is read as the screen shows it.)
  const read = (await sh(page, term, "mutool info deck.pdf | grep Pages; mutool draw -q -F txt deck.pdf", 60_000)).replace(/\s+/g, "");
  expect(read).toContain("Pages:2");
  expect(read).toContain("OSSysOfficeFirstslideofthetestdeckSecondslideConvertedinsideOSSys");
  expect(await sh(page, term, "soffice --convert-to pptx deck.odp >/dev/null && soffice --convert-to ppt deck.odp >/dev/null; echo rc=$?", 120_000)).toContain("rc=0");
  await term.locator(".close").click();
  await page.locator('#iconbar .icon[data-icon-name="Files"]').click();
  for (const name of ["deck.pptx", "deck.ppt", "deck.odp"]) {
    await item(viewer(page, "/home"), name).dblclick();
    const win = page.locator('.window[data-kind="canvas"]').filter({ has: page.locator(".title", { hasText: /^deck\.pdf - 1\/2/ }) });
    await expect(win).toBeVisible({ timeout: 120_000 });
    await win.locator(".close").click();
    await expect(win).toHaveCount(0, { timeout: 20_000 });
  }
});
