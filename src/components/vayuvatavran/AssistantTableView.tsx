'use client';

import React from 'react';
import type { AssistantTableData } from '@/types/airQuality';

interface AssistantTableViewProps {
  readonly table: AssistantTableData;
}

/**
 * Accessible, mobile-scrollable structured data table for pollutant values, units, and sources.
 */
export function AssistantTableView({ table }: AssistantTableViewProps): React.ReactElement {
  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-[var(--md-sys-color-outline-variant)]/45 bg-[var(--md-sys-color-surface-container-low)]">
      <table className="w-full min-w-[420px] border-collapse text-left text-xs sm:text-sm">
        {table.caption ? (
          <caption className="px-3.5 py-2 text-left text-[11px] font-semibold text-[var(--md-sys-color-on-surface-variant)] border-b border-[var(--md-sys-color-outline-variant)]/30">
            {table.caption}
          </caption>
        ) : null}
        <thead>
          <tr className="bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]">
            {table.headers.map((header) => (
              <th
                key={header}
                scope="col"
                className="px-3 py-2.5 font-bold whitespace-nowrap border-b border-[var(--md-sys-color-outline-variant)]/35"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, rowIdx) => (
            <tr
              key={`${row[0] ?? 'row'}-${rowIdx}`}
              className="odd:bg-[var(--md-sys-color-surface-container-lowest)]/65 even:bg-transparent"
            >
              {row.map((cell, cellIdx) => (
                <td
                  key={`${cellIdx}-${cell}`}
                  className={`px-3 py-2 align-top border-b border-[var(--md-sys-color-outline-variant)]/20 ${
                    cellIdx <= 2 ? 'whitespace-nowrap font-medium tabular-nums' : 'min-w-[120px]'
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
