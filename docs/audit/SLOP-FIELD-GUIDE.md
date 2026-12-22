# Field guide: what makes work read as machine-made, and the professional fix

Lane `slop`, 22 December 2026. Companion to `SLOP-AUDIT.md`, which applies this guide to ROOMATE.

How to use it: every row is a tell you can check in a picture or with a search, and the fix a professional team would apply. The tells share one cause. A generator, left alone, produces the most common answer to each small question (which colour, which radius, which word, which file to add) and never goes back to remove anything. So the work is locally tidy and globally unchosen: everything is present, nothing was decided. The fix is always the same two moves. Decide once, in one place. Then delete what the decision made unnecessary.

Sources are listed at the end with the date each was read. Where a row has no source number it is this lane's own working rule, written from engineering practice, and is marked "(own)".

## 1. Interface

| Tell | Why it reads as generated | The professional fix |
|---|---|---|
| Purple, indigo or blue-violet gradients and haze as the default background [1][2] | It is the median dark web-app look; nobody chose it for this product | One dominant colour, one accent, one neutral, each with a stated job [2]. For ROOMATE: ink navy, gold, daylight neutrals (`docs/team/TRANSFORMATION.md`, "One look") |
| Glass cards: blur, translucent fill, hairline border [1] | Decoration that carries no meaning and costs a compositing pass on a phone | Flat opaque surfaces. Keep an effect only where it responds to the player or marks a state [2] |
| Everything inside a card, cards inside cards, the same radius, border and shadow on all of them [1][2] | Grouping done by boxes because boxes are easy to emit | Group with space, alignment and type. Keep a card only for a thing that can be acted on by itself [2] |
| Three or more identical rows or tiles in a column [1] | Layout by repetition; no hierarchy between first and tenth | Rank the content. One primary thing gets size and position; the rest become a compact list |
| Centred everything, symmetric grids [1] | No reading order was chosen | Left-aligned text on a phone; centre only short single statements |
| Eyebrow labels in capitals with wide tracking above each heading [1] | A template habit; adds a line of noise per section | Sentence case. A heading does not need a second, smaller heading |
| Pill badges and chips on everything [1] | Status-shaped decoration with no status behind it | A badge only where a state exists and changes [2] |
| Icon soup: an icon on every row, mixed weights, icons that need their label to be understood [1] | Icons added because the library was there | One family, one stroke weight; an icon only where it is recognised without its label; never truncate the label to keep the icon |
| Emoji used as icons [1][2] | Substitutes for an icon system | None in the interface (`CLAUDE.md` section 6) |
| Dots and rings that suggest a state and have none [2] | Liveness theatre | Map each dot to a defined state or remove it |
| Glow on idle elements [2] | Emphasis spent on nothing | Glow only on the active or earned thing |
| Filler copy: buzzwords, "not X, but Y", descriptions of self-explanatory controls, spelled-out explanations of the screen itself [1] | Text produced to fill a box | Write the outcome in the player's words; delete any line the screen works without |
| Invented statistics, testimonials, player counts [1] | Proof that cannot be traced | Show only numbers that come from state. An honest empty state beats an invented full one |
| Inconsistent spacing and several type sizes for the same job [1] | Each screen solved on its own | One spacing scale and one type scale as tokens; a guard that fails on raw values |
| Arrows or chevrons on every button and row [1] | Default affordance noise | A chevron only where the row navigates and nothing else says so |
| Scroll-triggered fade-ins on every section [1] | Motion with no cause | Motion only as a response to input or a change of state |

## 2. Code

| Tell | Why it reads as generated | The professional fix |
|---|---|---|
| Unused constructs: exports nothing imports, files nothing reaches, parameters never read [3] | A generator adds the helper it expects to need and never returns to check | A dead-code pass in CI (import-graph check); delete on sight |
| Duplicate systems: two modules that answer the same question, the newer one wired, the older left "until" [3][4] | Each session builds its own copy next to the last one | One owner per concern, named in a map of the code; the second copy is deleted in the commit that supersedes it |
| Repetition in place of a helper [3] | Copying a working block is the cheapest next step | Extract when the third copy appears; test the helper once |
| Dead abstractions: an interface with one implementation, a "seam" for a future nobody scheduled (own) | The abstraction is written as an apology for the missing feature | Write the concrete thing. Add the seam when the second caller exists |
| Comment noise: comments that narrate history ("since the first week", "Lane 6 owns"), restate the code, or argue with an earlier version (own) | The comment is the generator talking to its reviewer, not to the next reader | Comments say why, in the present tense. History lives in git and in the decisions log |
| Swallowed errors: `catch {}` or `.catch(() => {})` with nothing reported [4] | Makes the run look green | Catch only what you can name; report the rest once; never show success after a failed call |
| Fake handlers: `onClick={() => {}}`, handlers that only log (own) | The control was drawn before the feature existed | A control ships with its effect or does not ship |
| Type escapes: `any`, `as unknown as`, non-null `!` (own) | Silences the compiler in place of modelling the data | Parse at the boundary (zod), keep types honest inside |
| Tests that assert nothing, or assert the implementation back to itself (own) | Coverage theatre | Each test names one behaviour and would fail if it broke; picture-taking scripts are tools, not tests |
| Tests that still assert a rule the product has dropped (own) | Nothing removes a test when the rule changes | When a decision reverses, delete or invert its tests in the same commit |
| Config never read, flags with one value (own) | Options added "for flexibility" | Remove the option; keep the value as a constant |
| Passing tests taken as proof of quality [5] | Functional pass rate does not track static-analysis defects or security issues | Static analysis, review and a running check as separate gates [5] |
| Leftover debugging and hard-coded values [3] | Left in from the generation loop | Lint rule; tuning in one data package |

## 3. 3D and game

| Tell | Why it reads as generated | The professional fix |
|---|---|---|
| Repeated boxes with recolours standing in for buildings and props (own) | Geometry is emitted from code because code is what the generator can write | A small kit of authored, reusable pieces with one material language; fewer places, each dressed fully |
| Floating or intersecting props [6][7] | Placement by coordinates nobody looked at | Snap to the surface under the prop; a placement test for clearance and contact; then look at the picture. Flat placement on uneven ground is the classic visible case [7] |
| Uniform scale and rotation noise (own) | Randomness applied evenly reads as noise, not as use | Vary with intent: clusters, wear where people walk, one hero object per view |
| Set dressing with no story [8] | Props fill space | Dressing tells the player who lives here and what happened; a place should look alive with nobody in it [8] |
| Lights without purpose (own) | A light added per room by habit | Every light has a visible source (window, lamp, sign) and a job; count them per view |
| Places that are only a front (own; `CLAUDE.md` section 2) | Breadth is cheap to generate, depth is not | A place is not listed until everything that belongs in it is there and works |
| Animation that plays but does not connect: sitting beside the chair, hands near the object, feet sliding [9][10][11] | A clip is triggered at a position; nothing aligns body to object | Approach, align, act, exit. Scale the clip's own motion to the speed so planted feet stay planted [9][11]; contact points authored per object; IK or warping only between solid contacts [10] |
| Blends that hide anticipation or run out of frames [9] | Fixed cross-fade applied everywhere | Blend length per transition; outgoing clip must still be moving for the whole blend [9] |
| Motion with no weight: constant speed, no ease, no follow-through [12] | Interpolation without animation principles | Anticipation, slow in and out, arcs, overlap, secondary action [12] |
| Identical gait and idle on every character [12] | One clip set shared | Appeal comes from personality in motion [12]: per-character posture, tempo and idle |
| Hand-fixing data problems clip by clip [9] | No pipeline | Verification scripts across all assets [9] |

## 4. Flows

Judged against the ten usability heuristics [13], which predate all of this and still describe every failure below.

| Tell | Heuristic broken [13] | The professional fix |
|---|---|---|
| A button that does nothing, or opens a screen that says only what it will be | Visibility of system status | Ship the control with its effect; otherwise remove the control |
| A label that promises one thing and opens another | Match with the real world; consistency | Name the destination for what the player finds there |
| Success shown when the call failed, or before it returned | Visibility of system status; error recovery | Optimistic only where a rollback is drawn; otherwise wait and confirm |
| Dead ends: a screen with no way on except Back | User control and freedom | Every empty or finished state names the next action |
| States that cannot be reached (a branch for a server that is not deployed, a screen with no entry) | Aesthetic and minimalist design | Delete, or hide behind a build flag that removes the code |
| A menu of everything: ten equal destinations on the first screen | Recognition, minimalism | Three or four primary places; the rest one level down |
| A ceremony the system does not back (a proof, a rank, a season) | Match with the real world | Draw only what the system does today |
| Truncated labels, text that wraps a word per line, controls under the thumb's reach | Error prevention | Design at the smallest target first (360 wide), then widen |

## 5. How to keep it out (process)

1. **Generate, then audit against a list.** A ban list alone moves everyone to the next most common default; a second pass against a written checklist works better [14]. This guide is that checklist.
2. **Real content before layout.** Supply the actual names, prices and states; do not let layout invent them [1].
3. **One owner per concern** and a guard for each decision that matters (raw colour, raw radius, second button implementation, unreferenced file).
4. **A picture at the smallest phone size is part of the change.** Most findings in the audit are visible in one screenshot at 390 wide and invisible in the diff.
5. **Deletion is a deliverable.** A change that supersedes something removes it in the same commit.

## Sources

Read on 22 December 2026 unless noted.

1. Andrija Prelec, "60 signs of AI slop in UI design", Supercharge Design, 18 December 2026. https://supercharge.design/blog/60-signs-of-ai-slop-in-ui-design
2. Jeff Humble, "7 Signs a UI Has Been Vibe Coded (And How to Avoid Them)", The Fountain Institute (dated 24 April, year not shown on the page). https://www.thefountaininstitute.com/blog/signs-vibe-coded-ui
3. Domenico Cotroneo, Cristina Improta, Pietro Liguori, "Human-Written vs. AI-Generated Code: A Large-Scale Study of Defects, Vulnerabilities, and Complexity", arXiv:2508.21634, 29 August 2025 (ISSRE 2025). Finding used: generated code is simpler and more repetitive, and more prone to unused constructs and hard-coded debugging. https://arxiv.org/abs/2508.21634
4. "AI Code Has 70% More Bugs, Trust Falls to 33%", Tech Insider, 2026: a secondary report of GitClear's figures on duplicated blocks and error-masking constructs. Seen only as a search summary and not checked against GitClear's own report, so the audit relies on it for direction only, not for numbers. https://tech-insider.org/ai-code-quality-crisis-2026/
5. "Assessing the Quality and Security of AI-Generated Code: A Quantitative Analysis", arXiv:2508.14727, August 2025. Finding used (from the search summary of the paper): functional test pass rate did not correlate with static-analysis quality or security. https://arxiv.org/abs/2508.14727
6. "Creating Worlds", Game Developer: set dressing done without an artist's eye produces intersecting buildings and oddly placed assets (search summary). https://gamedeveloper.com/art/creating-worlds
7. A widely discussed shipped example of flat-placed furniture hovering over sloped ground, from a search summary of an article this file does not link because its title names another game (the name guard).
8. A game platform's public creator documentation, "Construct your world" (environmental art curriculum): set dressing gives direct and indirect information and makes a place believable with nobody in it. Not linked, because the platform's name is on the name guard's list; the page was read on 22 December 2026.
9. JC Delannoy, "Common mistakes in game animation", Game Developer, 6 October 2016. https://www.gamedeveloper.com/programming/common-mistakes-in-game-animation
10. GDC Vault session listing, "Fitting the World: A Biomechanical Approach to Foot IK" (listing only; the talk was not viewed). https://gdcvault.com/play/1023009/
11. SIGGRAPH 2021 talk, "The Right Foot in the Wrong Place" (stride retargeting by scaling root motion; search summary only). https://history.siggraph.org/wp-content/uploads/2022/06/2021-Talks-Heuvel_The-Right-Foot-in-the-Wrong-Place.pdf
12. Christopher Totten, "12 principles for game animation", Game Developer, 2 December 2021. https://gamedeveloper.com/blogs/12-principles-for-game-animation
13. Jakob Nielsen, "10 Usability Heuristics for User Interface Design", Nielsen Norman Group, 1994, last reviewed 30 January 2024. https://www.nngroup.com/articles/ten-usability-heuristics/
14. "How to Stop AI from Designing Obviously AI-Generated UIs: A Viral Audit Checklist and the Half It Cannot Fix", yage.ai, 12 December 2026 (search summary only). https://yage.ai/share/llm-ui-smells-two-step-audit-en-20261212.html

Not every public claim found was usable. Most writing on this subject is practitioner opinion, and two of the quantitative claims (source 4) could not be traced to their origin; they are marked above and nothing in the audit depends on them.
