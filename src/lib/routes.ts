export function routeFor(id: string): string {
  return id === 'home' ? '/' : `/${id}`;
}
