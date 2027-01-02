#!/bin/bash
# Makes assets/launch/sound/ from the three CC0 packs (see assets/CREDITS.md). Usage: tools/launch-sounds.sh <folder with the unzipped packs>
set -e
P="$1"; K="$P/sci-fi_sounds/Audio"; [ -d "$K" ] || K="$P/sci-fi_sounds"; J="$P/sci-fi-sfx"; O="$(dirname "$0")/../assets/launch/sound"; mkdir -p "$O"
enc() { ffmpeg -v error -y -i "$1" -map_metadata -1 -ac 1 -ar 44100 -af "${3:+$3,}loudnorm=I=-18:TP=-3:LRA=11,aresample=44100" -c:a libmp3lame -b:a 64k "$O/$2.mp3"; }
# motors are slowed down, so they sound heavy
slow() { echo "asetrate=44100*$1,aresample=44100"; }
enc "$K/doorOpen_001.ogg" servo "aresample=44100,$(slow .62)"
enc "$K/impactMetal_003.ogg" clamp "aresample=44100,$(slow .6)"
enc "$K/impactMetal_002.ogg" click
enc "$K/impactMetal_001.ogg" hull "aresample=44100,$(slow .75)"
enc "$K/lowFrequency_explosion_001.ogg" thud
enc "$K/lowFrequency_explosion_000.ogg" boom
enc "$K/explosionCrunch_004.ogg" crash
enc "$K/explosionCrunch_000.ogg" rock
enc "$K/explosionCrunch_002.ogg" rock2
enc "$K/laserSmall_002.ogg" shot
enc "$K/doorOpen_000.ogg" door "aresample=44100,$(slow .32)"
enc "$K/thrusterFire_001.ogg" thruster "atrim=0:2.6,afade=t=out:st=1.4:d=1.2"
enc "$K/forceField_001.ogg" field
enc "$J/terminal_03.ogg" blip
enc "$J/terminal_07.ogg" blip2
enc "$J/retro_beep_03.ogg" notice
enc "$J/teleport_02.ogg" dash
# loops: 3 s that join up with themselves, played twice so the player can loop inside the file
loop() { ffmpeg -v error -y -i "$1" -filter_complex "[0]aresample=44100,asplit=3[a][b][c];[a]atrim=0.5:3.5,asetpts=N/SR/TB[x];[b]atrim=3.5:4,asetpts=N/SR/TB,afade=t=out:d=0.5[y];[c]atrim=0.5:1,asetpts=N/SR/TB,afade=t=in:d=0.5[z];[y][z]amix=2:normalize=0[h];[x]atrim=0.5:3,asetpts=N/SR/TB[t];[h][t]concat=v=0:a=1,aloop=1:132300,loudnorm=I=-20:TP=-3,aresample=44100" -map_metadata -1 -ac 1 -c:a libmp3lame -b:a 64k "$O/$2.mp3"; }
loop "$K/spaceEngineLow_001.ogg" cockpit
loop "$K/computerNoise_001.ogg" computer
