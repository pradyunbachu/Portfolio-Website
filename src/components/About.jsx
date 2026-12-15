import Section from './Section';
import { about } from '../data/content';

export default function About() {
  return (
    <Section id="about" label="About">
      <div className="about-body">
        <p className="greeting">Hey, I'm Pradyun!</p>
        <p>{about.paragraph}</p>
        <p>I love building stuff on the side. Here are a few things I’ve been working on.</p>
      </div>
    </Section>
  );
}
