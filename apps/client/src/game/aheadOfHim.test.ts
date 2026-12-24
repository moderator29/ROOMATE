/** What he picks starts to come when he picks it, its way in first. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  filesOnArrival,
  firstSetOf,
  HOME_UNIT,
  HOSPITAL,
  THE_GREEN,
  thresholdOf,
  thresholdPicture,
} from '@roomate/content';
import { usePlace } from '../world/place/placeStore.ts';

const code = vi.hoisted(() => vi.fn((_: string) => Promise.resolve()));
vi.mock('./places.tsx', () => ({ fetchPlaceCode: code }));
const { fetchPicked, fetchWayIn } = await import('./aheadOfHim.ts');

const pictures: string[] = [];

function anUprightPhone(): void {
  pictures.length = 0;
  code.mockClear();
  vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
  vi.stubGlobal('fetch', () => Promise.resolve(new Response('')));
  vi.stubGlobal(
    'Image',
    class {
      set src(url: string) {
        pictures.push(url);
      }
    },
  );
  usePlace.setState({ place: HOME_UNIT });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a place he picks, on the map or in Go', () => {
  it.each([THE_GREEN, HOSPITAL])('%s: its way in is asked for, and its code', (place) => {
    anUprightPhone();
    fetchPicked(place);
    expect(pictures).toEqual([thresholdPicture(thresholdOf(place, HOME_UNIT, place), 'tall')]);
    expect(code).toHaveBeenCalledTimes(1);
  });

  it('asks for what the door waits for first and alone, and the rest once that is in', async () => {
    anUprightPhone();
    const asked: string[] = [];
    let answer: () => void = () => undefined;
    const line = new Promise<void>((resolve) => {
      answer = resolve;
    });
    vi.stubGlobal('fetch', async (url: string) => {
      asked.push(url);
      await line;
      return new Response('');
    });
    vi.stubGlobal('window', { location: { search: '' } });
    vi.resetModules();
    (await import('./aheadOfHim.ts')).fetchPlace(THE_GREEN);
    expect(asked).toEqual(firstSetOf(THE_GREEN));
    answer();
    await vi.waitFor(() => {
      expect(asked).toEqual([...firstSetOf(THE_GREEN), ...filesOnArrival(THE_GREEN)]);
    });
  });

  it('a row he only reads costs him the picture and nothing else', () => {
    anUprightPhone();
    fetchWayIn(THE_GREEN);
    expect(pictures).toHaveLength(1);
    expect(code).not.toHaveBeenCalled();
  });
});
