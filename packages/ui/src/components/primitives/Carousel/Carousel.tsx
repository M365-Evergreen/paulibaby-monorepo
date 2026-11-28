import React, { useState } from 'react';
import styles from './Carousel.module.css';
import type { CarouselProps } from './Carousel.props';

export const Carousel: React.FC<CarouselProps> = ({ children, items, className, ...props }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const slideList = items ?? React.Children.toArray(children);

  const prev = () => setCurrentIndex((i) => (i > 0 ? i - 1 : slideList.length - 1));
  const next = () => setCurrentIndex((i) => (i < slideList.length - 1 ? i + 1 : 0));

  return (
    <div className={[styles.carousel, className].filter(Boolean).join(' ')} {...props}>
      <div className={styles.viewport}>
        {slideList[currentIndex]}
      </div>
      {slideList.length > 1 && (
        <div className={styles.controls}>
          <button type="button" onClick={prev} aria-label="Previous slide" className={styles.controlButton}>‹</button>
          <span className={styles.indicator}>{currentIndex + 1} / {slideList.length}</span>
          <button type="button" onClick={next} aria-label="Next slide" className={styles.controlButton}>›</button>
        </div>
      )}
    </div>
  );
};

export default Carousel;
