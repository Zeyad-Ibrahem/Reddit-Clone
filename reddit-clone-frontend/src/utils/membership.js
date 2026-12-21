export function sameId(first, second) {
  return Boolean(first && second) && String(first._id ?? first) === String(second._id ?? second);
}

export function isMemberOf(members = [], user) {
  return members.some((member) => sameId(member, user));
}

export function memberLabel(members = []) {
  const count = members.length;
  return `${count.toLocaleString('en-US')} ${count === 1 ? 'member' : 'members'}`;
}
