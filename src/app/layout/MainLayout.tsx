import type { ReactNode } from 'react';
import { Sidebar } from '../../components/Sidebar/Sidebar';
import type { RouteId } from '../routes';
import styles from './MainLayout.module.css';

interface Props {
  currentRoute: RouteId;
  onNavigate: (id: RouteId) => void;
  children: ReactNode;
}

export function MainLayout({ currentRoute, onNavigate, children }: Props) {
  return (
    <div className={styles.layout}>
      <Sidebar currentRoute={currentRoute} onNavigate={onNavigate} />
      <main className={styles.content}>{children}</main>
    </div>
  );
}
