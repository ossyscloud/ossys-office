/* dlsym for LibreOffice on OSSys (components/ossys-office; MPL-2.0), linked by lo-cc into a program with GTK 3 in it.
 *
 * LibreOffice's gtk3 plugin asks the program for some of GTK's functions by name, dlsym(NULL, name), so that it runs
 * with a GTK that lacks them (gdk_x11_display_get_type, by which it knows it is on X; gdk_window_move_to_rect, by
 * which it places its menus and popups). LibreOffice here is one static program, whose C library's dlsym finds
 * nothing in it: this one answers those names from a table of the functions linked in, and nothing else (a Wayland
 * function, or any name asked of a library, is not found, as with a GTK built without it).
 *
 * This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
 * distributed with this file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */
#include <stddef.h>
#include <string.h>

/* (Declared as GTK and ATK declare them, in the types WebAssembly sees: a function's type must match its definition's.) */
unsigned long gdk_x11_display_get_type(void);
void gdk_window_move_to_rect(void *window, const void *rect, int rect_anchor, int window_anchor, int anchor_hints, int dx, int dy);
void atk_object_set_accessible_id(void *accessible, const char *id);

static const struct { const char *name; void *function; } table[] = {
  { "atk_object_set_accessible_id", (void *)atk_object_set_accessible_id },
  { "gdk_window_move_to_rect", (void *)gdk_window_move_to_rect },
  { "gdk_x11_display_get_type", (void *)gdk_x11_display_get_type },
};

void *dlsym(void *restrict handle, const char *restrict name)
{
  if (handle != NULL || name == NULL) return NULL;
  for (size_t i = 0; i < sizeof table / sizeof table[0]; i++)
    if (strcmp(name, table[i].name) == 0) return table[i].function;
  return NULL;
}
