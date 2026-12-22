import { createRoot } from 'react-dom/client';
import { Root } from './app/Root';
import { ErrorBoundary } from './components/ErrorBoundary/ErrorBoundary';
import { session } from './store/session';
import './styles/global.css';

session.start();

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(
    <ErrorBoundary>
      <Root />
    </ErrorBoundary>,
  );
}
