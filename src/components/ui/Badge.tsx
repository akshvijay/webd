import type { ReactNode } from 'react';

export type BadgeTone =
  | 'forest'
  | 'sage'
  | 'amber'
  | 'rose'
  | 'sky'
  | 'stone'
  | 'teal';

const TONE_CLASSES: Record<BadgeTone, string> = {
  forest: 'bg-[#E7EFE4] text-[#1E462F] ring-[#CFE0C9]',
  sage: 'bg-[#EDF3E7] text-[#355A2B] ring-[#D6E4CA]',
  amber: 'bg-[#FDF1DE] text-[#8F5314] ring-[#F5DCB3]',
  rose: 'bg-[#FCEAEA] text-[#A2332F] ring-[#F4CDCB]',
  sky: 'bg-[#EBF2F7] text-[#28536B] ring-[#D0E0EB]',
  stone: 'bg-[#F3F1EA] text-[#555E55] ring-[#E3DFD3]',
  teal: 'bg-[#E6F1EE] text-[#1E564A] ring-[#CCE2DC]',
};

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'stone', children, className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
