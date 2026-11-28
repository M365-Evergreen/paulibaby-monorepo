import React from 'react';

export interface PhoneProps extends React.HTMLAttributes<HTMLDivElement> {
 isRequired?: boolean;
 placeholder?: string;
 isValid?: boolean;
}
