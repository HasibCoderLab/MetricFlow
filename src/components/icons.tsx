import type { ReactNode, SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="32" height="32" rx="9" fill="#2563EB" />
      <path
        d="M7.5 21.5 12.75 14.8l4.45 3.25L24.5 9.5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="24.5" cy="9.5" r="2.2" fill="#ffffff" />
    </svg>
  );
}

export function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.08-1.92 3.27-4.74 3.27-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.77.42 3.45 1.18 4.95l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.36c1.61 0 3.06.55 4.2 1.64l3.17-3.17C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36Z"
      />
    </svg>
  );
}

function StrokeIcon({
  className,
  children,
  ...props
}: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function ArrowRightIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </StrokeIcon>
  );
}

export function ArrowUpRightIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <path d="M7 17 17 7M8 7h9v9" />
    </StrokeIcon>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className} strokeWidth="2.2">
      <path d="m5 12.5 4.2 4.2L19 7" />
    </StrokeIcon>
  );
}

export function MinusIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className} strokeWidth="2.2">
      <path d="M6 12h12" />
    </StrokeIcon>
  );
}

export function ShieldCheckIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <path d="M12 3 5 6v5.5c0 4.2 2.8 7.7 7 9.5 4.2-1.8 7-5.3 7-9.5V6l-7-3Z" />
      <path d="m9 12 2.1 2.1L15.2 10" />
    </StrokeIcon>
  );
}

export function LockIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2" />
    </StrokeIcon>
  );
}

export function ChartIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <path d="M4 19V5M4 19h16" />
      <path d="m7.5 15 3.3-3.8 3.1 2.4 4.6-5.6" />
    </StrokeIcon>
  );
}

export function YouTubeIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="m10 9.4 4.6 2.6-4.6 2.6V9.4Z" fill="currentColor" stroke="none" />
    </StrokeIcon>
  );
}

export function LogOutIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <path d="M10 4H6.5A1.5 1.5 0 0 0 5 5.5v13A1.5 1.5 0 0 0 6.5 20H10" />
      <path d="M14.5 8 18.5 12l-4 4M18.5 12H9" />
    </StrokeIcon>
  );
}

export function AlertCircleIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5M12 16.2v.3" />
    </StrokeIcon>
  );
}

export function MailIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="m4 7.5 8 5.5 8-5.5" />
    </StrokeIcon>
  );
}

export function UserIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </StrokeIcon>
  );
}

export function RefreshIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4" />
    </StrokeIcon>
  );
}

export function DownloadIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <path d="M12 4v11M7.5 11.5 12 16l4.5-4.5" />
      <path d="M5 19.5h14" />
    </StrokeIcon>
  );
}

export function UsersIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 19a6 6 0 0 1 12 0" />
      <path d="M16 5.4a3.2 3.2 0 0 1 0 5.2M17.5 14.2A6 6 0 0 1 21 19" />
    </StrokeIcon>
  );
}

export function ClockIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </StrokeIcon>
  );
}

export function VideoIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <rect x="3" y="6" width="13" height="12" rx="3" />
      <path d="m16 10.5 4.5-2.5v8L16 13.5" />
    </StrokeIcon>
  );
}

export function CalendarIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <rect x="4" y="5.5" width="16" height="14" rx="3" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </StrokeIcon>
  );
}

export function EyeIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
      <circle cx="12" cy="12" r="2.7" />
    </StrokeIcon>
  );
}

export function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="m6 6 12 12M18 6 6 18"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function InfoIcon({ className }: { className?: string }) {
  return (
    <StrokeIcon className={className}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 7.8v.3" />
    </StrokeIcon>
  );
}
