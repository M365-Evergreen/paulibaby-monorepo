import React from 'react';

export interface NumberProps extends React.HTMLAttributes<HTMLDivElement> {
  isRequired?: boolean;
  placeholder?: string;
  isValid?: boolean;
  maxValue?: number;
  minValue?: number;
}
