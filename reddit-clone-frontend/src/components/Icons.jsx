function Icon({ children, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      {children}
    </svg>
  );
}

export function UpvoteIcon() {
  return <Icon><path d="M10 2 2 11h5v7h6v-7h5L10 2z" /></Icon>;
}

export function DownvoteIcon() {
  return <Icon><path d="M10 18 18 9h-5V2H7v7H2l8 9z" /></Icon>;
}

export function CommentIcon() {
  return <Icon size={18}><path d="M3 3h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H8l-4 3v-3H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" /></Icon>;
}

export function SparkIcon() {
  return <Icon size={18}><path d="M10 1l2.2 5.8L18 9l-5.8 2.2L10 17l-2.2-5.8L2 9l5.8-2.2L10 1z" /></Icon>;
}

export function BellIcon() {
  return <Icon><path d="M10 18a2 2 0 0 0 2-2H8a2 2 0 0 0 2 2zm6-5V9a6 6 0 0 0-5-5.9V2H9v1.1A6 6 0 0 0 4 9v4l-2 2v1h16v-1l-2-2z" /></Icon>;
}

export function HomeIcon() {
  return <Icon><path d="M10 2 2 9v9h6v-5h4v5h6V9l-8-7z" /></Icon>;
}

export function PlusIcon() {
  return <Icon><path d="M9 3h2v6h6v2h-6v6H9v-6H3V9h6V3z" /></Icon>;
}
