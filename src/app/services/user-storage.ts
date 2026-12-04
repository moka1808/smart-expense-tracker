export function currentUserId(): string {
  if (typeof localStorage === 'undefined') {
    return 'guest';
  }

  try {
    const user = JSON.parse(localStorage.getItem('currentUser') || '{}');
    return user?._id || user?.id || 'guest';
  } catch {
    return 'guest';
  }
}

export function userStorageKey(name: string): string {
  return `${name}:${currentUserId()}`;
}
