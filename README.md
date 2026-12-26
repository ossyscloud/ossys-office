# ossys-office

LibreOffice for OSSys: a component of OSSys. LibreOffice's Impress, Writer,
Calc and Draw in windows of their own, drawn by GTK 3 on the desktop's X
server (`soffice --impress`, `soffice file.pptx`), and LibreOffice without
windows, `soffice --convert-to pdf`, which turns presentations (`.pptx`,
`.ppt`, `.odp`) and LibreOffice's other formats into PDF for the PDF
application (`!PDF`, in ossys-agpl) to show. ADR 0119 says how LibreOffice is
built for OSSys, ADR 0127 how its windows are.

Licence: MPL-2.0, as LibreOffice's own code is (LibreOffice is also offered
under LGPL-3.0-or-later, and the libraries it carries are under their own
licences). NOTICE says which files are under which licence.

Optional: an image built without it simply has no LibreOffice. It builds on
the base, on ossys-gnu (its autotools build LibreOffice's configure) and on
ossys-lgpl (GTK 3 and the libraries under it, which are linked into the
program, and the fonts and fontconfig set-up it draws text with).

## How it is built

`pnpm ports libreoffice`, in the base, runs `ports/libreoffice/build.sh`. It
fetches LibreOffice's release (pinned by SHA-256) and the releases of the
libraries LibreOffice carries, builds LibreOffice's own build tools for the
build machine, then LibreOffice itself with `lo-cc` and `lo-cxx` (the base's
ossys-cc and ossys-c++ with threads, C++ exceptions and setjmp as WebAssembly
exceptions), as one static program holding two of LibreOffice's VCL plugins,
GTK 3's for windows and the headless one, and stages it into the base's
cache (`.cache/ports`). It is linked with Binaryen's `--fpcast-emu`, as the
GTK applications are (adapters of 19 parameters), and takes GTK, GLib,
Pango, cairo, FreeType, fontconfig, libpng, zlib and X's libraries from the
GTK stack (one copy of each in the program); ICU, libxml2 and HarfBuzz stay
LibreOffice's own. `soffice` (`ports/libreoffice/soffice`) passes
`--headless` itself for `--convert-to`, `--print-to-file` and `--cat`, since
the program cannot fall back to the headless plugin when there is no display
as a dynamically linked LibreOffice does. `ossys.xcd` turns off the Welcome
window, the tip of the day and Impress's template chooser at the first
start. It is large: the build tree takes about 9 GB and about three
hours, and the recipe uses `.cache/ports/libreoffice-build` for it. The dev
container needs gperf, flex, bison, zip, unzip, xsltproc and bzip2
(`scripts/setup-dev.sh` installs them).

## Tests

    pnpm components check ossys-office

`tests/convert.test.ts` converts a small `.odp` and `.pptx` (and a `.ppt`
made from the `.odp` inside OSSys) to PDF on the whole stack in Node and
checks the PDF's pages and text; it is skipped when LibreOffice is not built.
`tests/slides.spec.ts` does it from a Terminal on the desktop, then opens a
`.pptx`, a `.ppt` and an `.odp` from the Filer, which `/apps/Office/!Slides`
shows in the PDF application (it needs ossys-agpl). The fixtures are made by
`tests/fixtures/make.py`. `tests/impress.spec.ts` opens the `.odp` in
Impress's window, types over its first slide's title, saves it (Ctrl+S) and
saves it again as `.pptx` (Save As: GTK's file chooser, then LibreOffice's
question of keeping the format), and checks that both files convert to PDFs
holding the new title.

## Slides

`/apps/Office/!Slides`, double-clicked itself, starts Impress with a new
presentation. It claims `pptx`, `ppt` and `odp`. Double-clicked, a
presentation is converted to PDF in a directory of `/tmp` (LibreOffice's
profile kept in `/tmp/.libreoffice-<uid>` for the session) and shown in
MuPDF's viewer, `mutool view`, from the PDF application; the PDF is deleted
when its window closes; without the PDF application the presentation opens in
Impress.

## Where it lives

In a checkout of the base it sits at `components/ossys-office`. Its
repository is to be named in the base's `components.json`, which will pin the
commit the base is built with.
