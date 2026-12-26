/* Included before every C++ file of LibreOffice built for OSSys (lo-cxx; OSSys's own, MPL-2.0 as this component).
 * LibreOffice's sources lean on standard headers that other C++ libraries bring in with others; the libc++ OSSys
 * builds with brings in fewer, so a file that uses std::vector or std::back_inserter without naming <vector> or
 * <iterator> does not compile. Naming the common ones here saves a change to each such file. */
#pragma once
#ifdef __cplusplus
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdlib>
#include <cstring>
#include <functional>
#include <iterator>
#include <limits>
#include <map>
#include <memory>
#include <numeric>
#include <optional>
#include <set>
#include <string>
#include <tuple>
#include <utility>
#include <vector>
/* musl's <langinfo.h> (which libc++'s <locale> brings in, so it is included here first) defines nl_langinfo's item ERA as a macro (glibc's is an
   enumerator), and UNO's com.sun.star.i18n.CalendarFieldIndex and CalendarDisplayIndex have constants named ERA. */
#include <langinfo.h>
#undef ERA
#endif
