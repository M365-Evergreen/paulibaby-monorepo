import React from 'react'
import type { CardProps } from './Card.types'
import styles from './Card.module.css'

const Card: React.FC<CardProps> = ({ children,  ...props }) => {
  return (
    <div className={(styles as unknown as { card: string }).card} {...props}>
      {children}
    </div>
  )
}

export default Card