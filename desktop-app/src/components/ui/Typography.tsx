import React from 'react';
import { serif, sans } from '../../lib/tokens';

interface HeadingProps {
  level?: 1 | 2 | 3 | 4;
  children: React.ReactNode;
  className?: string;
  italic?: boolean;
}

export const Heading: React.FC<HeadingProps> = ({ 
  level = 1, 
  children, 
  className = '',
  italic = false
}) => {
  const styles: Record<number, React.CSSProperties> = {
    1: { fontFamily: serif, fontSize: 84, lineHeight: 0.9, letterSpacing: '-0.03em', fontWeight: 400 },
    2: { fontFamily: serif, fontSize: 48, lineHeight: 1.1, letterSpacing: '-0.02em', fontWeight: 400 },
    3: { fontFamily: sans, fontSize: 20, lineHeight: 1.2, fontWeight: 600, letterSpacing: '-0.01em' },
    4: { fontFamily: sans, fontSize: 16, lineHeight: 1.2, fontWeight: 600 },
  };

  const Tag = `h${level}` as keyof React.JSX.IntrinsicElements;

  return (
    <Tag 
      className={className}
      style={{ 
        ...styles[level], 
        fontStyle: italic ? 'italic' : 'normal',
        color: 'var(--text-h)',
        margin: 0
      }}
    >
      {children}
    </Tag>
  );
};

interface TextProps {
  variant?: 'base' | 'muted' | 'small';
  children: React.ReactNode;
  className?: string;
  weight?: 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
  size?: string;
  style?: React.CSSProperties;
}

export const Text: React.FC<TextProps> = ({ 
  variant = 'base', 
  children, 
  className = '',
  weight,
  size,
  style
}) => {
  const variants = {
    base: 'text-[14px] text-[var(--text-main)]',
    muted: 'text-[13px] text-[var(--text-muted)]',
    small: 'text-[11px] text-[var(--text-muted2)] uppercase tracking-widest font-bold',
  };

  const fontSize = size ? (size === 'xs' ? '11px' : size === 'sm' ? '12px' : size) : undefined;

  return (
    <p 
      className={`${variants[variant]} ${className}`}
      style={{ 
        fontFamily: sans,
        fontWeight: weight,
        fontSize,
        margin: 0,
        ...style
      }}
    >
      {children}
    </p>
  );
};
