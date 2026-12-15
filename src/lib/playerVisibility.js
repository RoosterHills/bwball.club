/** Honor Player consent flags across archive, galleries, and trading cards. */

export const profileVisible = (player, { isStaff = false, isOwner = false } = {}) => {
  if (isStaff || isOwner) return true;
  return player?.allow_profile_visibility !== false;
};

export const photosAllowed = (player, { isStaff = false, isOwner = false } = {}) => {
  if (isStaff || isOwner) return true;
  return player?.allow_photos !== false;
};

export const tradingCardsAllowed = (player, { isStaff = false, isOwner = false } = {}) => {
  if (isStaff || isOwner) return true;
  return player?.allow_trading_cards !== false;
};

export const filterVisiblePlayers = (players = [], opts = {}) =>
  players.filter((player) => profileVisible(player, opts));
