import { useEffect, useRef, useState } from 'react';
import SocialLinks from './SocialLinks';

export default function Nav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  const menu = useRef(null);

  useEffect(() => {
    const target = document.getElementById(window.location.hash.slice(1));
    target?.scrollIntoView({ behavior: 'instant' });
  }, []);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event) {
      if (!menu.current.contains(event.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [open]);

  return (
    <nav aria-label="Main">
      <div className="menu" ref={menu} onKeyDown={event => {
        if (event.key === 'Escape') {
          setOpen(false);
          toggle.current.focus();
        }
      }} onBlur={event => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}>
        <button ref={toggle} aria-expanded={open} aria-controls="navigation"
          aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}>
          <svg width="19" height="19" viewBox="0 0 20 20" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d={open ? 'M4 4l12 12M4 16 16 4' : 'M2 7h16M2 13h12'} />
          </svg>
        </button>
        <div id="navigation" hidden={!open} onClick={() => setOpen(false)}>
          <a href="#about">About</a>
          <a href="#projects">Work</a>
          <a href="#experience">Experience</a>
          <a href="#skills">Skills</a>
        </div>
      </div>
      <h1><a href="#top">Pradyun Bachu</a></h1>
      <SocialLinks />
    </nav>
  );
}
