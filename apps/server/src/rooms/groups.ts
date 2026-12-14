/**
 * Group chats on the phone, held by the room.
 *
 * A group lives as long as the room does and only ever holds people in it.
 * The rules here are pure so they are tested without a socket: who may
 * invite (members), who may join (the invited), how big a group may get,
 * and that a player who leaves the room leaves every group with them. The
 * room does the sending; this decides what is true.
 */

import { PHONE_WIRE, type GroupView, type SocialRefusal } from '@roomate/shared';

export interface Group {
  readonly id: string;
  readonly name: string;
  readonly members: readonly string[];
  readonly invited: readonly string[];
}

export type Groups = ReadonlyMap<string, Group>;

export type GroupStep =
  | { readonly ok: true; readonly groups: Groups; readonly group: Group }
  | { readonly ok: false; readonly code: SocialRefusal };

function put(groups: Groups, group: Group): Groups {
  const next = new Map(groups);
  next.set(group.id, group);
  return next;
}

function size(group: Group): number {
  return group.members.length + group.invited.length;
}

/** A new group of one, with the people named invited. */
export function createGroup(
  groups: Groups,
  id: string,
  name: string,
  owner: string,
  invite: readonly string[],
): GroupStep {
  const tidy = name.replace(/\s+/gu, ' ').trim();
  if (tidy.length === 0) return { ok: false, code: 'empty' };
  const invited = [...new Set(invite)].filter((who) => who !== owner);
  if (invited.length === 0) return { ok: false, code: 'self' };
  if (invited.length + 1 > PHONE_WIRE.groupMaxPeople) return { ok: false, code: 'too-long' };
  const group: Group = { id, name: tidy, members: [owner], invited };
  return { ok: true, groups: put(groups, group), group };
}

/** A member asks one more player along. */
export function inviteTo(groups: Groups, id: string, by: string, to: string): GroupStep {
  const group = groups.get(id);
  if (group === undefined || !group.members.includes(by)) return { ok: false, code: 'gone' };
  if (group.members.includes(to) || group.invited.includes(to)) return { ok: false, code: 'self' };
  if (size(group) + 1 > PHONE_WIRE.groupMaxPeople) return { ok: false, code: 'too-long' };
  const next = { ...group, invited: [...group.invited, to] };
  return { ok: true, groups: put(groups, next), group: next };
}

/** An invited player joins, or says no. Saying no takes them off the list. */
export function answer(groups: Groups, id: string, who: string, join: boolean): GroupStep {
  const group = groups.get(id);
  if (group === undefined || !group.invited.includes(who)) return { ok: false, code: 'gone' };
  const invited = group.invited.filter((item) => item !== who);
  const members = join ? [...group.members, who] : group.members;
  const next = { ...group, invited, members };
  return { ok: true, groups: put(groups, next), group: next };
}

/**
 * Takes a player out of one group, or every group when `id` is null (they
 * left the room). Returns the groups that changed, and those that closed
 * because nobody was left in them.
 */
export function leave(
  groups: Groups,
  who: string,
  id: string | null,
): {
  readonly groups: Groups;
  readonly changed: readonly Group[];
  readonly closed: readonly Group[];
} {
  const next = new Map(groups);
  const changed: Group[] = [];
  const closed: Group[] = [];
  for (const group of groups.values()) {
    if (id !== null && group.id !== id) continue;
    if (!group.members.includes(who) && !group.invited.includes(who)) continue;
    const updated = {
      ...group,
      members: group.members.filter((item) => item !== who),
      invited: group.invited.filter((item) => item !== who),
    };
    if (updated.members.length === 0) {
      next.delete(group.id);
      closed.push(updated);
    } else {
      next.set(group.id, updated);
      changed.push(updated);
    }
  }
  return { groups: next, changed, closed };
}

/** The group as its members are told about it. */
export function viewOf(group: Group, ref?: string): GroupView {
  return {
    id: group.id,
    name: group.name,
    members: [...group.members],
    invited: [...group.invited],
    ...(ref === undefined ? {} : { ref }),
  };
}
