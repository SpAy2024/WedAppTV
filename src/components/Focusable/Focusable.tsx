import type { CSSProperties, ReactNode } from 'react';
import { useFocusSelector } from '../../hooks/useFocus';
import { focusEngine } from '../../store/focusEngine';
import { cx } from '../../utils/classNames';

interface Props {
  scope: string;
  rowId: string;
  col: number;
  className?: string;
  focusedClassName: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Focusable({ scope, rowId, col, className, focusedClassName, style, children }: Props) {
  const focused = useFocusSelector(() => focusEngine.isFocused(scope, rowId, col));
  // El puntero del Magic Remote es opcional: todo funciona también con flechas.
  const point = () => focusEngine.focus(scope, rowId, col);

  return (
    <div
      className={cx(className, focused && focusedClassName)}
      style={style}
      data-focused={focused ? 'true' : undefined}
      onMouseMove={point}
      onClick={() => {
        if (scope !== focusEngine.activeScope) return;
        point();
        focusEngine.select();
      }}
    >
      {children}
    </div>
  );
}
