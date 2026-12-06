# Feature priority matrix

Priority is value to the player divided by cost and risk, with the gate it
belongs to. P0 blocks the Clean Demo. P1 is the first playable expansion.
P2 is an advanced system. P3 is long-term.

| #   | Feature                         | Priority | Value                                   | Cost        | Risk                           | Gate |
| --- | ------------------------------- | -------- | --------------------------------------- | ----------- | ------------------------------ | ---- |
| 1   | Deploy on a URL                 | **P0**   | Total — nothing is testable without it  | Low         | Account access only            | 1    |
| 2   | Two-device multiplayer live     | **P0**   | Half the founder's gate                 | Low — built | Needs a game server host       | 1    |
| 3   | Character test quality          | **P0**   | The other half of the gate              | Done        | —                              | 1    |
| 4   | Frame rate on a real phone      | **P0**   | A demo that stutters is a no            | Unknown     | **Never measured on a device** | 1    |
| 5   | The grocery opens               | P1       | First loop outside the flat             | Medium      | Two scenes resident at once    | 2    |
| 6   | A walkable street               | P1       | The world stops being one room          | Medium      | Draw calls, memory             | 2    |
| 7   | Travel as a moment              | P1       | Most feeling per unit of work           | Low         | —                              | 2    |
| 8   | Wardrobe over fixed characters  | P1       | Creator depth without breaking the cast | Medium      | Needs founder approval         | 2    |
| 9   | Ambient raccoons                | P2       | The block is alive                      | Medium      | AI cost at scale               | 3    |
| 10  | Weather, day/night that matters | P2       | Texture, replay                         | Medium      | —                              | 3    |
| 11  | Accounts and persistence        | P2       | Nothing retains without it              | High        | Auth, data, privacy            | 4    |
| 12  | Shareable end-of-week card      | P2       | Earned social proof                     | Medium      | —                              | 4    |
| 13  | Several households              | P3       | The world                               | High        | Server scale                   | 5    |
| 14  | Ownership and upgrades          | P3       | Long-term pull                          | High        | Economy balance                | 5    |

## The uncomfortable one

**Number 4.** Every frame rate anyone has quoted on this project came from a
container with no GPU, running software rasterisation. CLAUDE.md section 3
requires 30 fps on a mid-range Android. Nobody has ever opened this game on a
phone. That is a P0 the team cannot close by itself and it should be the first
thing done once a URL exists.
