const NAME_PATTERN = /^[\w-]{1,20}$/;

// /<room>/<player_name> -> { room, player }, or null when the URL is not valid.
export const parseLocation = (pathname) => {
  const parts = pathname.split('/').filter(Boolean);
  if (parts.length !== 2) return null;
  try {
    const [room, player] = parts.map(decodeURIComponent);
    return NAME_PATTERN.test(room) && NAME_PATTERN.test(player) ? { room, player } : null;
  } catch {
    return null;
  }
};

export const ERROR_MESSAGES = {
  GAME_IN_PROGRESS: 'A game is already in progress in this room. Wait for it to finish, then retry.',
  ROOM_FULL: 'This room is full. Wait for a player to leave, or pick another room in the URL.',
  NAME_TAKEN: 'This player name is already used in the room. Pick another one in the URL.',
  INVALID_NAME: 'Room and player names must be 1-20 letters, digits, "_" or "-".',
  ALREADY_JOINED: 'This connection already joined a room.',
};
