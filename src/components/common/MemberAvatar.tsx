import React, { useState } from 'react';
import { User } from 'lucide-react';

interface MemberAvatarProps {
  src?: string | null;
  name?: string;
  className?: string;
  fallbackClassName?: string;
  iconClassName?: string;
}

function hasValidHttpImageUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getInitials(name?: string): string {
  const clean = (name || '').trim();
  if (!clean) return '';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

export const MemberAvatar: React.FC<MemberAvatarProps> = ({
  src,
  name,
  className = 'w-10 h-10 rounded-full object-cover',
  fallbackClassName = '',
  iconClassName = 'w-1/2 h-1/2',
}) => {
  const [failed, setFailed] = useState(false);
  const canRenderImage = hasValidHttpImageUrl(src) && !failed;
  const initials = getInitials(name);

  if (canRenderImage && src) {
    return (
      <img
        src={src.trim()}
        alt={name || 'Member avatar'}
        className={className}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <div
      className={`flex items-center justify-center bg-gradient-to-br from-blue-800 to-indigo-900 text-white font-bold select-none ${className} ${fallbackClassName}`}
      aria-label={name || 'Member'}
    >
      {initials ? (
        <span className="text-[0.8em] leading-none tracking-tight">{initials}</span>
      ) : (
        <User className={iconClassName} />
      )}
    </div>
  );
};
