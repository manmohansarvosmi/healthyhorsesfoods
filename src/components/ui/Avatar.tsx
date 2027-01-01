import React from 'react';
import { cn } from '../../utils/cn';
import { getInitials } from '../../utils/format';

const AVATAR_TONES = [
  'bg-teal-50 text-teal-700 ring-teal-200/80',
  'bg-purple-50 text-purple-700 ring-purple-200/80',
  'bg-sky-50 text-sky-700 ring-sky-200/80',
  'bg-amber-50 text-amber-800 ring-amber-200/80',
  'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
  'bg-rose-50 text-rose-700 ring-rose-200/80',
];

function toneForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

interface AvatarProps {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[0.625rem]',
  sm: 'h-8 w-8 text-[0.6875rem]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-base',
};

export const Avatar: React.FC<AvatarProps> = ({ name, size = 'sm', className }) => (
  <span
    aria-hidden="true"
    className={cn(
      'inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold tracking-tight ring-1 ring-inset select-none',
      SIZE_CLASSES[size],
      toneForName(name),
      className
    )}
  >
    {getInitials(name)}
  </span>
);
