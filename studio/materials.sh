#!/bin/sh
set -eu
mkdir -p studio/work
for material in beige_wall_001 wood_table_001; do
 for channel in diff rough; do
  curl -fsSL "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/$material/${material}_${channel}_2k.jpg" -o "studio/work/${material}_${channel}.jpg"
 done
done
