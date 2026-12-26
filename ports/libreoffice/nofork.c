/* fork for LibreOffice on OSSys (OSSys's own; MPL-2.0, as this component).
 *
 * LibreOffice is linked with -ossys-sjlj and has no Asyncify, so it cannot fork, and ossys-cc refuses the link if the
 * C library's fork is in it. sal's osl_executeProcess (and oosplash, which nothing here runs) name fork. This fork,
 * linked in place of the C library's, fails as fork does in a program without Asyncify: -1, ENOSYS. (posix_spawn,
 * system and popen are the kernel's, and work.) */
#include <errno.h>
#include <unistd.h>

pid_t fork(void)
{
	errno = ENOSYS;
	return -1;
}
