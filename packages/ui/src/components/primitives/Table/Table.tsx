import type { KeyboardEvent, ReactNode } from 'react';
import type {
  TableColumn,
  TableProps,
  TableSort,
  TableSortDirection,
} from './Table.types';
import styles from './Table.module.css';

function getCellValue<T>(
  item: T,
  column: TableColumn<T>,
  index: number
): ReactNode {
  if (column.render) {
    return column.render(item, index);
  }

  if (column.accessor) {
    const value = item[column.accessor];

    if (
      typeof value === 'string' ||
      typeof value === 'number'
    ) {
      return value;
    }

    if (value === null || value === undefined) {
      return null;
    }

    return String(value);
  }

  return null;
}

function getNextSort(
  current: TableSort | null | undefined,
  columnId: string
): TableSort | null {
  if (!current || current.columnId !== columnId) {
    return { columnId, direction: 'asc' };
  }

  if (current.direction === 'asc') {
    return { columnId, direction: 'desc' };
  }

  return null;
}

function SortIndicator({
  direction,
}: {
  direction?: TableSortDirection;
}) {
  return (
    <svg
      className={styles.sortIcon}
      width="12"
      height="12"
      viewBox="0 0 12 12"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M3.5 4.75L6 2.25L8.5 4.75"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={
          direction === 'asc'
            ? styles.sortIconActive
            : styles.sortIconMuted
        }
      />
      <path
        d="M3.5 7.25L6 9.75L8.5 7.25"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={
          direction === 'desc'
            ? styles.sortIconActive
            : styles.sortIconMuted
        }
      />
    </svg>
  );
}

export function Table<T>({
  columns,
  items,
  getRowKey,
  ariaLabel,
  emptyState = 'No items to display.',
  onRowClick,
  getRowClassName,
  sort,
  onSortChange,
  loading = false,
  loadingRows = 5,
  className,
}: TableProps<T>) {
  const tableClassName = [
    styles.table,
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const skeletonRowCount = Math.max(0, loadingRows);

  const handleRowKeyDown = (
    event: KeyboardEvent<HTMLTableRowElement>,
    item: T,
    index: number
  ) => {
    if (!onRowClick || event.target !== event.currentTarget) {
      return;
    }

    if (event.key === 'Enter') {
      onRowClick(item, index);
    } else if (event.key === ' ') {
      event.preventDefault();
      onRowClick(item, index);
    }
  };

  return (
    <div className={styles.container}>
      <table
        className={tableClassName}
        aria-label={ariaLabel}
        aria-busy={loading ? true : undefined}
      >
        <thead>
          <tr>
            {columns.map(column => {
              const isSortable = Boolean(column.sortable && onSortChange);
              const activeDirection =
                isSortable && sort?.columnId === column.id
                  ? sort.direction
                  : undefined;
              const ariaSort = isSortable
                ? activeDirection === 'asc'
                  ? 'ascending'
                  : activeDirection === 'desc'
                    ? 'descending'
                    : 'none'
                : undefined;

              return (
                <th
                  key={column.id}
                  scope="col"
                  aria-sort={ariaSort}
                  className={[
                    styles.header,
                    styles[column.align ?? 'left'],
                    column.noWrap ? styles.noWrap : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={{
                    width: column.width,
                  }}
                >
                  {isSortable ? (
                    <button
                      type="button"
                      className={[
                        styles.sortButton,
                        styles[`sortButton_${column.align ?? 'left'}`],
                      ].join(' ')}
                      onClick={() =>
                        onSortChange?.(getNextSort(sort, column.id))
                      }
                    >
                      <span>{column.header}</span>
                      <SortIndicator direction={activeDirection} />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            Array.from({ length: skeletonRowCount }, (_, rowIndex) => (
              <tr
                key={`loading-row-${rowIndex}`}
                className={styles.row}
              >
                {columns.map(column => (
                  <td
                    key={column.id}
                    className={[
                      styles.cell,
                      styles[column.align ?? 'left'],
                    ].join(' ')}
                  >
                    <span
                      className={styles.skeleton}
                      aria-hidden="true"
                    />
                  </td>
                ))}
              </tr>
            ))
          ) : items.length === 0 ? (
            <tr>
              <td
                className={styles.empty}
                colSpan={columns.length}
              >
                {emptyState}
              </td>
            </tr>
          ) : (
            items.map((item, index) => {
              const clickable = Boolean(onRowClick);

              return (
                <tr
                  key={getRowKey(item, index)}
                  tabIndex={clickable ? 0 : undefined}
                  className={[
                    styles.row,
                    clickable ? styles.clickable : '',
                    getRowClassName?.(item, index),
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={
                    onRowClick
                      ? () => onRowClick(item, index)
                      : undefined
                  }
                  onKeyDown={
                    clickable
                      ? event => handleRowKeyDown(event, item, index)
                      : undefined
                  }
                >
                  {columns.map(column => (
                    <td
                      key={column.id}
                      className={[
                        styles.cell,
                        styles[column.align ?? 'left'],
                        column.noWrap ? styles.noWrap : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {getCellValue(item, column, index)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}

export default Table;
