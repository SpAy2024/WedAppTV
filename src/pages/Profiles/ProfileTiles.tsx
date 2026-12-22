import { useFocusRow } from '../../hooks/useFocus';
import { Focusable } from '../../components/Focusable/Focusable';
import styles from './ProfilesPage.module.css';

export interface Tile {
  id: string;
  name: string;
  initial: string;
  hue: number;
  caption: string;
}

export function ProfileTiles({ scope, tiles, onSelect }: { scope: string; tiles: Tile[]; onSelect: (i: number) => void }) {
  useFocusRow(scope, 'tiles', 0, tiles.length, onSelect);
  return (
    <div className={styles.tiles}>
      {tiles.map((tile, col) => (
        <Focusable
          key={tile.id}
          scope={scope}
          rowId="tiles"
          col={col}
          className={styles.tile}
          focusedClassName={styles.focused}
        >
          <div className={styles.avatar} style={{ background: `hsl(${tile.hue}, 60%, 38%)` }}>
            {tile.initial}
          </div>
          <p>{tile.name}</p>
          <small>{tile.caption}</small>
        </Focusable>
      ))}
    </div>
  );
}
