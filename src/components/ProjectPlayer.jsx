import { useEffect, useRef, useState } from 'react';
import { projects } from '../data/content';
import ProjectArrow from './ProjectArrow';
import ProjectCover from './ProjectCover';
import './player.css';

const duration = 6500;

function shuffledFrom(first) {
  const rest = projects.filter(project => project !== first);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [first, ...rest];
}

function Skip({ previous = false }) {
  return (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path transform={previous ? 'translate(24 0) scale(-1 1)' : undefined}
        d="M5 5.7c0-.9.8-1.3 1.6-.8l9.4 6.3V5.5a1.25 1.25 0 0 1 2.5 0v13a1.25 1.25 0 0 1-2.5 0v-5.7l-9.4 6.3c-.8.5-1.6.1-1.6-.8z" />
    </svg>
  );
}

export default function ProjectPlayer({ onOpen }) {
  const [order, setOrder] = useState(projects);
  const [index, setIndex] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [listing, setListing] = useState(false);
  const player = useRef(null);
  const current = order[index];

  function step(delta) {
    setIndex(i => (i + delta + projects.length) % projects.length);
  }

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => step(1), duration);
    return () => clearTimeout(timer);
  }, [playing, current]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setPlaying(false);
    });
    observer.observe(player.current);
    return () => observer.disconnect();
  }, []);

  function toggleShuffle() {
    setOrder(shuffle ? projects : shuffledFrom(current));
    setIndex(shuffle ? projects.indexOf(current) : 0);
    setShuffle(!shuffle);
  }

  function openCurrent() {
    setPlaying(false);
    onOpen(current);
  }

  return (
    <div className="player" ref={player} role="group" aria-label="Project player"
      onKeyDown={event => {
        if (event.key === 'ArrowLeft') step(-1);
        if (event.key === 'ArrowRight') step(1);
        if (event.key === 'Escape') setListing(false);
      }}>
      {listing ? (
        <div className="queue" aria-label="Project queue">
          {order.map((project, i) => (
            <button key={project.id} aria-current={i === index} onClick={() => {
              setIndex(i);
              setListing(false);
            }}>
              <small>0{i + 1}</small>{project.title}
            </button>
          ))}
        </div>
      ) : (
        <button className="sleeves" aria-haspopup="dialog" onClick={openCurrent}
          aria-label={`Open ${current.title}`}>
          {[2, 1, 0].map(depth => {
            const project = order[(index + depth) % order.length];
            return (
              <span key={project.id} className="sleeve" data-depth={depth} aria-hidden="true">
                <ProjectCover project={project} />
              </span>
            );
          })}
        </button>
      )}
      <div className="track" aria-live="polite">
        <button onClick={openCurrent} aria-haspopup="dialog">{current.title}<span><ProjectArrow /></span></button>
        <small>0{index + 1} / 0{order.length}</small>
        <p>{current.summary}</p>
      </div>
      <div className="progress" aria-hidden="true">
        {order.map((project, i) => <i key={project.id} className={i < index ? 'past' : i === index ? 'now' : ''}>
          {i === index && playing && <span style={{ animationDuration: `${duration}ms` }} />}
        </i>)}
      </div>
      <div className="transport">
        <button aria-label="Shuffle projects" title="Shuffle projects" aria-pressed={shuffle} onClick={toggleShuffle}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 6h2q3 0 5 3m4 6q2 3 5 3h2m-3-3 3 3-3 3M3 18h2c6 0 8-12 14-12h2m-3-3 3 3-3 3" />
          </svg>
        </button>
        <button aria-label="Previous project" onClick={() => step(-1)}><Skip previous /></button>
        <button className="play" aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
          title={playing ? 'Pause slideshow' : 'Play slideshow'} onClick={() => {
            setListing(false);
            setPlaying(!playing);
          }}>
          <svg width="21" height="21" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path d={playing ? 'M4 3h4v14H4zm8 0h4v14h-4z' : 'M5 3v14l12-7z'} />
          </svg>
        </button>
        <button aria-label="Next project" onClick={() => step(1)}><Skip /></button>
        <button aria-label="Project queue" title="Project queue" aria-expanded={listing} onClick={() => {
          setPlaying(false);
          setListing(!listing);
        }}>
          <svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 6h16M4 12h16M4 18h10" />
          </svg>
        </button>
      </div>
    </div>
  );
}
