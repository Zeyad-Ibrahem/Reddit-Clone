import { useEffect } from 'react';

export function useClickOutside(ref, onOutsideClick) {
  useEffect(() => {
    const handle = (event) => {
      if (ref.current && !ref.current.contains(event.target)) onOutsideClick();
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [ref, onOutsideClick]);
}
