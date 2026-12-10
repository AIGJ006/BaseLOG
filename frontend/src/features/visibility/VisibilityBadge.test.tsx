import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import VisibilityBadge from './VisibilityBadge';

/** 공개 범위 배지 (004 T037, FR-046): 픽셀 아이콘(지구·친구·자물쇠) + 전체 공개 / 친구 공개 / 나만 보기. */
describe('VisibilityBadge', () => {
  it.each([
    ['PUBLIC', 'globe', '전체 공개'],
    ['FRIENDS', 'friends', '친구 공개'],
    ['PRIVATE', 'lock', '나만 보기'],
  ] as const)('%s → %s %s', (value, icon, label) => {
    render(<VisibilityBadge visibility={value} />);

    const badge = screen.getByText(label).closest('[data-visibility]');
    expect(badge).toHaveAttribute('data-visibility', value);
    expect(badge).toHaveTextContent(label);
    // 그림은 화면 읽기 프로그램이 읽지 않는다
    expect(badge?.querySelector(`[data-icon='${icon}']`)).toHaveAttribute('aria-hidden', 'true');
  });

  it('작게 보이기(compact)는 그림 글자만 보이고 스크린 리더용 글자 "공개"·"비공개"를 둔다', () => {
    const { rerender, container } = render(<VisibilityBadge visibility="PRIVATE" compact />);
    expect(container.querySelector("[data-icon='lock']")).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText('비공개')).toHaveClass('sr-only');
    expect(screen.queryByText('나만 보기')).toBeNull();

    rerender(<VisibilityBadge visibility="PUBLIC" compact />);
    expect(container.querySelector("[data-icon='globe']")).toBeInTheDocument();
    expect(screen.getByText('공개')).toHaveClass('sr-only');
  });
});
