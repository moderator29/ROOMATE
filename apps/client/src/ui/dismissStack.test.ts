/**
 * The counter that decides who Escape belongs to.
 *
 * Small enough to look obvious and worth testing anyway: every bug this
 * could have is a bug where Escape does two things at once, or stops
 * working on every screen for the rest of the session.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { dismissHeld, holdDismiss, resetDismiss } from './dismissStack.ts';

describe('the dismiss stack', () => {
  beforeEach(() => {
    resetDismiss();
  });

  it('is empty until something opens', () => {
    expect(dismissHeld()).toBe(false);
  });

  it('holds while a dialog is open and lets go when it closes', () => {
    const release = holdDismiss();
    expect(dismissHeld()).toBe(true);
    release();
    expect(dismissHeld()).toBe(false);
  });

  it('keeps holding while a modal stands over a sheet', () => {
    const sheet = holdDismiss();
    const modal = holdDismiss();
    modal();
    expect(dismissHeld()).toBe(true);
    sheet();
    expect(dismissHeld()).toBe(false);
  });

  it('ignores a release that comes twice', () => {
    /*
     * React runs an effect's cleanup once, but a double release would take
     * the count below the sheet still open and hand Escape to the screen
     * underneath it. Cheap to make impossible.
     */
    const sheet = holdDismiss();
    const modal = holdDismiss();
    modal();
    modal();
    expect(dismissHeld()).toBe(true);
    sheet();
    expect(dismissHeld()).toBe(false);
  });

  it('never drops below empty', () => {
    const release = holdDismiss();
    release();
    release();
    expect(dismissHeld()).toBe(false);
    const next = holdDismiss();
    expect(dismissHeld()).toBe(true);
    next();
    expect(dismissHeld()).toBe(false);
  });
});
