export function toPublicUser(user) {
  if (!user) return null;
  const { passwordHash: _omit, ...rest } = user;
  return rest;
}

export function toPublicUsers(users) {
  return users.map(toPublicUser);
}
