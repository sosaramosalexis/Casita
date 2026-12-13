#!/usr/bin/env bash
set -Eeuo pipefail

# Prepare the eleven newly supplied animal recordings for Casita.
# Originals are preserved; processed clips are written using Casita's animal IDs.
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../public/audio/animal-sounds" && pwd)"
command -v ffmpeg >/dev/null || { echo "ERROR: ffmpeg is required."; exit 1; }
command -v ffprobe >/dev/null || { echo "ERROR: ffprobe is required."; exit 1; }

process_clip() {
  local animal="$1" source="$2"
  local input="$DIR/$source"
  local output="$DIR/$animal.mp3"
  local temp="$DIR/.$animal-normalized.wav"

  if [[ ! -s "$input" ]]; then
    echo "SKIP: source not found: $source"
    return 0
  fi

  echo "Preparing $animal from $source ..."
  # Remove leading/trailing silence, keep at most two seconds, normalize to
  # -18 LUFS, and cap peaks before creating a temporary PCM master.
  ffmpeg -hide_banner -loglevel error -y -i "$input" -vn -ac 1 -ar 44100 \
    -af "silenceremove=start_periods=1:start_duration=0.04:start_threshold=-45dB:stop_periods=-1:stop_duration=0.18:stop_threshold=-45dB,atrim=duration=2,loudnorm=I=-18:TP=-1.5:LRA=7,alimiter=limit=0.95" \
    -c:a pcm_s16le "$temp"

  local duration fade start
  duration="$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$temp")"
  fade="$(awk -v d="$duration" 'BEGIN { f=d/2; if (f>0.12) f=0.12; if (f<0.02) f=0.02; printf "%.3f", f }')"
  start="$(awk -v d="$duration" -v f="$fade" 'BEGIN { s=d-f; if (s<0) s=0; printf "%.3f", s }')"

  # Short edge fades prevent clicks. Final assets are compact, mono MP3s.
  ffmpeg -hide_banner -loglevel error -y -i "$temp" \
    -af "afade=t=in:st=0:d=$fade,afade=t=out:st=$start:d=$fade" \
    -ac 1 -ar 44100 -c:a libmp3lame -b:a 128k "$output"
  rm -f "$temp"
  echo "DONE: $animal.mp3 ($(printf '%.2f' "$duration") seconds)"
}

process_clip elefante "designerschoice-anmlwild-cu_elephant-trumpet_nicholas-judy_tdc-482702.mp3"
process_clip cebra "cartoon_music-zebra-whinnying-555100.mp3"
process_clip mono "u_zpj3vbdres-monkey-128368.mp3"
process_clip buho "lazychillzone-owl-hooting-223549.mp3"
process_clip lobo "freeeverythingxx-wolf-howl-268619.mp3"
process_clip zorro "l3hrja-fox-calling-243999.mp3"
process_clip ballena "dragon-studio-creepy-whale-song-323612.mp3"
process_clip delfin "dragon-studio-dolphin-chittering-487654.mp3"
process_clip gaviota "u_up4clmd95a-seagull-sound-effect-272695.mp3"
process_clip pinguino "sondangsirait419-pinguin-220042.mp3"
process_clip foca "u_w4utmqapnm-seals-in-ed-edd-n-eddy-154201.mp3"

echo
echo "Audio preparation finished. Original source recordings were not changed."
echo "Polar bear (osopolar.mp3) is still missing a source recording."
