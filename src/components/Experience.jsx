import Section from './Section';
import { experience } from '../data/content';

export default function Experience() {
  return (
    <Section id="experience" label="Experience">
      <ol className="timeline">
        {experience.map(({ title, org, logo, date, location }) => (
          <li key={org}>
            <div>
              <small>{date.replace(/([A-Za-z]{3})[a-z]+/g, '$1')}</small>
              <h3>{title}</h3>
              <p>{org} · {location}</p>
            </div>
            <img src={`/experience/${logo}`} alt="" width="32" height="32" loading="lazy" />
          </li>
        ))}
      </ol>
    </Section>
  );
}
