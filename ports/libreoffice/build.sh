#!/usr/bin/env bash
# LibreOffice 26.8.4 (The Document Foundation; MPL-2.0, also LGPL-3.0-or-later; its bundled libraries under their own
# licences): /usr/bin/soffice, Impress, Writer, Calc and Draw in windows on OSSys's GTK 3 (stage 2, ADR 0127), and
# the same program headless for converting (`soffice --convert-to pdf deck.pptx`, stage 1, ADR 0119). In short:
#
#   - cross-built as a Linux program for a wasm32 CPU (--host=wasm32-unknown-linux-musl: OS=LINUX, CPUNAME=WASM32),
#     not as LibreOffice's Emscripten port, by lo-cc and lo-cxx (OSSys's ossys-cc and ossys-c++ with threads, C++
#     exceptions and setjmp as WebAssembly exceptions, no Asyncify; lo-cc says what else they do);
#   - one static program (--disable-dynamic-loading --enable-customtarget-components), its UNO components found by
#     the table native-code.py writes, its C++ UNO bridge LibreOffice's gcc3_wasm with the call thunks generated at
#     build time by wasmbridgegen, and the RTTI found by a generated table in place of Emscripten's EM_JS;
#   - one VCL plugin, gtk3, over components/ossys-lgpl's static GTK 3 stack (and X's libraries), linked in, beside
#     the headless one that --headless and --convert-to use; the program is linked with Binaryen's --fpcast-emu as
#     every GTK program is (lo-cc);
#   - LibreOffice's own ICU, libxml2 and HarfBuzz (and its other bundled libraries), with the GTK stack's cairo,
#     pixman, FreeType, fontconfig, libpng and zlib, which GTK draws with too: one of each in the program;
#   - a release build (named LibreOffice, its profile ~/.config/libreoffice), without Java, scripting, database,
#     extensions, help, galleries, templates or TLS.
#
# ossys.patch (the changes to LibreOffice, in its own style, MPL-2.0 as LibreOffice) is applied to the release, and
# LINUX_WASM32_GCC.mk, the new platform file, put beside the others. configure.ac is changed, so configure is made
# again (autoconf from components/ossys-gnu's autotools, .cache/ports/autotools, which ICU's build runs too).
#
# LibreOffice builds its own build tools for the build machine first (gcc and g++; the dev container's packages
# gperf, flex, bison, zip, unzip, xsltproc and bzip2: scripts/setup-dev.sh), in the same tree (it must be built in
# its source tree), then itself. The tree is large (about 9 GB with the objects) and the build takes about three
# hours: it is kept in .cache/ports/libreoffice-build between runs (a run rebuilds only what changed, and links the
# program again; a change to a library of the GTK stack's that the program holds is such a run), and the recipe runs
# only when asked, OSSYS_LIBREOFFICE=1 (`OSSYS_LIBREOFFICE=1 pnpm ports libreoffice`), or when it has been built
# before. LO_JOBS sets the parallelism (10); LO_BUILD_ONLY=1 builds the tree and stops before staging anything.
#
# Installed: /usr/libexec/libreoffice (LibreOffice's own instdir, less what is never read here), with soffice.bin
# there, and /usr/bin/soffice, a script that runs it. Its licence, the bundled libraries' and SOURCE are in
# /usr/share/doc/libreoffice.
source "${OSSYS_ROOT:?the base checkout: pnpm ports sets it}/toolchains/ports/lib.sh"
here="$(port libreoffice)"

version=26.8.4.1
sha=3414c0f38fe853f91bf69a4cbf6266bf3f70af7067b6de2ab4eebb0f2f723cac
url="https://download.documentfoundation.org/libreoffice/src/${version%.*}/libreoffice-$version.tar.xz"
inputs=("$here/ossys.patch" "$here/LINUX_WASM32_GCC.mk" "$here/lo-cc" "$here/nofork.c" "$here/dlsym.c" "$here/std-prelude.hxx" "$here/soffice" "$here/ossys.xcd")
# (Whether it was asked for is looked at before anything it stands on is built.)
if [ "${OSSYS_LIBREOFFICE:-}" != 1 ] && [ ! -f "$ports/.libreoffice.built" ]; then
  echo "port: libreoffice: left out (a build of about three hours and 9 GB: OSSYS_LIBREOFFICE=1 builds it)"
  exit 0
fi

# The GTK stack's libraries LibreOffice is linked with (components/ossys-lgpl, in .cache/ports/dev-threads), and the
# flavours of those that call setjmp built for programs without Asyncify (cairo-sjlj, gdk-pixbuf-sjlj, and sjlj-libs'
# libpng and FreeType, which lo-cc puts first at every link); X's session libraries and Xinerama in their threaded
# flavour, which LibreOffice's configure requires of an X build (OSSys has no session manager, and one screen).
source "$(port gtk3)/meson.sh"
"$(port cairo-sjlj)/build.sh"
"$(port gdk-pixbuf-sjlj)/build.sh"
OSSYS_PORT_THREADS=1 "$(port libice)/build.sh"
OSSYS_PORT_THREADS=1 "$(port libsm)/build.sh"
OSSYS_PORT_THREADS=1 "$(port libxinerama)/build.sh"
# Nothing to do if the recipe is unchanged and the libraries the program holds hold what they did when it was linked
# (lib.sh's note_linked, below): a new GTK, cairo or Pango means a new link, and only that, since the program is taken
# away before make runs and its objects are not.
up_to_date libreoffice "${inputs[@]}" && same_linked libreoffice && [ -x "$out/usr/libexec/libreoffice/program/soffice.bin" ] && exit 0

# Autoconf and Automake (components/ossys-gnu's autotools recipe, for the build machine): configure is made again
# from the patched configure.ac, and ICU's build runs autoconf too.
export PATH="$ports/autotools/bin:$PATH"
work="$ports/libreoffice-build"
src="$work/libreoffice-$version"
tarballs="$work/tarballs"
mkdir -p "$work" "$tarballs" "$work/tmp"
tarball="$(fetch_file "$url" "$sha")" || exit 1
# A fresh tree when the release or the patch has changed; otherwise the one kept, so make rebuilds only what changed.
stamp="$(cat "$here/ossys.patch" "$here/LINUX_WASM32_GCC.mk" | sha256sum | cut -d' ' -f1) $sha"
if [ "$(cat "$src/.ossys-patched" 2>/dev/null)" != "$stamp" ]; then
  rm -rf "$src" && mkdir -p "$src"
  tar -xf "$tarball" -C "$src" --strip-components=1
  patch -d "$src" -p1 --no-backup-if-mismatch -s < "$here/ossys.patch"
  install -m 644 "$here/LINUX_WASM32_GCC.mk" "$src/solenv/gbuild/platform/LINUX_WASM32_GCC.mk"
  (cd "$src" && aclocal -I m4 && autoconf)
  echo "$stamp" > "$src/.ossys-patched"
fi

# The GTK stack's libraries as LibreOffice is to find them: a directory of links to those of dev-threads' static
# libraries that the stack and X are, by name. Not all that is there: LibreOffice links its own ICU, libxml2, HarfBuzz,
# LibTIFF, libwebp, Little CMS, Hunspell and more, by -l, and this directory comes before some of theirs, so one of
# the same name would be taken in place of its own. Nor the ordinary flavours of the libraries that call setjmp: the
# others' are in a directory of links of their own, which lo-cc puts first. And X's and zlib's headers alone, as a
# directory of links, for configure (--x-includes): dev-threads' include directory also holds OSSys's ICU, which
# must never be found before LibreOffice's. pkg-config (below) names the directory of links in place of
# dev-threads' own.
sys="$work/sys"
rm -rf "$sys" && mkdir -p "$sys/include" "$sys/lib" "$sys/sjlj"
ln -s "$dev/include/X11" "$dev/include/xcb" "$dev/include/zlib.h" "$dev/include/zconf.h" "$sys/include/"
for l in gtk-3 gdk-3 atk-1.0 cairo-gobject pango-1.0 pangocairo-1.0 pangoft2-1.0 gio-2.0 gmodule-2.0 gobject-2.0 glib-2.0 pcre2-8 ffi \
  fribidi fontconfig pixman-1 epoxy z X11 X11-xcb xcb xcb-render xcb-shm Xau Xext Xrender Xi Xrandr Xcursor Xfixes Xinerama SM ICE; do
  [ ! -f "$dev/lib/lib$l.a" ] || ln -s "$dev/lib/lib$l.a" "$sys/lib/"
done
ln -s "$ports"/cairo-sjlj/lib/libcairo.a "$ports"/gdk-pixbuf-sjlj/lib/libgdk_pixbuf-2.0.a "$ports"/dev-threads-sjlj/lib/{libpng,libpng16,libfreetype}.a "$sys/sjlj/"
# pkg-config: the bundled libraries' .pc files that LibreOffice's makefiles name in PKG_CONFIG_PATH, then the GTK
# stack's (never the build machine's), as for static linking; HarfBuzz and libxml2 are LibreOffice's own, so the
# stack's are left out of what it says to link (Pango and fontconfig use LibreOffice's: the same libxml2 release,
# and HarfBuzz built with its FreeType functions for Pango). The build tools' configure uses the real one.
cat > "$work/lo-pkg-config" <<EOT
#!/bin/sh
# Written by components/ossys-office/ports/libreoffice/build.sh.
said="\$(PKG_CONFIG_LIBDIR='$dev/lib/pkgconfig:$dev/share/pkgconfig:$ports/gtk3-pc' /usr/bin/pkg-config --static "\$@")" || exit \$?
[ -z "\$said" ] || printf '%s\n' "\$said" | sed -E -e 's#-L$dev/lib( |\$)#-L$sys/lib\\1#g' -e 's/(^| )-l(harfbuzz|xml2)( |\$)/ /g' -e 's/(^| )-l(harfbuzz|xml2)( |\$)/ /g'
EOT
chmod +x "$work/lo-pkg-config"
export TMPDIR="$work/tmp"
export CC="$here/lo-cc" CXX="$here/lo-cxx"
export AR="$WASI_SDK_PATH/bin/llvm-ar" NM="$WASI_SDK_PATH/bin/llvm-nm" RANLIB="$WASI_SDK_PATH/bin/llvm-ranlib"
export OBJDUMP="$WASI_SDK_PATH/bin/llvm-objdump" READELF="$WASI_SDK_PATH/bin/llvm-readelf" STRIP=true
export CC_FOR_BUILD=gcc CXX_FOR_BUILD=g++ PKG_CONFIG="$work/lo-pkg-config" PKG_CONFIG_FOR_BUILD=/usr/bin/pkg-config
jobs="${LO_JOBS:-10}"
options=(
  "${host_args[@]}" --with-external-tar="$tarballs"
  --disable-dynamic-loading --enable-customtarget-components
  --enable-release-build --enable-gtk3 --disable-gen --x-includes="$sys/include" --x-libraries="$sys/lib"
  --without-java --disable-scripting --enable-python=no --disable-database-connectivity
  --disable-extensions --disable-extension-integration --disable-report-builder --disable-avmedia
  --disable-cups --disable-dbus --disable-gio --disable-gtk4 --disable-qt5 --disable-qt6 --disable-kf5
  --disable-kf6 --disable-gstreamer-1-0 --disable-skia --disable-opengl --disable-opencl --disable-randr
  --disable-pdfimport --disable-pdfium --disable-poppler --disable-lpsolve --disable-coinmp
  --disable-sdremote --disable-sdremote-bluetooth --disable-online-update --disable-breakpad --disable-libcmis
  --without-webdav --without-gssapi --without-krb5 --disable-nss --disable-openssl --without-tls --disable-gpgmepp
  --disable-ldap --disable-firebird-sdbc --disable-mariadb-sdbc --disable-postgresql-sdbc
  --without-help --without-helppack-integration --disable-xmlhelp --with-galleries=no --with-templates=no
  --without-fonts --disable-zxing --disable-librelogo --disable-lotuswordpro --disable-eot --with-theme=colibre
  --without-doxygen --disable-cve-tests --disable-split-debug --disable-gdb-index --disable-compiler-plugins
  --enable-pch=no --disable-ccache --with-parallelism="$jobs"
  --without-system-libs --without-system-headers --without-system-jpeg
  --with-system-cairo --with-system-freetype --with-system-fontconfig --with-system-zlib --with-system-libpng
  --with-system-epoxy
  --with-build-platform-configure-options="--without-system-libxml --without-system-fontconfig --without-system-freetype --without-system-zlib --disable-ccache --enable-python=no --with-parallelism=$jobs"
)
cd "$src"
# (configure is run again when the options change. It writes the PATH into config_host.mk, where make finds autoconf
# for ICU: a tree configured with no autotools on it is configured again.)
printf '%s\n' "${options[@]}" > "$work/options.now"
grep -q "^export PATH=$ports/autotools/bin:" config_host.mk 2>/dev/null || rm -f "$work/options.configured"
# (configure's checks for zlib and X read CPPFLAGS and LDFLAGS; lo-cc gives the compiler and linker the same.)
if ! cmp -s "$work/options.now" "$work/options.configured" || [ ! -f config_host.mk ]; then
  CPPFLAGS="-I$sys/include" LDFLAGS="-L$sys/lib" quietly "$work/configure.log" ./configure "${options[@]}"
  mv "$work/options.now" "$work/options.configured"
fi
# The bundled libraries' releases, from the addresses LibreOffice's download.lst names, checked by its SHA-256s.
quietly "$work/fetch.log" make fetch
# (The program is always linked again: LibreOffice's makefiles do not know the libraries outside its tree, nor lo-cc
# and what it adds to a link. What the link takes from which library is kept, for the check above.)
rm -f instdir/program/soffice.bin
mkdir -p "$work/linked"
OSSYS_CC_LINKED="$work/linked" quietly "$work/build.log" nice make build
[ "${LO_BUILD_ONLY:-}" != 1 ] || exit 0

# Installed: LibreOffice's instdir as /usr/libexec/libreoffice, less what it never reads here or what is left out for
# size (templates, the gallery, Basic's libraries and the wizards, the splash, the SDK, the read-mes). (In
# libexec, as the image makes only /usr/bin's and /usr/libexec's files executable; LibreOffice finds its files from
# where program/soffice.bin is, so the tree stays whole.)
lib="$out/usr/libexec/libreoffice"
rm -rf "$lib" && mkdir -p "$lib"
cp -a instdir/. "$lib/"
rm -rf "$lib/sdk" "$lib/readmes" "$lib/CREDITS.fodt" "$lib/share/gallery" "$lib/share/template" "$lib/share/basic" \
  "$lib/share/Scripts" "$lib/share/config/wizard" "$lib/share/registry/"*.sample "$lib/program/wizards" \
  "$lib/program/oosplash" "$lib/program/uri-encode" "$lib/program/soffice" "$lib/program/senddoc" "$lib/program/gdbtrace" \
  "$lib/program/intro"*.png "$lib/program/shell"
# The user's profile in ~/.config/libreoffice, as an installed LibreOffice has it: a build that is not a release build
# keeps it in its own tree ($ORIGIN/..), which is read-only in the image.
sed -i 's|^UserInstallation=.*|UserInstallation=$SYSUSERCONFIG/libreoffice/4|' "$lib/program/bootstraprc"
grep -q '^UserInstallation=\$SYSUSERCONFIG/' "$lib/program/bootstraprc" || { echo "port: libreoffice: bootstraprc names no profile" >&2; exit 1; }
# OSSys's defaults (ossys.xcd: no Welcome window, tip of the day or template chooser at the first start).
install -m 644 "$here/ossys.xcd" "$lib/share/registry/ossys.xcd"
find "$lib" \( -name '*.a' -o -name '*.linkdeps' -o -name '*-gdb.py' -o -name '*.py' -o -name '*.pyi' \) -delete
[ -x "$lib/program/soffice.bin" ] || { echo "port: libreoffice: program/soffice.bin was not built" >&2; exit 1; }
mkdir -p "$out/usr/bin"
install -m 755 "$here/soffice" "$out/usr/bin/soffice"

doc="$out/usr/share/doc/libreoffice"
rm -rf "$doc" && mkdir -p "$doc/ossys"
install -m 644 -t "$doc" COPYING COPYING.MPL COPYING.LGPL
install -m 644 -t "$doc/ossys" "$here/build.sh" "${inputs[@]}"
if [ -f instdir/LICENSE.html ]; then install -m 644 instdir/LICENSE.html "$doc/"; fi
cat > "$doc/SOURCE" <<EOT
LibreOffice $version, as built for OSSys: /usr/libexec/libreoffice (program/soffice.bin and the files it reads), and
/usr/bin/soffice, a script of OSSys's own that runs it.

LibreOffice is free software under the Mozilla Public License, version 2.0 (COPYING.MPL here), and also offered
under the GNU Lesser General Public License, version 3 or later (COPYING.LGPL); COPYING and LICENSE.html say what
applies to the libraries built into it, each under its own licence. You may have its complete source:

  LibreOffice's release:  $url
                          SHA-256 $sha
  Its bundled libraries:  the releases its download.lst names, by address and SHA-256 (in the release above)
  OSSys's changes:        ossys/ossys.patch and ossys/LINUX_WASM32_GCC.mk (a new platform file), applied by
                          ossys/build.sh (OSSys's components/ossys-office/ports/libreoffice/build.sh, copied here),
                          which configures it with the options written there and builds it with OSSys's ossys-cc
                          and ossys-c++ (clang for WebAssembly) through ossys/lo-cc, with ossys/nofork.c and
                          ossys/dlsym.c linked in and ossys/std-prelude.hxx included before LibreOffice's own C++;
                          ossys/ossys.xcd is installed as share/registry/ossys.xcd, and ossys/soffice as
                          /usr/bin/soffice.
EOT
note_linked libreoffice "$work" "$work/linked/soffice.bin.extracted"
mark_built libreoffice
echo "port: libreoffice $version -> $lib ($(du -sk "$lib" | cut -f1) KiB; soffice.bin $(( $(stat -c %s "$lib/program/soffice.bin") / 1024 )) KiB)"
