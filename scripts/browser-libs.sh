# Sourced by check.sh and render-og.sh, from the project root.
# Playwright's Chromium needs NSS (libnss3, libnspr4), which a bare WSL Ubuntu lacks. Rather than
# installing them system-wide with sudo, fetch the .debs with `apt-get download` and unpack them
# into scripts/.libs (gitignored), then point the dynamic linker at them.
if ! ldconfig -p | grep -q 'libnss3\.so'; then
  BROWSER_LIBS="$PWD/scripts/.libs"
  if [ ! -e "$BROWSER_LIBS/usr/lib/x86_64-linux-gnu/libnss3.so" ]; then
    echo "Fetching libnss3 + libnspr4 into scripts/.libs (no sudo needed)..."
    mkdir -p "$BROWSER_LIBS/debs"
    (cd "$BROWSER_LIBS/debs" && apt-get download libnss3 libnspr4)
    for deb in "$BROWSER_LIBS"/debs/*.deb; do dpkg-deb -x "$deb" "$BROWSER_LIBS"; done
  fi
  export LD_LIBRARY_PATH="$BROWSER_LIBS/usr/lib/x86_64-linux-gnu${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
fi
