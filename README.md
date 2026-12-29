# Red Tetris

Networked multiplayer Tetris in Full Stack JavaScript (Node.js, socket.io, React, Redux).  

## Run

    npm install
    npm run build        # bundles the client to dist/bundle.js
    npm start            # http://localhost:3000/<room>/<player_name>
    npm test             # unit tests + coverage (thresholds: 70/70/70 and 50 branches)

Configuration goes in a local `.env` (git-ignored, see `.env.example`): `PORT`, `HOST`.

Open `http://localhost:3000/<room>/<player_name>` in several tabs to play together.
The first player in a room is the leader and starts (and restarts) the game,
and can end a running game early with "End game" (no winner).

## Controls

Left / Right: move. Up: rotate. Down: soft drop. Space: drop to the pile.

## Score

Points for lines cleared at once: 1 = 100, 2 = 300, 3 = 500, 4 = 800 (`LINE_POINTS`). Scores are
kept by the server, shown live to the whole room and reset at each new game. The winner is still
the last player standing.

## Game modes

The leader picks the mode before starting; it applies to the whole room.

- Classic: the regular rules.
- Invisible: landed pieces disappear (penalty lines stay visible); the pile is revealed at the end.
- Heavy gravity: one step every 200 ms instead of 700 ms.
- Rush: 60 ms faster every 5 pieces, down to 120 ms.
- Mirror: left and right keys are swapped.

To add one: its name in `src/server/constants.js`, its effects in `src/client/game/modes.js`.

## Architecture

- `src/server`: object-oriented (`Game`, `Player`, `Piece`, `GameManager` classes). The server
  owns rooms, the shared piece sequence (identical for every player of a room), penalty
  distribution and spectrum broadcasting. It serves `index.html` and `bundle.js` over HTTP.
- `src/client`: no `this`, pure functions for the pile and pieces (`game/`), Redux store with
  thunks, functional React components with hooks, CSS grid layout (no table, canvas, SVG or jQuery).

## Network protocol (socket.io)

Client to server: `join {room, player}` (ack), `start` (ack), `stop` (ack, leader only), `mode name` (ack, leader only, between games), `pieces:more` (ack, returns the next
batch), `spectrum [10 heights]`, `lines n`, `lost`.

Server to client: `room:state {status, winner, mode, maxPlayers, players[{name, leader, alive, spectrum, score, lines}]}`,
`game:start {gameId, pieces, mode, countdown}`, `penalty n`, `game:over {winner}`.

The game starts after a 3 second countdown (`COUNTDOWN_SECONDS` in `src/server/constants.js`).

Pieces are drawn from shuffled bags of the seven types: never more than two identical in a row.

Rules enforced: 1 to 4 players per room (`MAX_PLAYERS`), no joining during a game, unique names per room, leader hand-over when the leader
leaves, n-1 indestructible lines for opponents when n lines are cleared, solo play supported.
