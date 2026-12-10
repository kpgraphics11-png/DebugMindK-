export const PROGRESS_UPDATED_EVENT = 'debugmind:progress-updated';

export function emitProgressUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PROGRESS_UPDATED_EVENT));
  }
}
