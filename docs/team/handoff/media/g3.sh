#!/bin/bash
# g3.sh in out WxH [brightness, 100] : one even grade over the whole frame, then the final size. The evening took 94.
convert "$1" -modulate ${4:-100},116 -sigmoidal-contrast 2.6x56% -filter Lanczos -resize "$3" -unsharp 0x0.8+0.3+0.01 "$2"
