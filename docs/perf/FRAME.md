# What a frame costs, before and after

Lane `frame`, 22 December 2026. Tier `mid`, phone upright 390x844. No GPU here, so nothing below is a frame rate.

## Draws and triangles

| Scene | Build | Draw calls | Triangles | In the shadow map | Uploaded a frame |
| --- | --- | ---: | ---: | ---: | ---: |
| Flat | `99a91f5b` | 251 | 255,000 | 189,000 | 5,072 KB |
| Flat | `ab7097da` | 101 | 153,000 | 84,000 | 35 KB |
| Flat | `3c0cbd9c`, steady | 97 | 156,000 | 73,000 | 59 KB |
| Street, day | `99a91f5b` | 217 | 2,530,000 | 821,000 | 2,242 KB |
| Street, day | `ab7097da` | 237 | 850,000 | 109,000 | 1,393 KB |
| Street, day | `fabca024`, steady | 149 | 363,000 | 30,000 | 779 KB |
| Street, night | `99a91f5b` | 213 | 2,480,000 | 786,000 | 1,981 KB |
| Street, night | `ab7097da` | 243 | 810,000 | 108,000 | 1,709 KB |
| Street, night | `fabca024`, steady | 166 | 346,000 | 32,000 | 794 KB |

Rows marked steady come from `pnpm perf:frame` as it is now: it waits for downloads to be quiet for three seconds with the game drawing, then averages 120 frames and prints the least and the most. The others came from the same tool before that, a fixed wait after the card, and could move by about ten calls. The two kinds are not the same instant of the street, so small differences between them mean nothing.

The street's traffic and passers-by differ from run to run. By night the spread was 161 to 206 calls.

## Script in the flat

Milliseconds of script a frame, draws switched off, over 500 frames, on a production build of each commit. Four cores shared with other work; compare only within this table.

| Build | Standing | Walking | Runs |
| --- | ---: | ---: | ---: |
| `99a91f5b` | 17.2 | 21.5 | 1 |
| `ab7097da` | 5.8 to 6.5 | 8.7 to 9.1 | 2 |

An earlier 24.1 ms was a build in between, `242fcd12`, not the starting point. Do not quote it. An earlier "102 to 105 ms" for the flat was taken with draws on, so it holds the software renderer's time as well. Do not quote that either.

## One raccoon's rig

Milliseconds a raccoon a frame, four pinned in the flat, mean of three runs each.

| Build | Standing | Walking | Seated |
| --- | ---: | ---: | ---: |
| `c46ab728` | 0.112 | 0.100 | 0.128 |
| `c46ab728` with `d21-bodies` `9bd471ea` | 0.121 | 0.108 | 0.213 |
