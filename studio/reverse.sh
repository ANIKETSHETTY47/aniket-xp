#!/bin/sh
set -eu
for state in eireOn eireOff indiaOn indiaOff; do
  ffmpeg -loglevel error -y -i "public/$state.mp4" -vf reverse -an -c:v libx264 -preset fast -crf 18 -pix_fmt yuv420p -movflags +faststart "public/back$state.mp4"
done
