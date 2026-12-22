#!/bin/sh
set -eu
for pass in mesh preview final close motion; do
  studio/work/blender/bin/python studio/room.py "$pass" >studio/work/"$pass".log 2>&1
done
sh studio/reverse.sh
