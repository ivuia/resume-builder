import { Editor } from './editor/Editor';
import { ProjectsPage } from './pages/ProjectsPage';
import { useRoute } from './router';
import { ConfirmHost } from './ui/ConfirmDialog';
import { Toaster } from '@/components/ui/notchset/toast';

export function App() {
  const route = useRoute();
  return (
    <>
      {route.name === 'editor' ? <Editor key={route.id} projectId={route.id} /> : <ProjectsPage />}
      <ConfirmHost />
      <Toaster label="Notificações" dismissLabel="Dispensar" />
    </>
  );
}
