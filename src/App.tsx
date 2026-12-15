import { Editor } from './editor/Editor';
import { ProjectsPage } from './pages/ProjectsPage';
import { useRoute } from './router';

export function App() {
  const route = useRoute();
  return route.name === 'editor' ? <Editor key={route.id} projectId={route.id} /> : <ProjectsPage />;
}
