# The airport's voices: radio chatter and announcements

Ground and tower radio, pilots, and the terminal announcer for Riverside International. They are heard in the game near the gate windows and in film 3, "Take Off". The words live in `packages/content/src/comedy/airportRadio.ts` (`AIRPORT_RADIO`), and the game and the film read them from there.

All names are the game's own invented ones (`packages/content/src/flight/routes.ts`): the carriers Bandit Air, Hopscotch and Lumen, and the airports Riverside International, Saltmere Coast and Whitepine. No real airline, callsign, airport or frequency is used. Numbers are spoken the way a radio says them: "two-one-four", "runway two-seven".

## The voices

Three voices were designed with ElevenLabs Voice Design and saved in the account. Each one's ID, design prompt, seed and settings are in `VOICEOVER_VOICES`; `docs/pitch/VOICES.md` explains how to use them.

| Voice     | In the account         | Sound                                                                                                  |
| --------- | ---------------------- | ------------------------------------------------------------------------------------------------------ |
| Tower     | ROOMATE Tower          | A calm, clipped, level controller. Mixed through a radio band (320 to 3,200 Hz) with a little squelch. |
| Pilot     | ROOMATE Pilot          | A cool, brief, low captain. Mixed through the same radio band.                                         |
| Announcer | ROOMATE Gate Announcer | Warm and polished. Mixed with the hall's speakers and room.                                            |

## The lines

In the game (`apps/client/src/audio/airportRadio.ts`), the radio exchanges play when an aircraft outside starts the matching phase: pushback, line-up, take-off, climb, approach or taxi-in (`AIRPORT_RADIO_EXCHANGES`). They are heard at the gate windows. Between them, the announcer and the routine calls fill the quiet in a fixed order (`AIRPORT_RADIO_FILL`), with a joke about every fourth call. Each announcement has a chime before it. The baked files are in `apps/client/public/assets/audio/radio/`; `pnpm voiceover:radio` makes them from the chosen takes.

| #      | Voice           | Line                                                                                     | Joke |
| ------ | --------------- | ---------------------------------------------------------------------------------------- | ---- |
| ATC-01 | Pilot           | Riverside Ground, Bandit two-one-four, stand twelve, ready to taxi.                      |      |
| ATC-02 | Tower or ground | Bandit two-one-four, Riverside Ground, taxi to holding point runway two-seven via Alpha. |      |
| ATC-03 | Pilot           | Holding point two-seven via Alpha, Bandit two-one-four.                                  |      |
| ATC-04 | Tower or ground | Hopscotch five-zero-two, line up and wait, runway two-seven.                             |      |
| ATC-05 | Pilot           | Line up and wait, two-seven, Hopscotch five-zero-two.                                    |      |
| ATC-06 | Tower or ground | Lumen eight-one-six, wind two-six-zero at eight, runway two-seven, cleared for take-off. |      |
| ATC-07 | Pilot           | Cleared for take-off, two-seven, Lumen eight-one-six.                                    |      |
| ATC-08 | Tower or ground | Bandit two-one-four, contact Departure, one-two-four decimal seven.                      |      |
| ATC-09 | Pilot           | One-two-four decimal seven. Good day, Bandit two-one-four.                               |      |
| ATC-10 | Tower or ground | Lumen eight-two-two, runway two-seven, cleared to land. Wind calm.                       |      |
| ATC-11 | Pilot           | Clear of the runway, Lumen eight-two-two, taxiing to gate two.                           |      |
| ATC-12 | Tower or ground | All stations, Riverside Ground. Snow clearing on taxiway Bravo. Expect delays.           |      |
| ATC-13 | Tower or ground | Hopscotch five-zero-two, hold short. One baggage tug crossing.                           |      |
| ATC-14 | Pilot           | Ground, Bandit two-one-four. We have a raccoon on the baggage belt.                      | yes  |
| ATC-15 | Tower or ground | Say again, Bandit two-one-four?                                                          | yes  |
| ATC-16 | Pilot           | A raccoon. On the belt. He is waving.                                                    | yes  |
| ATC-17 | Tower or ground | Hopscotch five-zero-two, there is a sandwich on your left wing.                          | yes  |
| ATC-18 | Pilot           | Copy. It is not ours. We are hungry, though.                                             | yes  |
| ATC-19 | Tower or ground | Lumen eight-one-six, your tug driver is wearing sunglasses at night.                     | yes  |
| ANN-01 | Announcer       | ROOMATE flight two-one-four to Saltmere Coast is now boarding at gate one.               |      |
| ANN-02 | Announcer       | Now boarding rows twenty to thirty. Please have your boarding pass ready.                |      |
| ANN-03 | Announcer       | This is the final call for ROOMATE flight five-zero-two to Whitepine.                    |      |
| ANN-04 | Announcer       | ROOMATE flight eight-one-six is delayed by fifteen minutes. Thank you for your patience. |      |
| ANN-05 | Announcer       | Welcome to Riverside International. Please mind the moving walkway.                      |      |
| ANN-06 | Announcer       | Please keep your bags with you. Unattended snacks will be eaten.                         | yes  |
| ANN-07 | Announcer       | Would the passenger with a very large sandwich please return to security.                | yes  |
| ANN-08 | Announcer       | A reminder: the baggage belt is not a ride. Thank you.                                   | yes  |
| ANN-09 | Announcer       | Would the owner of a suitcase that is humming please come to gate two.                   | yes  |

## Film 3

Film 3 can use any of these lines. The terminal scenes suit the ANN lines; the airfield aerial and the take-off suit the ATC exchanges, especially ATC-06 and ATC-07 ("cleared for take-off") and the baggage-belt joke, ATC-14 to ATC-16.

## The station (film 2)

Riverside Central's platform announcements use the same announcer. They are timed to Lane D's `RAIL_FILM_BEATS` and kept in `STATION_PA`.

| #      | Beat         | Line                                                                  |
| ------ | ------------ | --------------------------------------------------------------------- |
| STN-01 | announce     | The train now approaching platform three is the Moss Line to Harbour. |
| STN-02 | announce     | Please stand back from the platform edge.                             |
| STN-03 | doorsOpen    | This is Riverside Central. Change here for all lines.                 |
| STN-04 | doorsClosing | Doors closing. Stand clear, please.                                   |
| STN-05 | doorsClosing | Please do not hold the doors. Or the tail. Thank you. (joke)          |
| STN-06 | shut         | A reminder: seats are for sitting, not for lying across. (joke)       |
