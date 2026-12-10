import type { ReactNode } from 'react';

/** 홈 한 줄 글 목록 묶음 (`PostRow`). 위아래 구분선만 두고 칸·그림자는 없다. */
export default function PostRowList({ children }: { children: ReactNode }) {
  return (
    <div data-testid="post-row-list" className="post-row-list">
      {children}
    </div>
  );
}
