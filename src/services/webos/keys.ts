export type RemoteKey =
  | 'left' | 'right' | 'up' | 'down' | 'ok' | 'back'
  | 'play' | 'pause' | 'stop' | 'rewind' | 'forward';

const KEY_CODES: Record<number, RemoteKey> = {
  37: 'left',
  38: 'up',
  39: 'right',
  40: 'down',
  13: 'ok',
  461: 'back', // BACK del mando LG
  415: 'play',
  19: 'pause',
  413: 'stop',
  412: 'rewind',
  417: 'forward',
  // Solo para desarrollar en PC
  27: 'back',
};

export function toRemoteKey(keyCode: number): RemoteKey | null {
  return KEY_CODES[keyCode] ?? null;
}
