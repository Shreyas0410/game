#!/bin/bash
# render_cast.sh "<names>" [test]: animate, render and pack characters
cd "$(dirname "$0")/../.." && . art/models/env.sh
for c in $1; do rm -rf "$N/frames/$c"; "$BL" -b --python art/models/anim.py -- "$LIB" "$NW" $c $2 2>&1 | grep -E "Error|Traceback|, line|must" ; echo "rendered $c $(ls "$N/frames/$c" 2>/dev/null | wc -l)"; "$BPY" "$(cygpath -m art/models/sheet.py)" load "$NW/frames/$c"; "$CV" -I "$(cygpath -m art/models/sheet.py)" pack "$NW/frames" "$NW/sheets" $c; rm -f "$N/frames/$c"/*.exr; done
