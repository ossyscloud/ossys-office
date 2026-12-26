#!/usr/bin/env bash
# LibreOffice 26.8.4 (The Document Foundation; MPL-2.0, also LGPL-3.0-or-later; its bundled libraries under their own
# licences), stage 1: the headless program, /usr/bin/soffice, which converts documents (`soffice --headless
# --convert-to pdf deck.pptx`) and runs nothing on the screen. ADR 0119 says how it is built; in short:
#
#   - cross-built as a Linux program for a wasm32 CPU (--host=wasm32-unknown-linux-musl: OS=LINUX, CPUNAME=WASM32),
#     not as LibreOffice's Emscripten port, by lo-cc and lo-cxx (OSSys's ossys-cc and ossys-c++ with threads, C++
#     exceptions and setjmp as WebAssembly exceptions, no Asyncify; lo-cc says what else they do);
#   - one static program (--disable-dynamic-loading --enable-customtarget-components), its UNO components found by
#     the table native-code.py writes, its C++ UNO bridge LibreOffice's gcc3_wasm with the call thunks generated at
#     build time by wasmbridgegen, and the RTTI found by a generated table in place of Emscripten's EM_JS;
#   - LibreOffice's bundled libraries (ICU, libxml2, HarfBuzz, FreeType, fontconfig, cairo...), not OSSys's ports;
#   - as small as converting needs: no GUI, Java, scripting, database, extensions, help, galleries, templates, TLS.
#
# ossys.patch (the changes to LibreOffice, in its own style, MPL-2.0 as LibreOffice) is applied to the release, and
# LINUX_WASM32_GCC.mk, the new platform file, put beside the others. configure.ac is changed, so configure is made again (autoconf
# from components/ossys-gnu's autotools, .cache/ports/autotools, which ICU's build runs too).
#
# LibreOffice builds its own build tools for the build machine first (gcc and g++; the dev container's packages
# gperf, flex, bison, zip, unzip, xsltproc and bzip2: scripts/setup-dev.sh), in the same tree (it must be built in
# its source tree), then itself. The tree is large (about 9 GB with the objects) and the build takes about three hours: it is
# kept in .cache/ports/libreoffice-build between runs (a run rebuilds only what changed), and the recipe runs only
# when asked, OSSYS_LIBREOFFICE=1 (`OSSYS_LIBREOFFICE=1 pnpm ports libreoffice`), or when it has been built before.
# LO_JOBS sets the parallelism (10).
#
# Installed: /usr/libexec/libreoffice (LibreOffice's own instdir, less what a headless converter never reads), with
# soffice.bin there, and /usr/bin/soffice, a script that runs it. Its licence, the bundled libraries' and SOURCE
# are in /usr/share/doc/libreoffice.
source "${OSSYS_ROOT:?the base checkout: pnpm ports sets it}/toolchains/ports/lib.sh"
here="$(port libreoffice)"

version=26.8.4.1
sha=3414c0f38fe853f91bf69a4cbf6266bf3f70af7067b6de2ab4eebb0f2f723cac
url="https://download.documentfoundation.org/libreoffice/src/${version%.*}/libreoffice-$version.tar.xz"
inputs=("$here/ossys.patch" "$here/LINUX_WASM32_GCC.mk" "$here/lo-cc" "$here/nofork.c" "$here/std-prelude.hxx" "$here/soffice")
up_to_date libreoffice "${inputs[@]}" && [ -x "$out/usr/libexec/libreoffice/program/soffice.bin" ] && exit 0
if [ "${OSSYS_LIBREOFFICE:-}" != 1 ] && [ ! -f "$ports/.libreoffice.built" ]; then
  echo "port: libreoffice: left out (a build of about three hours and 9 GB: OSSYS_LIBREOFFICE=1 builds it)"
  exit 0
fi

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

# The build machine's pkg-config finds nothing for OSSys (the bundled libraries' own .pc files are named by
# LibreOffice's makefiles through PKG_CONFIG_PATH); the build tools' configure uses the real one.
cat > "$work/no-pkg-config" <<'EOT'
#!/bin/sh
PKG_CONFIG_LIBDIR=/nonexistent exec /usr/bin/pkg-config "$@"
EOT
chmod +x "$work/no-pkg-config"
export TMPDIR="$work/tmp"
export CC="$here/lo-cc" CXX="$here/lo-cxx"
export AR="$WASI_SDK_PATH/bin/llvm-ar" NM="$WASI_SDK_PATH/bin/llvm-nm" RANLIB="$WASI_SDK_PATH/bin/llvm-ranlib"
export OBJDUMP="$WASI_SDK_PATH/bin/llvm-objdump" READELF="$WASI_SDK_PATH/bin/llvm-readelf" STRIP=true
export CC_FOR_BUILD=gcc CXX_FOR_BUILD=g++ PKG_CONFIG="$work/no-pkg-config" PKG_CONFIG_FOR_BUILD=/usr/bin/pkg-config
jobs="${LO_JOBS:-10}"
options=(
  "${host_args[@]}" --with-external-tar="$tarballs"
  --disable-dynamic-loading --enable-customtarget-components
  --disable-gui --without-x --without-java --disable-scripting --enable-python=no --disable-database-connectivity
  --disable-extensions --disable-extension-integration --disable-report-builder --disable-avmedia
  --disable-cups --disable-dbus --disable-gio --disable-gtk3 --disable-gtk4 --disable-qt5 --disable-qt6 --disable-kf5
  --disable-kf6 --disable-gstreamer-1-0 --disable-skia --disable-opengl --disable-opencl --disable-randr
  --disable-pdfimport --disable-pdfium --disable-poppler --disable-lpsolve --disable-coinmp
  --disable-sdremote --disable-sdremote-bluetooth --disable-online-update --disable-breakpad --disable-libcmis
  --without-webdav --without-gssapi --without-krb5 --disable-nss --disable-openssl --without-tls --disable-gpgmepp
  --disable-ldap --disable-firebird-sdbc --disable-mariadb-sdbc --disable-postgresql-sdbc
  --without-help --without-helppack-integration --disable-xmlhelp --with-galleries=no --with-templates=no
  --without-fonts --disable-zxing --disable-librelogo --disable-lotuswordpro --disable-eot --with-theme=colibre
  --without-doxygen --disable-cve-tests --disable-split-debug --disable-gdb-index --disable-compiler-plugins
  --enable-pch=no --disable-ccache --with-parallelism="$jobs"
  --without-system-libs --without-system-headers --without-system-fontconfig --without-system-freetype
  --without-system-zlib --without-system-jpeg --without-system-cairo
  --with-build-platform-configure-options="--without-system-libxml --without-system-fontconfig --without-system-freetype --without-system-zlib --disable-ccache --enable-python=no --with-parallelism=$jobs"
)
cd "$src"
# (configure is run again when the options change. It writes the PATH into config_host.mk, where make finds autoconf
# for ICU: a tree configured with no autotools on it is configured again.)
printf '%s\n' "${options[@]}" > "$work/options.now"
grep -q "^export PATH=$ports/autotools/bin:" config_host.mk 2>/dev/null || rm -f "$work/options.configured"
if ! cmp -s "$work/options.now" "$work/options.configured" || [ ! -f config_host.mk ]; then
  quietly "$work/configure.log" ./configure "${options[@]}"
  mv "$work/options.now" "$work/options.configured"
fi
# The bundled libraries' releases, from the addresses LibreOffice's download.lst names, checked by its SHA-256s.
quietly "$work/fetch.log" make fetch
quietly "$work/build.log" nice make build

# Installed: LibreOffice's instdir as /usr/libexec/libreoffice, less what this headless converter never reads. (In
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
                          and ossys-c++ (clang for WebAssembly) through ossys/lo-cc, with ossys/nofork.c linked in
                          and ossys/std-prelude.hxx included before LibreOffice's own C++.
EOT
mark_built libreoffice
echo "port: libreoffice $version -> $lib ($(du -sk "$lib" | cut -f1) KiB; soffice.bin $(( $(stat -c %s "$lib/program/soffice.bin") / 1024 )) KiB)"
