#!/bin/bash
# run.sh <character> [fast]: builds and renders one character
S="$LOCALAPPDATA/Temp/claude/s/560708596760/scratchpad"; LIB="$(cygpath -m "$S/bodies/human-base-meshes-bundle-v1.4.1/human_base_meshes_bundle.blend")"; rm -f "$S/work/$1".png "$S/work/$1"_face.png
"$S/blender/blender-4.5.17-windows-x64/blender.exe" -b --python "$(dirname "$0")/$1.py" -- "$LIB" "$(cygpath -m "$S/work")" $2 2>&1 | grep -E "Error:|Traceback|, line|DONE|Saved:" | tail -14
cd "$S/work" && ffmpeg -v error -y -f lavfi -i color=0x1b222b:s=1700x1000 -i $1.png -i $1_face.png -filter_complex "[0][1]overlay=0:0[a];[a][2]overlay=900:100" -frames:v 1 $1_shot.png
