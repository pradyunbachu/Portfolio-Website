import SoundToggle from './SoundToggle';
import Synth from './Synth';
import ProjectPlayer from './ProjectPlayer';
import { Dots } from './HeroStudies';
import './hero.css';

const study = new URLSearchParams(window.location.search).get('hero');
const Hero = study === 'synth' ? Synth : study === 'dots' ? Dots : ProjectPlayer;

export default function Landing({ onOpen }) {
  return (
    <header>
      <Hero onOpen={onOpen} />
      <div className="hero-tools"><SoundToggle /></div>
      <a className="about-link" href="#about">
        <svg aria-hidden="true" width="14" height="20" viewBox="0 0 14 20" fill="none" stroke="currentColor">
          <rect x="1" y="1" width="12" height="18" rx="6" strokeWidth="1.4" />
          <path d="M7 5v3" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        About me
      </a>
    </header>
  );
}
