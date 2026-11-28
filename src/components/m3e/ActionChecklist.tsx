'use client';

import React from 'react';
import { M3Icon } from '@/components/m3e/M3Icon';

interface ActionChecklistProps {
  readonly actions: readonly string[];
  readonly iconSize?: number;
  readonly className?: string;
}

/**
 * Shared checklist of concise actionable steps rendered across Gemini assistant turns
 * and spoken voice reply cards.
 */
export function ActionChecklist({
  actions,
  iconSize = 16,
  className = 'space-y-1.5',
}: ActionChecklistProps): React.ReactElement | null {
  if (actions.length === 0) return null;

  return (
    <ul className={className}>
      {actions.map((action) => (
        <li key={action} className="flex items-start gap-2 text-xs sm:text-sm">
          <M3Icon
            name="check_circle"
            filled
            size={iconSize}
            className="mt-0.5 text-[var(--md-sys-color-success)] shrink-0"
          />
          <span>{action}</span>
        </li>
      ))}
    </ul>
  );
}
