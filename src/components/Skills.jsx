import Section from './Section';
import { skills } from '../data/content';

export default function Skills() {
  return (
    <Section id="skills" label="Skills">
      <dl className="skills-list">
        {skills.map(({ label, items }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{items.join(', ')}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
