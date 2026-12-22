import { ROUTES, type Route, type RouteId } from '../../app/routes';
import { useFocusRow, useFocusSelector } from '../../hooks/useFocus';
import { focusEngine, SIDEBAR_SCOPE } from '../../store/focusEngine';
import { cx } from '../../utils/classNames';
import { Focusable } from '../Focusable/Focusable';
import { Icon } from './icons';
import styles from './Sidebar.module.css';

interface ItemProps {
  route: Route;
  order: number;
  current: boolean;
  onNavigate: (id: RouteId) => void;
}

function SidebarItem({ route, order, current, onNavigate }: ItemProps) {
  useFocusRow(SIDEBAR_SCOPE, route.id, order, 1, () => onNavigate(route.id));
  return (
    <li>
      <Focusable
        scope={SIDEBAR_SCOPE}
        rowId={route.id}
        col={0}
        className={cx(styles.item, current && styles.current)}
        focusedClassName={styles.focused}
      >
        <span className={styles.icon}>
          <Icon name={route.id} />
        </span>
        <span className={styles.label}>{route.label}</span>
      </Focusable>
    </li>
  );
}

interface Props {
  currentRoute: RouteId;
  onNavigate: (id: RouteId) => void;
}

export function Sidebar({ currentRoute, onNavigate }: Props) {
  const open = useFocusSelector(focusEngine.isSidebarOpen);
  return (
    <nav
      className={cx(styles.sidebar, open && styles.open)}
      // Puntero del Magic Remote: abrir al entrar y cerrar al salir.
      onMouseMove={() => {
        // Solo con movimiento real: un puntero quieto no debe abrir el menú.
        if (!focusEngine.hasDialog() && !focusEngine.isSidebarOpen()) focusEngine.openSidebar(currentRoute);
      }}
      onMouseLeave={() => focusEngine.closeSidebar()}
    >
      <div className={styles.logo}>
        S<span className={styles.logoRest}>PAY <em>TV</em></span>
      </div>
      <ul className={styles.list}>
        {ROUTES.map((route, order) => (
          <SidebarItem
            key={route.id}
            route={route}
            order={order}
            current={route.id === currentRoute}
            onNavigate={onNavigate}
          />
        ))}
      </ul>
    </nav>
  );
}
