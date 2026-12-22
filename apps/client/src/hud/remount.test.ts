/**
 * The HUD goes away with its screen, and an effect runs again whenever what
 * it watches changes. Each of these was a real fault of that kind: a timer or
 * a note of its own that was lost, or kept, when it should not have been.
 */

import { createElement as h } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  HUD_CURTAIN,
  MEET_QUEST_ID,
  PAIR_CHIPS,
  SPEECH_TIMING,
  getCharacter,
  type CharacterId,
} from '@roomate/content';
import { interactionsForKind } from '@roomate/sim';
import { useGameStore, type AgentView, type Bubble, type Roommate } from '../game/store.ts';
import type { GameApi } from '../game/types.ts';
import { useWorldLoad } from '../perf/worldLoad.ts';
import { beginPlacementFrame, publishPlacement } from '../overlay/placements.ts';
import { ActionPrompt } from './ActionPrompt.tsx';
import { Curtain } from './Curtain.tsx';
import { HourAndRent } from './HourAndRent.tsx';
import { OffscreenMarkers } from './OffscreenMarkers.tsx';
import { PairChips } from './PairChips.tsx';
import { QuestCard } from './QuestCard.tsx';
import { RoomTitle } from './RoomTitle.tsx';
import { SpeechLayer } from './SpeechLayer.tsx';
import {
  byTestId,
  drawFrame,
  drawnAll,
  mount,
  openPage,
  pass,
  press,
  settled,
} from './miniDom.testkit.ts';
import { NEWS_MS } from './useNewsOpen.ts';
import styles from './hud.module.css';

const fresh = useGameStore.getState();
const patch = (state: Partial<typeof fresh>): Promise<void> =>
  settled(() => {
    useGameStore.setState(state);
  });
/* Nothing here presses a key that reaches the game. */
const game = {} as GameApi;

let leave: () => Promise<void> = () => Promise.resolve();
beforeEach(() => {
  openPage();
  useGameStore.setState(fresh, true);
});
afterEach(async () => {
  await leave();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('the edge tab', () => {
  const mate = (id: CharacterId, met: boolean): Roommate => ({
    id,
    name: getCharacter(id).name,
    level: 1,
    online: true,
    host: false,
    doing: '',
    mark: met ? 'heart' : 'question',
    met,
  });
  const pointing = async (): Promise<readonly string[]> => {
    beginPlacementFrame();
    publishPlacement('plate-freeloader', -200, 400, false);
    publishPlacement('plate-billpayer', -300, 400, false);
    await drawFrame();
    return ['freeloader', 'billpayer'].filter(
      (id) => byTestId(`mark-${id}`)?.style['--mark'] === '1',
    );
  };

  it('never points at somebody met before the screen closed', async () => {
    const agents = ['freeloader', 'billpayer'].map((id) => ({ id })) as unknown as AgentView[];
    await patch({
      quest: { id: MEET_QUEST_ID } as unknown as typeof fresh.quest,
      agents,
      roommates: [mate('freeloader', true), mate('billpayer', false)],
    });
    leave = await mount(h(OffscreenMarkers));
    expect(await pointing()).toEqual(['billpayer']);
  });
});

describe('the room name', () => {
  it('goes when he is between rooms before its time is up', async () => {
    await patch({ roomName: 'Kitchen' });
    leave = await mount(h(RoomTitle));
    expect(byTestId('room-title')?.textContent).toBe('Kitchen');
    await pass(500);
    await patch({ roomName: null });
    await pass(5000);
    expect(byTestId('room-title')).toBeNull();
  });
});

describe('a line somebody says', () => {
  const line = (id: number, actorId: string): Bubble => ({
    id,
    actorId,
    text: 'Is there food?',
    tone: 'say',
    bornAt: performance.now(),
  });
  const fading = (actorId: string): boolean =>
    byTestId(`say-${actorId}`)
      ?.className.split(' ')
      .includes(styles.bubbleOut ?? '?') ?? false;

  it('fades on its own time, whoever speaks after it', async () => {
    const first = line(1, 'freeloader');
    await patch({ bubbles: [first] });
    leave = await mount(h(SpeechLayer));
    await pass(SPEECH_TIMING.holdSeconds * 1000 - 1000);
    await patch({ bubbles: [first, line(2, 'billpayer')] });
    await pass(800);
    expect(fading('freeloader')).toBe(true);
    expect(fading('billpayer')).toBe(false);
  });
});

describe('the list of what to do with a roommate', () => {
  const beside = (id: CharacterId): typeof fresh.pair => ({
    id,
    name: getCharacter(id).name,
    x: 0,
    z: 0,
    offers: PAIR_CHIPS.map((chip) => ({ chip, ok: true, refusal: null, objectId: null })),
  });

  it('is never found open for the next roommate, nor for the same one later', async () => {
    await patch({ pair: beside('freeloader') });
    leave = await mount(h(PairChips, { game }));
    await press('pair-toggle');
    expect(byTestId('pair-list')).not.toBeNull();
    await patch({ pair: beside('billpayer') });
    /* The old list folds away first. */
    await pass(200);
    expect(byTestId('pair-list')).toBeNull();

    await press('pair-toggle');
    await patch({ pair: null });
    await patch({ pair: beside('billpayer') });
    expect(byTestId('pair-toggle')).not.toBeNull();
    expect(byTestId('pair-list')).toBeNull();
  });
});

describe('the list of what to do with a thing', () => {
  const fridge = {
    objectId: 'fridge',
    kind: 'fridge',
    room: 'kitchen',
    distance: 1,
    interactions: interactionsForKind('fridge'),
  } as unknown as (typeof fresh.nearby)[number];

  it('stays while a stranger walks past, and is not found open after a chore', async () => {
    expect(fridge.interactions.length).toBeGreaterThan(1);
    await patch({ nearby: [fridge] });
    leave = await mount(h(ActionPrompt, { game }));
    await press('action-button', 'onContextMenu');
    expect(byTestId('verb-sheet')).not.toBeNull();
    await patch({ greetable: ['freeloader'] });
    expect(byTestId('verb-sheet')).not.toBeNull();
    await patch({ greetable: [] });

    const action = { tag: 'Tidy', objectName: null, showRing: false, progress: 0 };
    await patch({ action: action as unknown as typeof fresh.action });
    await patch({ action: null });
    await pass(1000);
    expect(byTestId('action-button')).not.toBeNull();
    expect(byTestId('verb-sheet')).toBeNull();
  });
});

describe('the curtain over the room', () => {
  const up = (): boolean => useWorldLoad.getState().curtainUp;

  it('says it is up from its first draw until it has fully lifted', async () => {
    expect(up()).toBe(false);
    leave = await mount(h(Curtain));
    expect(byTestId('flat-curtain')).not.toBeNull();
    expect(up()).toBe(true);
    /* No canvas ever comes here, so the longest wait lifts it. */
    const later = Date.now() + HUD_CURTAIN.maxMs + 100;
    const clock = vi.spyOn(Date, 'now').mockReturnValue(later);
    await drawFrame();
    clock.mockRestore();
    expect(up()).toBe(true);
    await pass(HUD_CURTAIN.liftMs + 100);
    expect(byTestId('flat-curtain')).toBeNull();
    expect(up()).toBe(false);
  });

  it('says it is down when the screen goes before it lifts', async () => {
    const gone = await mount(h(Curtain));
    expect(up()).toBe(true);
    await gone();
    expect(up()).toBe(false);
  });
});

describe('the main key', () => {
  const kettle = {
    objectId: 'kettle',
    kind: 'kettle',
    room: 'kitchen',
    distance: 1,
    interactions: interactionsForKind('kettle').slice(0, 1),
  } as unknown as (typeof fresh.nearby)[number];
  const leavingKeys = (): number =>
    [...drawnAll(styles.actionButton ?? '?')].filter(
      (one) => one.getAttribute('data-leaving') !== null,
    ).length;

  it('does the thing it names on a tap, and shows everything on a hold', async () => {
    const done: string[] = [];
    const taking = {
      interact: (id: string, verb: string) => done.push(`${id} ${verb}`),
    } as unknown as GameApi;
    const all = { ...kettle, interactions: interactionsForKind('kettle') };
    expect(all.interactions.length).toBeGreaterThan(1);
    await patch({ nearby: [all] });
    leave = await mount(h(ActionPrompt, { game: taking }));
    await press('action-button', 'onPointerDown');
    await pass(200);
    await press('action-button', 'onPointerUp');
    await press('action-button');
    expect(done).toEqual([`kettle ${all.interactions[0]?.verb ?? ''}`]);
    expect(byTestId('verb-sheet')).toBeNull();

    await press('action-button', 'onPointerDown');
    await pass(450);
    expect(byTestId('verb-sheet')).not.toBeNull();
    await press('action-button');
    expect(done).toHaveLength(1);
  });

  it('goes out as a picture of its last offer, and is gone when the motion is', async () => {
    await patch({ nearby: [kettle] });
    leave = await mount(h(ActionPrompt, { game }));
    expect(byTestId('action-button')).not.toBeNull();
    await patch({ nearby: [] });
    expect(byTestId('action-button')).toBeNull();
    expect(leavingKeys()).toBe(1);
    await pass(200);
    expect(leavingKeys()).toBe(0);
  });
});

describe('rent that is near', () => {
  it('is said once under the hour, folds, and stays to be pressed', async () => {
    useWorldLoad.setState({ stage: 'ready' });
    await patch({ daysUntilRent: 1 });
    leave = await mount(h(HourAndRent, { game }));
    expect(byTestId('rent-notice')?.textContent).toBe('Rent is due tomorrow');
    await pass(3000);
    await pass(200);
    expect(byTestId('rent-notice')).toBeNull();
    expect(byTestId('clock-pill')?.tagName).toBe('button');
    await press('clock-pill');
    expect(byTestId('rent-sheet')).not.toBeNull();
  });

  it('is not mentioned while it is far off', async () => {
    useWorldLoad.setState({ stage: 'ready' });
    await patch({ daysUntilRent: 5 });
    leave = await mount(h(HourAndRent, { game }));
    expect(byTestId('rent-notice')).toBeNull();
    expect(byTestId('clock-pill')?.tagName).toBe('div');
  });
});

describe('two pieces of news at once', () => {
  it('stand one after the other, never together', async () => {
    useWorldLoad.setState({ stage: 'ready' });
    await patch({
      daysUntilRent: 0,
      quest: {
        id: 'news-order',
        kind: 'rent-paid',
        title: 'Pay up',
        condition: 'Pay the rent.',
        reward: 100,
      } as unknown as typeof fresh.quest,
    });
    leave = await mount(h('div', null, h(QuestCard), h(HourAndRent, { game })));
    const asked = (): string | null =>
      byTestId('quest-toggle')?.getAttribute('aria-expanded') ?? null;
    expect(asked()).toBe('true');
    expect(byTestId('rent-notice')).toBeNull();
    await pass(NEWS_MS);
    expect(asked()).toBe('false');
    expect(byTestId('rent-notice')?.textContent).toBe('Rent is due today');
  });
});
