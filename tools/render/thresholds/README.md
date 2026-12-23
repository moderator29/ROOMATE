# The doors a wait stands behind

Blender scenes for `apps/client/public/thresholds/`. The rule they serve is `docs/design/ARRIVALS.md`.
Blender is a tool here, never a dependency of the game.

```sh
python3 -m venv venv && venv/bin/pip install bpy==5.3.1 fonttools brotli pillow
export THRESHOLD_WORK=/some/empty/folder
pnpm exec tsx tools/render/thresholds/prepare.ts
venv/bin/python tools/render/thresholds/prepare.py
# share of 2400 x 1440, output, samples, threads: a draft first, then the real one
venv/bin/python tools/render/thresholds/door3b.py .3 $THRESHOLD_WORK/draft.png 24 2
venv/bin/python tools/render/thresholds/door3b.py 1 $THRESHOLD_WORK/home.png 72 3
venv/bin/python tools/render/thresholds/crop.py $THRESHOLD_WORK/home.png home
```

- `set.py`: materials, boxes, turned shapes, letters, light and the straight-on camera.
- `bits.py`: the umbrella and the plant. `look.py`: a roommate's own shoes.
- `door3b.py`, `door14.py`: the two house doors.
- `front.py`: a door with no number, `home` for anybody's home and `hotel` for a room's.
- `away.py`: the doors away from home, `python away.py <door> <share> <out.png> <samples> <threads>`. `THRESHOLD_SEASON=summer` draws Gull Point's summer door. Start a new one here.

Name a surprise as the last argument and only its patch of floor is drawn, for another day at that door:

```sh
venv/bin/python tools/render/thresholds/door3b.py 1 $THRESHOLD_WORK/cat.png 44 3 cat
venv/bin/python tools/render/thresholds/crop.py $THRESHOLD_WORK/cat.png home cat
```

Draw the patch from the same script as the picture it lies on, or its edges will show.
