# ossys-office

LibreOffice for OSSys: a component of OSSys. Its first stage is LibreOffice
without windows, `soffice --headless --convert-to pdf`, which turns
presentations (`.pptx`, `.ppt`, `.odp`) and LibreOffice's other formats into
PDF for the PDF application (`!PDF`, in ossys-agpl) to show. The second
stage, Impress, Draw, Writer and Calc in windows on OSSys's GTK 3, is not
built yet. ADR 0119 says how LibreOffice is built for OSSys.

Licence: MPL-2.0, as LibreOffice's own code is (LibreOffice is also offered
under LGPL-3.0-or-later, and the libraries it carries are under their own
licences). NOTICE says which files are under which licence.

Optional: an image built without it simply has no LibreOffice. It builds on
the base, on ossys-gnu (its autotools build LibreOffice's configure) and on
ossys-lgpl (the fonts and fontconfig set-up it draws text with).

## How it is built

`pnpm ports libreoffice`, in the base, runs `ports/libreoffice/build.sh`. It
fetches LibreOffice's release (pinned by SHA-256) and the releases of the
libraries LibreOffice carries, builds LibreOffice's own build tools for the
build machine, then LibreOffice itself with `lo-cc` and `lo-cxx` (the base's
ossys-cc and ossys-c++ with threads, C++ exceptions and setjmp as WebAssembly
exceptions), as one static program, and stages it into the base's cache
(`.cache/ports`). It is large: the build tree takes about 9 GB and about three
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
`tests/fixtures/make.py`.

## Slides

`/apps/Office/!Slides` claims `pptx`, `ppt` and `odp`. Double-clicked, a
presentation is converted to PDF in a directory of `/tmp` (LibreOffice's
profile kept in `/tmp/.libreoffice-<uid>` for the session) and shown in
MuPDF's viewer, `mutool view`, from the PDF application; the PDF is deleted
when its window closes.

## Where it lives

In a checkout of the base it sits at `components/ossys-office`. Its
repository is to be named in the base's `components.json`, which will pin the
commit the base is built with.
