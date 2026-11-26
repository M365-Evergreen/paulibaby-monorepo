import React from 'react'

export interface CardProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
  onclick?: () => void;
  imgAltText?: string;
  imgSrc?: string;
  borderRadius?: number; 

}