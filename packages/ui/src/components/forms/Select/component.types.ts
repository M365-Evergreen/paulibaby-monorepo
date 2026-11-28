import React from 'react';

export interface SelectProps extends React.HTMLAttributes<HTMLDivElement> {
  placeholder?: string;
  isRequired?: boolean;
  options?: Array<{ value: string; label: string }>;
  value?: string;
}
