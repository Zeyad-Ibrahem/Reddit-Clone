import { mediaUrl } from '../api/client';

export default function PostMedia({ media = [] }) {
  if (media.length === 0) return null;
  return (
    <div className={`media-grid ${media.length === 1 ? 'media-single' : ''}`}>
      {media.map((item) => (
        <a key={item.url} href={mediaUrl(item.url)} target="_blank" rel="noopener noreferrer" className="media-item">
          {item.type === 'image'
            ? <img src={mediaUrl(item.url)} alt="Post attachment" />
            : <video src={mediaUrl(item.url)} controls />}
        </a>
      ))}
    </div>
  );
}
