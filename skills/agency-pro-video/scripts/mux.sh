#!/usr/bin/env bash
# Usage: mux.sh video.mp4 audio.wav out.mp4   (video stream copied, not re-encoded)
ffmpeg -y -loglevel error -i "$1" -i "$2" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$3" && echo "-> $3"
