import { useEffect, useRef } from 'react';
import ProjectArrow from './ProjectArrow';
import ProjectCover from './ProjectCover';
import Section from './Section';
import { projects } from '../data/content';

export function ProjectDialog({ project, onClose, guideHost }) {
  const dialog = useRef(null);
  const { title, date, wip, description, tech, links } = project;
  useEffect(() => { dialog.current.showModal(); }, []);
  useEffect(() => { dialog.current.scrollTop = 0; }, [project]);

  return (
    <dialog ref={dialog} aria-label={title} onClose={onClose} onClick={event => {
      if (event.target === dialog.current) dialog.current.close();
    }}>
      <div className="detail">
        <button className="close" aria-label="Close" onClick={() => dialog.current.close()}>×</button>
        <h3>{title}</h3>
        <small>{date}{wip && ' · In progress'}</small>
        <p>{description}</p>
        <small>{tech.join(' · ')}</small>
        {links.length > 0 && <div className="links">
          {links.map(({ url, label }) => (
            <a className="button" key={url} href={url} target="_blank" rel="noreferrer">{label}<ProjectArrow /></a>
          ))}
        </div>}
      </div>
      <div ref={guideHost} />
    </dialog>
  );
}

function Project({ project, onOpen }) {
  const { title, category, summary, date } = project;
  return (
    <button className="project" id={'project-' + project.id} onClick={() => onOpen(project)} aria-haspopup="dialog">
      {category && <ProjectCover project={project} gallery />}
      <span className="title">
        {title}
        <small>{category ?? (date === 'Coming Soon' ? date : 'Details +')}</small>
      </span>
      <span className="summary">{summary}</span>
    </button>
  );
}

export default function Projects({ onOpen }) {
  return (
    <Section id="projects" label="Projects">
      <div className="gallery">
        {projects.filter(p => p.category).map(p => <Project key={p.id} project={p} onOpen={onOpen} />)}
      </div>
      <div className="more">
        {projects.filter(p => !p.category).map(p => <Project key={p.id} project={p} onOpen={onOpen} />)}
      </div>
    </Section>
  );
}
