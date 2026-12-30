export function getDisplayName(name: string | null, email: string): string {
  const trimmedName = name?.trim();

  if (trimmedName) {
    return trimmedName;
  }

  return email.split("@")[0] || "Google account";
}

export function getInitials(name: string | null, email: string): string {
  const source = name?.trim() || email;
  const parts = source.split(/[\s.@_-]+/).filter(Boolean);

  if (parts.length === 0) {
    return "M";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  const firstPart = parts[0];
  const lastPart = parts[parts.length - 1];

  return `${firstPart.charAt(0)}${lastPart.charAt(0)}`.toUpperCase();
}

export function getFirstName(name: string | null): string | null {
  const trimmedName = name?.trim();

  if (!trimmedName) {
    return null;
  }

  return trimmedName.split(/\s+/)[0] || null;
}

export function formatDateUTC(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
