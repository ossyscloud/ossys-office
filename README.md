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
`tests/slides.spec.ts` does it from a Terminal on the desktop; double-clicks the `.odp`, which opens in Impress; has
the Filer's View as PDF show a `.pptx`, a `.ppt` and an `.odp` in the PDF application (it needs ossys-agpl); and
double-clicks `!Write`, `!Sheets` and `!Slides`, each of which opens a new document in its module; and double-clicks a
drawing (`sketch.odg`) and a formula (`sum.mml`), which open in Diagrams (Draw) and Formula (Math). The fixtures are made by
`tests/fixtures/make.py`. `tests/impress.spec.ts` opens the `.odp` in
Impress's window, types over its first slide's title, saves it (Ctrl+S) and
saves it again as `.pptx` (Save As: the system's file chooser, then LibreOffice's
question of keeping the format), and checks that both files convert to PDFs
holding the new title.

## Applications

Five applications in `/apps/Office`, each a plain `!Run` that starts its LibreOffice module in a window of its own:
`!Write` (Writer: `.odt`, `.docx`, `.doc`, `.rtf`), `!Sheets` (Calc: `.ods`, `.xlsx`, `.xls`, `.csv`), `!Slides`
(Impress: `.odp`, `.pptx`, `.ppt`), `!Diagrams` (Draw: `.odg`, `.otg`, `.fodg`, and Visio's `.vsd` and `.vsdx`,
CorelDRAW's `.cdr` and Publisher's `.pub`, which it imports) and `!Formula` (Math: `.odf`, `.mml`). Draw's application
is Diagrams because `/apps/!Draw` is the base's own drawing program; SVG, PDF and pictures stay with the applications
that have them. Double-clicked alone, each opens a new document; given a file, that file. Their
`!Boot` files claim the types, so a double-click on a document opens it in its application. A presentation's menu
(File) also has **View as PDF** (`!Slides/ViewPDF`): LibreOffice, headless, converts it in a directory of `/tmp/.ossys`
(LibreOffice's profile kept in `/tmp/.ossys/libreoffice-<uid>` for the session) and MuPDF's viewer, `mutool view`, from the
PDF application (ossys-agpl), shows the PDF, deleted when its window closes; without the PDF application the entry is
absent (`filer openwith ... --if /usr/bin/mutool`, the Filer's second ways to open a type).

Where ossys-gtk-apps is installed too, `!Write` and `!Sheets` win a double-click on the types they share with AbiWord
and Gnumeric (a directory's applications are set up in the order of their names, and the last to claim a type wins),
and the file's menu keeps Open with AbiWord and Open with Gnumeric. Set run action... and Configure's File types
override either. Their sprites are our own drawings (see NOTICE), in the base's Classic and 3D sets and in
ossys-iconsets' Elementary set.

`component.json`'s `apps-need` names LibreOffice's program in the ports' output: an image built while LibreOffice is
not (the recipe runs only with `OSSYS_LIBREOFFICE=1`, or once it has been built) has none of the five, so nothing
claims a document type for a program that is absent.

## Where it lives

In a checkout of the base it sits at `components/ossys-office`. Its
repository is to be named in the base's `components.json`, which will pin the
commit the base is built with.
