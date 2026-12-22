# Recommendations: lane `slop`

What, why, size, state. Detail and evidence are in `docs/audit/SLOP-AUDIT.md`.

| What                                                                                      | Why                                                             | Size   | State                                                                            |
| ----------------------------------------------------------------------------------------- | --------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------- |
| Delete unreferenced files and exports with no user                                        | Dead code hides what is live                                    | Small  | Built (5 files, 27 exports)                                                      |
| A guard that fails on a package export nothing reads, with an allowlist that only shrinks | Stops the dead pile growing back                                | Small  | Built (`tools/guards/exports.test.ts`)                                           |
| A guard on new comments that name a lane or a wave                                        | 647 such comments today; history belongs in git                 | Small  | Next                                                                             |
| Move picture scripts out of `tests/e2e` into `tools/stills`                               | 85 of 168 specs are picture scripts; green means little         | Medium | Next, after lanes merge their specs                                              |
| One level component, one raccoon portrait component, one coin icon                        | Each is drawn three ways today                                  | Medium | Needs design and commerce                                                        |
| Merge the Den and the profile; rename Leaderboard and Friends for what they hold          | Labels promise what the screen does not have                    | Medium | Needs commerce                                                                   |
| One server-owned purse                                                                    | Play money is editable in the browser; two scales               | Large  | Needs backend; needs the founder before any public claim about fairness or scale |
| A placement test: every small prop rests on a sensible surface                            | Laptops and mugs on the floor by doors                          | Medium | Needs world                                                                      |
| Arrival framing rule: the raccoon and the place's door are in the first frame             | The first street frame shows tarmac                             | Small  | Needs controls                                                                   |
| Archive docs before 15 December behind one index; one live queue under 300 lines          | 391 files, 131,739 lines; agents are told not to read the queue | Medium | Needs the coordinator                                                            |
