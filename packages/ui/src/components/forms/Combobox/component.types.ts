import React from 'react';

export interface ComboboxProps extends React.HTMLAttributes<HTMLDivElement> {
  isRequired?: boolean;
  placeholder?: string;
  isValid?: boolean;
  allowMultiple?: boolean;
  isMultiple?: boolean;
}

export interface ComboboxOptions {
  value: string;
  label: string;
}

