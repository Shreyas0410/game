# Paths for the model tools. On a new machine, create env.local.sh beside this file and set:
#   N   output folder          BL  blender executable (4.5 LTS)
#   BPY Blender's own python   CV  a python with numpy and opencv-python-headless
N="$PWD/out"; BL=blender; BPY=python3; CV=python3
command -v cygpath >/dev/null || cygpath() { echo "${@: -1}"; }
[ -f art/models/env.local.sh ] && . art/models/env.local.sh
LIB="$(cygpath -m "$PWD/art/models/lib/human_base_meshes_bundle.blend")"; NW="$(cygpath -m "$N")"
