import type { ReactNode } from 'react';

export type TableAlign = 'left' | 'centre' | 'right';

export type TableSortDirection = 'asc' | 'desc';

export interface TableSort {
  columnId: string;
  direction: TableSortDirection;
}

export interface TableColumn<T> {
  /**
   * Unique identifier for the column.
   */
  id: string;

  /**
   * Column heading.
   */
  header: ReactNode;

  /**
   * Property to display when a custom render function is not supplied.
   */
  accessor?: keyof T;

  /**
   * Custom cell renderer.
   */
  render?: (item: T, index: number) => ReactNode;

  /**
   * Optional alignment.
   */
  align?: TableAlign;

  /**
   * Optional width.
   */
  width?: string | number;

  /**
   * Prevent the cell wrapping.
   */
  noWrap?: boolean;

  /**
   * Whether the column can be sorted when onSortChange is provided.
   */
  sortable?: boolean;

  /**
   * Optional sort key extractor for client-side sorting.
   */
  sortValue?: (item: T) => string | number | null | undefined;
}

export interface TableProps<T> {
  columns: TableColumn<T>[];
  items: T[];

  /**
   * Returns a stable key for a row.
   */
  getRowKey: (item: T, index: number) => string | number;

  /**
   * Accessible description of the table.
   */
  ariaLabel?: string;

  /**
   * Content displayed when items is empty.
   */
  emptyState?: ReactNode;

  /**
   * Called when a row is selected.
   */
  onRowClick?: (item: T, index: number) => void;

  /**
   * Optional row class resolver.
   */
  getRowClassName?: (item: T, index: number) => string | undefined;

  /**
   * Current sort state.
   */
  sort?: TableSort | null;

  /**
   * Called when a sortable column header is activated.
   */
  onSortChange?: (sort: TableSort | null) => void;

  /**
   * Whether the table is currently loading data.
   */
  loading?: boolean;

  /**
   * Number of skeleton rows to render while loading.
   * @default 5
   */
  loadingRows?: number;

  className?: string;
}