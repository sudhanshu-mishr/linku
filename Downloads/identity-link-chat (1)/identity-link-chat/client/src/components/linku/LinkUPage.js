import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import toast from 'react-hot-toast';
import { Heart, Plus, X, Image, Video, ChevronUp, ChevronDown, Trash2, Send } from 'lucide-react';
import { getExplorePosts, getFeedPosts, createPost, likePost, deletePost } from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar, Spinner } from '../ui';
import './linku.css';

export default function LinkUPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [activeTab, setActiveTab] = useState('explore'); // 'feed' | 'explore'
  const [showCreate, setShowCreate] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const { user } = useAuth();
  const navigate = useNavigate();
  const containerRef = useRef(null);

  const fetchPosts = useCallback(async (pageNum = 1, tab = activeTab, reset = false) => {
    if (pageNum === 1) setLoading(true);
    else setLoadingMore(true);
    try {
      const res = tab === 'feed'
        ? await getFeedPosts(pageNum)
        : await getExplorePosts(pageNum);
      const newPosts = res.data.posts;
      setPosts(prev => reset || pageNum === 1 ? newPosts : [...prev, ...newPosts]);
      setHasMore(newPosts.length === 20);
    } catch (err) {
      toast.error('Failed to load posts');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [activeTab]);

  useEffect(() => {
    setPage(1);
    setCurrentIndex(0);
    fetchPosts(1, activeTab, true);
  }, [activeTab]);

  const handleLike = async (postId) => {
    try {
      const res = await likePost(postId);
      setPosts(prev => prev.map(p =>
        p._id === postId
          ? {
              ...p,
              likes_count: res.data.likes_count,
              liked: res.data.liked,
              likes: res.data.liked
                ? [...(p.likes || []), user._id]
                : (p.likes || []).filter(id => id !== user._id),
            }
          : p
      ));
    } catch (_) {}
  };

  const handleDelete = async (postId) => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await deletePost(postId);
      setPosts(prev => prev.filter(p => p._id !== postId));
      toast.success('Post deleted');
    } catch (_) { toast.error('Failed to delete'); }
  };

  const handleScroll = (dir) => {
    const next = currentIndex + dir;
    if (next < 0 || next >= posts.length) return;
    setCurrentIndex(next);
    if (next >= posts.length - 3 && hasMore && !loadingMore) {
      const nextPage = page + 1;
      setPage(nextPage);
      fetchPosts(nextPage, activeTab);
    }
  };

  // Keyboard nav
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowDown') handleScroll(1);
      if (e.key === 'ArrowUp') handleScroll(-1);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [currentIndex, posts.length]);

  // Touch swipe
  const touchStart = useRef(null);
  const onTouchStart = (e) => { touchStart.current = e.touches[0].clientY; };
  const onTouchEnd = (e) => {
    if (!touchStart.current) return;
    const diff = touchStart.current - e.changedTouches[0].clientY;
    if (Math.abs(diff) > 50) handleScroll(diff > 0 ? 1 : -1);
    touchStart.current = null;
  };

  return (
    <div className="linku-page">
      {/* Header */}
      <div className="linku-header">
        <span className="linku-logo">✦ LinkU</span>
        <div className="linku-tabs">
          <button className={`linku-tab${activeTab === 'feed' ? ' active' : ''}`}
            onClick={() => setActiveTab('feed')}>Following</button>
          <button className={`linku-tab${activeTab === 'explore' ? ' active' : ''}`}
            onClick={() => setActiveTab('explore')}>Explore</button>
        </div>
        <button className="linku-create-btn" onClick={() => setShowCreate(true)}>
          <Plus size={20} />
        </button>
      </div>

      {/* Feed */}
      {loading ? (
        <div className="linku-loading"><Spinner size={36} /></div>
      ) : posts.length === 0 ? (
        <div className="linku-empty">
          <div className="linku-empty__icon">✦</div>
          <h3>{activeTab === 'feed' ? 'No posts yet' : 'Nothing here yet'}</h3>
          <p>{activeTab === 'feed'
            ? 'Follow people to see their posts here'
            : 'Be the first to post something!'}
          </p>
          <button className="btn btn--primary btn--md" onClick={() => setShowCreate(true)}>
            Create first post
          </button>
        </div>
      ) : (
        <div
          className="linku-reel"
          ref={containerRef}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {posts.map((post, i) => (
            <PostCard
              key={post._id}
              post={post}
              active={i === currentIndex}
              myId={user._id}
              onLike={() => handleLike(post._id)}
              onDelete={() => handleDelete(post._id)}
              onUserClick={() => navigate(`/u/${post.user_id?.username}`)}
              style={{ transform: `translateY(${(i - currentIndex) * 100}%)` }}
            />
          ))}

          {/* Nav arrows */}
          <div className="linku-nav">
            <button className="linku-nav-btn" onClick={() => handleScroll(-1)} disabled={currentIndex === 0}>
              <ChevronUp size={20} />
            </button>
            <span className="linku-nav-count">{currentIndex + 1} / {posts.length}</span>
            <button className="linku-nav-btn" onClick={() => handleScroll(1)} disabled={currentIndex >= posts.length - 1}>
              <ChevronDown size={20} />
            </button>
          </div>
        </div>
      )}

      {/* Create post modal */}
      {showCreate && (
        <CreatePostModal
          onClose={() => setShowCreate(false)}
          onCreated={(post) => {
            setPosts(prev => [post, ...prev]);
            setCurrentIndex(0);
            setShowCreate(false);
            toast.success('Posted! ✨');
          }}
        />
      )}
    </div>
  );
}

function PostCard({ post, active, myId, onLike, onDelete, onUserClick, style }) {
  const [doubleTapTimer, setDoubleTapTimer] = useState(null);
  const [showHeart, setShowHeart] = useState(false);
  const isLiked = post.likes?.some(id => id?.toString() === myId?.toString()) || post.liked;
  const isOwn = post.user_id?._id?.toString() === myId?.toString();

  const handleTap = () => {
    if (doubleTapTimer) {
      clearTimeout(doubleTapTimer);
      setDoubleTapTimer(null);
      // Double tap = like
      if (!isLiked) {
        onLike();
        setShowHeart(true);
        setTimeout(() => setShowHeart(false), 900);
      }
    } else {
      const t = setTimeout(() => setDoubleTapTimer(null), 300);
      setDoubleTapTimer(t);
    }
  };

  const media = post.media?.[0];

  return (
    <div className={`post-card${active ? ' post-card--active' : ''}`} style={style}>
      {/* Media */}
      <div className="post-card__media" onClick={handleTap}>
        {media ? (
          media.type === 'video' ? (
            <video
              src={media.url}
              className="post-card__video"
              loop
              playsInline
              autoPlay={active}
              muted
              controls={false}
            />
          ) : (
            <img src={media.url} alt="post" className="post-card__img" />
          )
        ) : (
          <div className="post-card__text-only">
            <p>{post.caption}</p>
          </div>
        )}

        {/* Double-tap heart */}
        {showHeart && (
          <div className="post-card__heart-burst">❤️</div>
        )}

        {/* Gradient overlay */}
        <div className="post-card__overlay" />
      </div>

      {/* Bottom info */}
      <div className="post-card__info">
        <div className="post-card__user" onClick={onUserClick}>
          <Avatar src={post.user_id?.avatar_url} name={post.user_id?.name} size={36} />
          <div>
            <span className="post-card__name">{post.user_id?.name}</span>
            <span className="post-card__username">@{post.user_id?.username}</span>
          </div>
        </div>
        {post.caption && media && (
          <p className="post-card__caption">{post.caption}</p>
        )}
        <span className="post-card__time">
          {post.created_at ? formatDistanceToNow(new Date(post.created_at), { addSuffix: true }) : ''}
        </span>
      </div>

      {/* Side actions */}
      <div className="post-card__actions">
        <button
          className={`post-action${isLiked ? ' post-action--liked' : ''}`}
          onClick={onLike}
        >
          <Heart size={26} fill={isLiked ? 'currentColor' : 'none'} />
          <span>{post.likes_count || 0}</span>
        </button>
        {isOwn && (
          <button className="post-action post-action--delete" onClick={onDelete}>
            <Trash2 size={22} />
          </button>
        )}
      </div>
    </div>
  );
}

function CreatePostModal({ onClose, onCreated }) {
  const [caption, setCaption] = useState('');
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef(null);

  const handleFiles = (e) => {
    const selected = Array.from(e.target.files).slice(0, 5);
    setFiles(selected);
    const urls = selected.map(f => ({
      url: URL.createObjectURL(f),
      type: f.type.startsWith('video') ? 'video' : 'image',
      name: f.name,
    }));
    setPreviews(urls);
  };

  const removeFile = (i) => {
    setFiles(f => f.filter((_, j) => j !== i));
    setPreviews(p => p.filter((_, j) => j !== i));
  };

  const handleSubmit = async () => {
    if (!caption.trim() && files.length === 0) {
      toast.error('Add a caption or media');
      return;
    }
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('caption', caption);
      files.forEach(f => fd.append('media', f));
      const res = await createPost(fd);
      onCreated(res.data.post);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to post');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="create-modal-overlay" onClick={onClose}>
      <div className="create-modal animate-slide-up" onClick={e => e.stopPropagation()}>
        <div className="create-modal__header">
          <h2>New Post</h2>
          <button className="modal__close" onClick={onClose}><X size={18} /></button>
        </div>

        {/* Media previews */}
        {previews.length > 0 && (
          <div className="create-previews">
            {previews.map((p, i) => (
              <div key={i} className="create-preview">
                {p.type === 'video'
                  ? <video src={p.url} className="create-preview__media" />
                  : <img src={p.url} alt="" className="create-preview__media" />}
                <button className="create-preview__remove" onClick={() => removeFile(i)}>
                  <X size={14} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Caption */}
        <textarea
          className="create-caption"
          placeholder="What's on your mind? ✨"
          value={caption}
          onChange={e => setCaption(e.target.value)}
          maxLength={500}
          rows={3}
        />
        <span className="create-char-count">{caption.length}/500</span>

        {/* Actions */}
        <div className="create-modal__footer">
          <div className="create-media-btns">
            <button className="create-media-btn" onClick={() => fileRef.current?.click()}>
              <Image size={20} /> Photo/Video
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/*"
              multiple
              style={{ display: 'none' }}
              onChange={handleFiles}
            />
          </div>
          <button
            className="btn btn--primary btn--md"
            onClick={handleSubmit}
            disabled={loading}
          >
            {loading ? <span className="spin" style={{ display: 'inline-block', width: 16, height: 16, border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%' }} /> : <Send size={16} />}
            {loading ? 'Posting…' : 'Post'}
          </button>
        </div>
      </div>
    </div>
  );
}
