import { Link } from 'react-router-dom';
import type { PostCard as PostCardData } from '../api/types/reading';
import AuthorChip from './AuthorChip';
import LineIcon from './LineIcon';
import RelativeTime from './RelativeTime';
import { VISIBILITY_OPTIONS } from '../features/visibility/visibilityOptions';
import './postRow.css';

/**
 * 홈(최신·트렌딩) 한 줄 글 목록 (2026-12-10 민서 "홈만 한 줄 목록형"). 둥지·검색·태그는 `PostCard` 격자 그대로.
 * 왼쪽에 제목·요약 2줄·작성자·시각·댓글·좋아요, 오른쪽에 사진이 있을 때만 작은 썸네일. 줄 사이는 구분선.
 * 시험이 같은 이름으로 찾도록 data-testid는 `PostCard`와 같게 둔다(post-card, card-title, card-excerpt …).
 */
export interface PostRowProps {
  card: PostCardData;
}

export default function PostRow({ card }: Readonly<PostRowProps>) {
  const hasThumb = card.thumbnailUrl !== null && card.thumbnailUrl !== '';
  const friends = card.visibility === 'FRIENDS';
  return (
    <article data-testid="post-card" className="post-row">
      <div className="post-row-body">
        {friends || card.collaborative ? (
          <span className="post-row-badges">
            {friends ? (
              <span data-testid="card-friends-badge" className="post-row-badge">
                <LineIcon name={VISIBILITY_OPTIONS.FRIENDS.icon} />{' '}
                {VISIBILITY_OPTIONS.FRIENDS.label}
              </span>
            ) : null}
            {card.collaborative ? (
              <span data-testid="card-collab-badge" className="post-row-badge">
                <LineIcon name="collab" /> 공동 작업
              </span>
            ) : null}
          </span>
        ) : null}
        <Link to={card.url} className="post-row-link">
          <h3 data-testid="card-title" className="post-row-title" title={card.title}>
            {card.title}
          </h3>
          <p data-testid="card-excerpt" className="post-row-excerpt">
            {card.excerpt ?? ''}
          </p>
        </Link>
        <div className="post-row-meta">
          <AuthorChip author={card.author} size={20} />
          <RelativeTime value={card.firstPublicAt} />
          <span data-testid="card-comments" title="댓글 수">
            <LineIcon name="comment" /> {card.commentCount}
          </span>
          <span data-testid="card-likes" title="좋아요 수">
            <LineIcon name="heart" /> {card.likeCount}
          </span>
        </div>
      </div>
      {hasThumb ? (
        <Link to={card.url} className="post-row-thumb" tabIndex={-1} aria-hidden="true">
          <span data-testid="card-thumb" data-empty="false">
            <img src={card.thumbnailUrl ?? undefined} alt="" loading="lazy" />
          </span>
        </Link>
      ) : null}
    </article>
  );
}
