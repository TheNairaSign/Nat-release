/**
 * One key per link into Where (`?type=`, `?locationId=`…), so the screen starts afresh
 * when a new one arrives. Only the link's own values count, in a fixed order.
 */
export function linkKey(params: Record<string, string | string[] | undefined>): string {
  return Object.keys(params)
    .sort()
    .map((name) => {
      const value = params[name];
      return `${name}=${Array.isArray(value) ? value.join(',') : (value ?? '')}`;
    })
    .join('&');
}
