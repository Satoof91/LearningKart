#!/bin/bash
# all 42 animals: 3 Blenders side by side, then pack. Usage (Git Bash, repo root): tools/models/toon/all.sh [id ...]
B="${LK_REVIEW:-C:/Users/$USERNAME/Desktop/learningkart-review}"; O="$B/toon-out2"; X="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; mkdir -p "$O"
declare -A D=([lion]=lioncub-blender/lioncub [tiger]=tiger-blender/tiger [fox]=fox-wolf-blender/fox [wolf]=fox-wolf-blender/wolf [bear]=bear-sheep-blender/bear [sheep]=bear-sheep-blender/sheep [horse]=horse-camel-blender/horse [camel]=horse-camel-blender/camel)
for i in giraffe deer reindeer gazelle goat llama; do D[$i]=hoofed-blender/$i; done; for i in duck sparrow dove falcon hoopoe peacock; do D[$i]=birds-blender/$i; done; for i in elephant rhino turtle monkey chimp frog kangaroo crocodile; do D[$i]=last8-blender/$i; done
for i in zebra unicorn ox yak pig cat dog jaguar owl quail vulture hen iguana newt; do D[$i]=last14-blender/$i; done
ids=("$@"); [ $# = 0 ] && ids=("${!D[@]}"); L=([0]="" [1]="" [2]=""); n=0; for i in "${ids[@]}"; do L[$((n%3))]+=" $i=$B/${D[$i]}.blend"; n=$((n+1)); done
for k in 0 1 2; do [ -n "${L[$k]}" ] && "$X" -b --factory-startup --python tools/models/toon/export.py -- "$O" ${L[$k]} > "$O/log$k.txt" 2>&1 & done; wait
grep -hE "DONE|FAILED|Error" "$O"/log[012].txt; node tools/models/toon/pack.mjs "$O" | tail -1
