/**
 * Failures, written as if the flat is at fault and never the player.
 *
 * Every one has a retry verb. Never "OK", never "Error", never a code the
 * player cannot use. Technical detail goes to the console, not the screen.
 */

import { type ErrorCopy } from './types.js';

export const ERROR_COPY = {
  roomNotFound: {
    title: { id: 'error.room.notfound.title', text: 'No flat at that code' },
    body: {
      id: 'error.room.notfound.body',
      text: 'Check the code with your friend and try again.',
    },
    action: { id: 'error.room.notfound.action', text: 'Try again' },
  },
  roomFull: {
    title: { id: 'error.room.full.title', text: 'That flat is full' },
    body: { id: 'error.room.full.body', text: 'Four raccoons is already two too many.' },
    action: { id: 'error.room.full.action', text: 'Find another flat' },
  },
  serverUnreachable: {
    title: { id: 'error.server.unreachable.title', text: 'Cannot reach the flat' },
    body: { id: 'error.server.unreachable.body', text: 'The door is stuck. Give it another push.' },
    action: { id: 'error.server.unreachable.action', text: 'Retry' },
  },
  connectionLost: {
    title: { id: 'error.connection.lost.title', text: 'You dropped out' },
    body: {
      id: 'error.connection.lost.body',
      text: 'The flat carried on without you. Go back in?',
    },
    action: { id: 'error.connection.lost.action', text: 'Rejoin' },
  },
  reconnecting: {
    title: { id: 'error.reconnecting.title', text: 'Finding the flat again' },
    body: { id: 'error.reconnecting.body', text: 'Hold on, we are jiggling the key.' },
    action: { id: 'error.reconnecting.action', text: 'Cancel' },
  },
  nameTaken: {
    title: { id: 'error.name.taken.title', text: 'That name is taken' },
    body: { id: 'error.name.taken.body', text: 'Another raccoon got there first. Pick another.' },
    action: { id: 'error.name.taken.action', text: 'Change name' },
  },
  nameTooShort: {
    title: { id: 'error.name.short.title', text: 'A bit short' },
    body: { id: 'error.name.short.body', text: 'Three letters or more, so we can shout it.' },
    action: { id: 'error.name.short.action', text: 'Edit name' },
  },
  nameTooLong: {
    title: { id: 'error.name.long.title', text: 'A bit long' },
    body: { id: 'error.name.long.body', text: 'Sixteen letters is the most a nameplate holds.' },
    action: { id: 'error.name.long.action', text: 'Edit name' },
  },
  nameNotAllowed: {
    title: { id: 'error.name.blocked.title', text: 'Pick a different name' },
    body: { id: 'error.name.blocked.body', text: 'That one will not fly in a shared flat.' },
    action: { id: 'error.name.blocked.action', text: 'Change name' },
  },
  saveFailed: {
    title: { id: 'error.save.failed.title', text: 'That did not save' },
    body: { id: 'error.save.failed.body', text: 'Nothing is lost. Try saving once more.' },
    action: { id: 'error.save.failed.action', text: 'Save again' },
  },
  purchaseFailed: {
    title: { id: 'error.purchase.failed.title', text: 'The till jammed' },
    body: { id: 'error.purchase.failed.body', text: 'No coins were taken. Give it another go.' },
    action: { id: 'error.purchase.failed.action', text: 'Try again' },
  },
  webglUnsupported: {
    title: { id: 'error.webgl.title', text: 'This browser cannot open the flat' },
    body: { id: 'error.webgl.body', text: 'Try a recent Chrome, Safari or Firefox.' },
    action: { id: 'error.webgl.action', text: 'Reload' },
  },
  unknown: {
    title: { id: 'error.unknown.title', text: 'Something went sideways' },
    body: { id: 'error.unknown.body', text: 'Not your fault. One more try usually does it.' },
    action: { id: 'error.unknown.action', text: 'Try again' },
  },
} as const satisfies Readonly<Record<string, ErrorCopy>>;

export type ErrorKey = keyof typeof ERROR_COPY;
