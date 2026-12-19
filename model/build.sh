#!/bin/sh
# 全パーツの STL を model/stl/ に書き出す
set -e
cd "$(dirname "$0")"
mkdir -p stl
for p in box lid shield rim legs feet arm_l arm_r hand_l hand_r; do
  openscad --backend=manifold -D "part=\"$p\"" -o "stl/$p.stl" angie_clock.scad
done
