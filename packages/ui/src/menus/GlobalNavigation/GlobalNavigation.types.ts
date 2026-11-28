import React from 'react';

export interface GlobalNavigationProps {    
    items: GlobalNavigationItem[];

}

export interface GlobalNavigationItem {
    id: string;
    label: string;
    href?: string;
    children?: GlobalNavigationItem[];
    isLabel?: boolean;
    icon?: React.ReactNode;
}

