import styles from './D1Tables.module.css';
import { Table } from '@paulibaby/ui';
import type { D1TablesProps } from './D1Tables.types';

export function D1Tables<T>({ className, ...props }: D1TablesProps<T>) {
  return (
    <div className={styles.container}>
      <Table<T>
        {...props}
        className={[styles.table, className].filter(Boolean).join(' ')}
      />
    </div>
  );
}

export default D1Tables;
