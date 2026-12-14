/**
 * A venue's mark, drawn from its shapes as the sign canvases draw it: the
 * brand bible's 100 x 100 box, circles, rings, rectangles and polygons in
 * the venue's own palette. Decorative: the name always sits beside it.
 */

import type { NightMark, NightPalette } from '@roomate/content';

interface MarkSvgProps {
  readonly mark: NightMark;
  readonly palette: NightPalette;
  readonly size: number;
}

export function MarkSvg({ mark, palette, size }: MarkSvgProps): React.JSX.Element {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      {mark.shapes.map((shape, index) => {
        const fill = palette[shape.fill];
        switch (shape.shape) {
          case 'circle':
            return <circle key={index} cx={shape.cx} cy={shape.cy} r={shape.r} fill={fill} />;
          case 'ring':
            return (
              <circle
                key={index}
                cx={shape.cx}
                cy={shape.cy}
                r={shape.r}
                fill="none"
                stroke={fill}
                strokeWidth={shape.width}
              />
            );
          case 'rect':
            return (
              <rect
                key={index}
                x={shape.x}
                y={shape.y}
                width={shape.w}
                height={shape.h}
                rx={shape.rx ?? 0}
                fill={fill}
                transform={
                  shape.rotate === undefined
                    ? undefined
                    : `rotate(${String(shape.rotate)} ${String(shape.x + shape.w / 2)} ${String(shape.y + shape.h / 2)})`
                }
              />
            );
          case 'polygon':
            return (
              <polygon
                key={index}
                points={shape.points.map(([x, y]) => `${String(x)},${String(y)}`).join(' ')}
                fill={fill}
              />
            );
        }
      })}
    </svg>
  );
}
