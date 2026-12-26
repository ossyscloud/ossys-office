// LibreOffice's headless conversion (components/ossys-office/ports/libreoffice) on the whole stack in Node: a small
// presentation as .odp and as .pptx (tests/fixtures, made by make.py), and a .ppt made from the .odp inside OSSys,
// each converted to PDF, which must have the deck's two pages and its text (read back by MuPDF's mutool, when
// ossys-agpl is built). Skipped when LibreOffice is not built (OSSYS_LIBREOFFICE=1 pnpm ports libreoffice).
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { bootStack, FsOpenFlags, out, type Stack } from "@ossys/test-kit";

const built = (p: string) => existsSync(new URL(p, out));
const ready = built("usr/libexec/libreoffice/program/soffice.bin") && built("etc/fonts/fonts.conf");
const mutool = built("usr/bin/mutool");
const fixtures = new URL("fixtures/", import.meta.url);

/** Every file under a directory of the ports' output, by its path in the image. */
function tree(dir: string): string[] {
  if (!built(dir)) return [];
  return (readdirSync(new URL(dir, out), { recursive: true, withFileTypes: true }) as import("node:fs").Dirent[])
    .filter((e) => e.isFile())
    .map((e) => `${e.parentPath}/${e.name}`.slice(new URL(".", out).pathname.length));
}

function files(): Record<string, URL> {
  const f: Record<string, URL> = {};
  for (const name of ["bash", "sh", "grep"]) f[`bin/${name}`] = new URL(`bin/${name}`, out);
  for (const name of readFileSync(new URL("coreutils.names", out), "utf8").split("\n").filter(Boolean)) f[`bin/${name}`] = new URL("bin/coreutils", out);
  for (const p of ["usr/bin/soffice", ...(mutool ? ["usr/bin/mutool"] : []), "etc/fonts/fonts.conf",
    ...tree("usr/libexec/libreoffice/"), ...tree("usr/share/fonts/liberation/"), ...tree("usr/share/fonts/dejavu/"), ...tree("usr/lib/fontconfig/")]) {
    f[p] = new URL(p, out);
  }
  f["tmp/deck.odp"] = new URL("deck.odp", fixtures);
  f["tmp/deck.pptx"] = new URL("deck.pptx", fixtures);
  return f;
}

let s: Stack;

beforeAll(async () => {
  if (!ready) return;
  // (As a user with a name: LibreOffice finds the user's configuration directory, where its profile goes, by getpwuid.)
  s = await bootStack(files(), {}, { mounts: "/=memfs /dev=devfs /proc=procfs", user: { name: "user", uid: 1000, gid: 1000 } });
}, 300_000);

/** Runs a script with bash from the Supervisor and returns what it printed. */
async function bash(script: string, timeout: number): Promise<string> {
  const f = await s.root.openAtAsync("tmp/script.sh", FsOpenFlags.write | FsOpenFlags.create | FsOpenFlags.truncate, 0o644);
  if (!f.ok) throw new Error(f.error);
  await f.value.writeAsync(new TextEncoder().encode(`cd /tmp\nexport HOME=/home\n${script}\n`));
  await f.value.dropAsync();
  return s.run("/bin/bash /tmp/script.sh", timeout);
}

describe.skipIf(!ready)("LibreOffice, headless", () => {
  it("converts .odp, .pptx and a .ppt it made to PDF, with the deck's pages and text", async () => {
    const said = await bash([
      "soffice --convert-to pdf --outdir /tmp/odp deck.odp >/dev/null 2>&1; echo odp=$?",
      "soffice --convert-to pdf --outdir /tmp/pptx deck.pptx >/dev/null 2>&1; echo pptx=$?",
      "soffice --convert-to ppt --outdir /tmp/ppt deck.odp >/dev/null 2>&1 && soffice --convert-to pdf --outdir /tmp/ppt /tmp/ppt/deck.ppt >/dev/null 2>&1; echo ppt=$?",
      "for d in odp pptx ppt; do head -c 5 $d/deck.pdf; echo; done",
      ...(mutool ? ["for d in odp pptx ppt; do mutool info $d/deck.pdf 2>/dev/null | grep '^Pages'; mutool draw -q -F txt $d/deck.pdf 2>/dev/null | tr -s ' \\n' ' '; echo; done"] : []),
    ].join("\n"), 900_000);
    expect(said).toContain("odp=0\npptx=0\nppt=0\n%PDF-\n%PDF-\n%PDF-\n");
    if (mutool) {
      const pages = said.match(/^Pages: \d+$/gm) ?? [];
      expect(pages).toEqual(["Pages: 2", "Pages: 2", "Pages: 2"]);
      for (const words of ["OSSys Office", "First slide of the test deck", "Second slide", "Converted inside OSSys"]) {
        expect(said.split(words).length - 1).toBe(3);
      }
    }
  }, 900_000);
});
