export default function ProjectCover({ project, gallery = false }) {
  const images = !gallery && project.cover ? [project.cover] : project.images;
  return (
    <span className={gallery ? 'preview' : 'cover-images'} data-project={project.id}>
      {images ? images.map(image => (
        <img key={image} src={`/projects/${image}.jpg`} alt="" loading={gallery ? 'lazy' : 'eager'} />
      )) : (
        <span className="type-cover" aria-hidden="true">
          <small>{project.wip ? 'In progress' : project.date}</small>
          <strong>{project.title}</strong>
          <small>{project.tech.slice(0, 3).join(' / ')}</small>
        </span>
      )}
    </span>
  );
}
