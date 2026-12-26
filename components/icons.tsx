import type { ReactNode } from "react";

function Icon({ children, className = "size-5" }: { children: ReactNode; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`relative -top-0.5 shrink-0 ${className}`}>
      {children}
    </svg>
  );
}

export const MicIcon = ({ className }: { className?: string }) => (
  <Icon className={className}><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></Icon>
);
export const PencilIcon = ({ className }: { className?: string }) => (
  <Icon className={className}><path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3" /></Icon>
);
export const TrashIcon = ({ className }: { className?: string }) => (
  <Icon className={className}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></Icon>
);
export const CheckIcon = ({ className }: { className?: string }) => (
  <Icon className={className}><path d="M5 12.5l4.5 4.5L19 7.5" /></Icon>
);
