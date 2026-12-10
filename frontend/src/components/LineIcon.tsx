import type { ReactNode } from 'react';

/**
 * 단색 선 아이콘 (2026-12-10 민서 "AI 티 나는 UI 바꿔줘" → "가볍게 손보기": 이모지 대신 단색 선 아이콘).
 * 색은 글자색(currentColor)을 따라서 라이트·다크 모두 맞고, 크기는 글자 크기(1em)를 따른다.
 * 그림이라 화면 읽기 프로그램은 읽지 않는다(aria-hidden). 좋아요를 누른 하트만 속을 채운다.
 */
const ICONS = {
  heart: (
    <path
      d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"
      fill="currentColor"
    />
  ),
  heartOutline: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
  pin: (
    <>
      <path d="M9 3h6l-1 6 3 3H7l3-3-1-6z" />
      <path d="M12 12v9" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="1" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c3.5 3.5 3.5 14.5 0 18M12 3c-3.5 3.5-3.5 14.5 0 18" />
    </>
  ),
  friends: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16.5 14c2.5 0 4.5 2.2 4.5 5" />
    </>
  ),
  collab: (
    <>
      <path d="M4 20l1-4L16 5l3 3L8 19z" />
      <path d="M14 7l3 3" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
  warning: (
    <>
      <path d="M12 4L2.5 20h19z" />
      <path d="M12 10v4.5" />
      <circle cx="12" cy="17.3" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  comment: <path d="M4 5h16v11H10l-6 4z" />,
  clip: (
    <path d="M16 7l-7.5 7.5a2 2 0 0 0 2.8 2.8L19 9.6a4 4 0 0 0-5.6-5.6L5.6 11.8a6 6 0 0 0 8.5 8.5L20 14.4" />
  ),
  bird: (
    <>
      <path d="M4 15c0-4.4 3.1-8 7-8 2 0 3.4.8 4.4 2L20 8l-2.3 3.2c.2 4.3-3.1 7.8-7.2 7.8H6z" />
      <circle cx="13" cy="10.5" r="0.9" fill="currentColor" stroke="none" />
    </>
  ),
  face: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="9" cy="10" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="15" cy="10" r="0.9" fill="currentColor" stroke="none" />
      <path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2" />
    </>
  ),
} satisfies Record<string, ReactNode>;

export type LineIconName = keyof typeof ICONS;

export interface LineIconProps {
  name: LineIconName;
  className?: string;
}

export default function LineIcon({ name, className }: LineIconProps) {
  return (
    <svg
      className={className ? `line-icon ${className}` : 'line-icon'}
      data-icon={name}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  );
}
