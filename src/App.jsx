import { useState } from 'react';
import { projects } from './data/content';
import GuideLauncher from './components/GuideLauncher';
import Nav from './components/Nav';
import Landing from './components/Landing';
import Skills from './components/Skills';
import About from './components/About';
import Experience from './components/Experience';
import Projects, { ProjectDialog } from './components/Projects';
import Footer from './components/Footer';

export default function App() {
  const [selected, setSelected] = useState(null);
  const [dialogHost, setDialogHost] = useState(null);

  function navigate(destination) {
    const project = projects.find(item => item.id === destination);
    setSelected(project ?? null);
    if (destination === 'close') return;
    // Wait for any open modal to release the page scroll lock.
    requestAnimationFrame(() => {
      const target = document.getElementById(project ? 'project-' + project.id : destination);
      target?.scrollIntoView({ block: project ? 'center' : 'start' });
    });
  }

  return (
    <>
      <Nav />
      <main>
        <Landing onOpen={setSelected} />
        <About />
        <Projects onOpen={setSelected} />
        <Experience />
        <Skills />
      </main>
      <Footer />
      {(import.meta.env.DEV || import.meta.env.VITE_VOICE_URL) && (
        <GuideLauncher onNavigate={navigate} project={selected} dialogHost={dialogHost} />
      )}
      {selected && <ProjectDialog guideHost={setDialogHost} project={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
