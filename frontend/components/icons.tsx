import type { ReactNode } from "react";

type IconProps = {
  className?: string;
};

function IconBase({ className, children }: IconProps & { children: ReactNode }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function LayoutDashboard({ className }: IconProps) {
  return <IconBase className={className}><rect width="7" height="9" x="3" y="3" rx="1" /><rect width="7" height="5" x="14" y="3" rx="1" /><rect width="7" height="9" x="14" y="12" rx="1" /><rect width="7" height="5" x="3" y="16" rx="1" /></IconBase>;
}

export function Users({ className }: IconProps) {
  return <IconBase className={className}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></IconBase>;
}

export function Package({ className }: IconProps) {
  return <IconBase className={className}><path d="m7.5 4.27 9 5.15" /><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" /><path d="m3.3 7 8.7 5 8.7-5" /><path d="M12 22V12" /></IconBase>;
}

export function ShoppingCart({ className }: IconProps) {
  return <IconBase className={className}><circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" /><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h8.68a2 2 0 0 0 2-1.58l1.6-8.42H5.12" /></IconBase>;
}

export function Tag({ className }: IconProps) {
  return <IconBase className={className}><path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z" /><circle cx="7.5" cy="7.5" r=".5" fill="currentColor" /></IconBase>;
}

export function Bell({ className }: IconProps) {
  return <IconBase className={className}><path d="M10.27 21a2 2 0 0 0 3.46 0" /><path d="M3.26 15.33A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.67C19.41 13.87 18 12.12 18 8a6 6 0 0 0-12 0c0 4.12-1.41 5.87-2.74 7.33" /></IconBase>;
}

export function Search({ className }: IconProps) {
  return <IconBase className={className}><circle cx="11" cy="11" r="8" /><path d="m21 21-4.3-4.3" /></IconBase>;
}

export function Moon({ className }: IconProps) {
  return <IconBase className={className}><path d="M12 3a6 6 0 0 0 9 7.5A9 9 0 1 1 12 3" /></IconBase>;
}

export function Sun({ className }: IconProps) {
  return <IconBase className={className}><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="m4.93 4.93 1.41 1.41" /><path d="m17.66 17.66 1.41 1.41" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="m6.34 17.66-1.41 1.41" /><path d="m19.07 4.93-1.41 1.41" /></IconBase>;
}

export function Settings({ className }: IconProps) {
  return <IconBase className={className}><path d="M12.22 2h-.44a2 2 0 0 0-2 2l-.12.9a2 2 0 0 1-2.95 1.22l-.78-.45a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.78.45a2 2 0 0 1 0 3.46l-.78.45a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.78-.45a2 2 0 0 1 2.95 1.22l.12.9a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2l.12-.9a2 2 0 0 1 2.95-1.22l.78.45a2 2 0 0 0 2.73-.73l.22-.38a2 2 0 0 0-.73-2.73l-.78-.45a2 2 0 0 1 0-3.46l.78-.45a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.78.45a2 2 0 0 1-2.95-1.22l-.12-.9a2 2 0 0 0-2-2Z" /><circle cx="12" cy="12" r="3" /></IconBase>;
}

export function CreditCard({ className }: IconProps) {
  return <IconBase className={className}><rect width="20" height="14" x="2" y="5" rx="2" /><path d="M2 10h20" /></IconBase>;
}

export function Star({ className }: IconProps) {
  return <IconBase className={className}><path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" /></IconBase>;
}

export function Heart({ className }: IconProps) {
  return <IconBase className={className}><path d="M19.5 12.57 12 20l-7.5-7.43a5 5 0 1 1 7.5-6.6 5 5 0 1 1 7.5 6.6" /></IconBase>;
}

export function RefreshCw({ className }: IconProps) {
  return <IconBase className={className}><path d="M3 12a9 9 0 0 1 15.5-6.24" /><path d="M18 3v3h-3" /><path d="M21 12a9 9 0 0 1-15.5 6.24" /><path d="M6 21v-3h3" /></IconBase>;
}
