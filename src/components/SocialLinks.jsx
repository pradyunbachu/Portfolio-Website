import { contact } from '../data/content';

const icons = {
  LinkedIn: <path d="M20.45 20.45H16.9v-5.57c0-1.33-.03-3.04-1.85-3.04-1.85 0-2.13 1.45-2.13 2.94v5.67H9.36V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.25 2.37 4.25 5.46zM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14zM7.12 20.45H3.56V9h3.56zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />,
  GitHub: <path d="M12 .3a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.24c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.21.08 1.84 1.23 1.84 1.23 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.31-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.25 2.87.12 3.18a4.64 4.64 0 0 1 1.24 3.22c0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22v3.32c0 .32.22.7.83.58A12 12 0 0 0 12 .3Z" />,
  X: <path fillRule="evenodd" d="M18.9 1.2h3.68l-8.04 9.19L24 22.8h-7.41l-5.81-7.6-6.65 7.6H.45l8.61-9.84L0 1.2h7.6l5.25 6.95zM17.6 20.62h2.04L6.49 3.27H4.3z" />,
  Email: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
      <rect x="1.5" y="4.5" width="21" height="15" rx="2.5" />
      <path d="m2 6 10 7 10-7" />
    </g>
  ),
};

export default function SocialLinks() {
  return (
    <div id="contact" className="social">
      {Object.entries(icons).map(([label, icon]) => {
        const { url } = contact.links.find(link => link.label === label);
        const external = url.startsWith('https://');
        return (
          <a key={label} href={url} title={label} aria-label={label}
            target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              {icon}
            </svg>
          </a>
        );
      })}
    </div>
  );
}
