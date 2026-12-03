// Public video handoff only. HARU/Firebase/standalone session tokens never cross into the app.
export function moaviewPlaybackUrl(videoId: string, title: string): string | null {
  if (videoId.length !== 11 || !/^[A-Za-z0-9_-]{11}$/.test(videoId)) return null;
  const clean = Array.from(title.replace(/[\u0000-\u001f\u007f]/g, ' ').trim()).slice(0, 200).join('') || '찾은 영상';
  const params = new URLSearchParams({ v: videoId, title: clean });
  return `harumoaview://play?${params.toString()}`;
}
export function moaviewDraft(search: string): string {
  const params = new URLSearchParams(search);
  return params.get('player') === 'harumoaview'
    ? Array.from((params.get('draft') || '').trim()).slice(0, 500).join('') : '';
}
export function withMoaviewPlayer(path: string, enabled: boolean): string {
  if (!enabled) return path;
  const url = new URL(path, 'https://videos.haru2026.com');
  if (url.origin !== 'https://videos.haru2026.com') return path;
  url.searchParams.set('player', 'harumoaview');
  return `${url.pathname}${url.search}${url.hash}`;
}
