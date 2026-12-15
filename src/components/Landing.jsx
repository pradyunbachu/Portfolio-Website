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
      <a className="down" href="#about" aria-label="Scroll to About">↓</a>
    </header>
  );
}
