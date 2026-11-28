import React from 'react';
import type { GridProps } from './Grid.types';

const Grid: React.FC<GridProps> = ({ children, columns, gap, rowGap, columnGap, templateColumns, templateRows, autoFlow }) => {
  const style: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: templateColumns || (columns ? `repeat(${columns}, 1fr)` : undefined),
    gridTemplateRows: templateRows,
    gridAutoFlow: autoFlow,
    gap,
    rowGap,
    columnGap,
  };

  return <div style={style}>{children}</div>;
};

export default Grid;