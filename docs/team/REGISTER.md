# Agent register (both sessions, hard limit 17)

| #   | Session | Lane          | Branch       | State (22 Dec)                                |
| --- | ------- | ------------- | ------------ | --------------------------------------------- |
| 1   | A       | frame         | d21-frame    | running                                       |
| 2   | A       | load          | d21-load     | running                                       |
| 3   | A       | upright (HUD) | d21-upright  | running                                       |
| 4   | A       | bodies        | d21-bodies   | running                                       |
| 5   | A       | landing       | d21-landing  | running                                       |
| 6   | A       | media         | d21-media    | running                                       |
| 7   | A       | slop auditor  | d21-slop     | starting                                      |
| -   | A       | films         | d21-films    | paused on the founder's word, work kept       |
| 8   | B       | motion        | t22-motion   | running since 22 Dec; milestone 1 in progress |
| 9   | B       | world         | t22-world    | running since 22 Dec; milestone 1 in progress |
| 10  | B       | design        | t22-design   | running since 22 Dec; milestone 1 in progress |
| 11  | B       | commerce      | t22-commerce | running since 22 Dec; milestone 1 in progress |
| 12  | B       | controls      | t22-controls | running since 22 Dec; milestone 1 in progress |
| 13  | B       | backend       | t22-backend  | running since 22 Dec; milestone 1 in progress |

## Session B (lead on `t22-lead`)

Rules for these lanes: `docs/team/SESSION-B.md`. Worktrees under `.claude/worktrees/t22-<lane>`. One shared render lock for 3D pages, two heavy slots.

| Lane                                                              | First milestone                                         | Client port | Server port |
| ----------------------------------------------------------------- | ------------------------------------------------------- | ----------- | ----------- |
| motion                                                            | action audit with frame sequences; sleep fixed          | 5301        | 2601        |
| world                                                             | world audit; the bungalow, whole                        | 5302        | 2602        |
| design                                                            | shared tokens, components, `docs/design/SYSTEM.md`      | 5303        | 2603        |
| commerce                                                          | money-path audit; purchase proven end to end            | 5304        | 2604        |
| controls                                                          | the moves-by-itself report, causes fixed and tested     | 5305        | 2605        |
| backend                                                           | message audit; validation, shared objects, reconnection | 5306        | 2606        |
| garments (added 22 Dec on the coordinator's word, agent 14 of 17) | the Banker's suit lifted onto a second raccoon          | 5307        | 2607        |
