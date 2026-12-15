import {
  AlignJustify,
  Award,
  BarChart3,
  BriefcaseBusiness,
  CircleUser,
  Ellipsis,
  FolderGit2,
  Gauge,
  Globe,
  GraduationCap,
  Heading1,
  Languages,
  List,
  Mail,
  MapPin,
  Minus,
  MoveVertical,
  Phone,
  Shapes,
  Share2,
  SeparatorHorizontal,
  Spline,
  Tag,
  Tags,
  Text,
  Trophy,
  Type,
  Contact,
  type LucideIcon,
} from 'lucide-react';
import type { ContactField } from './contact';
import { createEntry, type EntriesProps } from './entries';
import type { SkillsProps } from './skills';
import type { Block } from '../core/schema';
import { getBlockDefinition } from './registry';

/**
 * The component library shown in the editor sidebar. Each item is a preset of
 * a generic block type, which keeps the number of real components small while
 * still offering specific entries like "Education" or "Skill bars".
 */

export type LibraryCategory = 'personal' | 'contact' | 'professional' | 'skills' | 'visual';

export const LIBRARY_CATEGORIES: { id: LibraryCategory; label: string }[] = [
  { id: 'personal', label: 'Informações pessoais' },
  { id: 'contact', label: 'Contato' },
  { id: 'professional', label: 'Profissional' },
  { id: 'skills', label: 'Habilidades' },
  { id: 'visual', label: 'Elementos visuais' },
];

export interface LibraryItem {
  id: string;
  label: string;
  description: string;
  category: LibraryCategory;
  icon: LucideIcon;
  blockType: string;
  data?: () => Record<string, unknown>;
  props?: Record<string, unknown>;
}

/** Name and icon shown for a block in the editor: its library preset's (e.g. "Experiência profissional"), else its type's. */
export function blockDisplay(block: Block): { label: string; icon?: LibraryItem['icon'] } {
  const item = block.preset ? LIBRARY.find((i) => i.id === block.preset) : undefined;
  if (item) return { label: item.label, icon: item.icon };
  const def = getBlockDefinition(block.type);
  return { label: def?.label ?? block.type, icon: def?.icon };
}

export function getLibraryItem(id: string): LibraryItem {
  const item = LIBRARY.find((i) => i.id === id);
  if (!item) throw new Error(`Item de biblioteca desconhecido: ${id}`);
  return item;
}

const contact = (fields: ContactField[], icon: string, title: string) => ({
  data: () => ({ title }),
  props: { fields, icon, showTitle: fields.length > 1 },
});

const entries = (title: string, icon: string, props: Partial<EntriesProps> = {}) => ({
  data: () => ({ title, items: [createEntry()] }),
  props: { icon, ...props },
});

const skills = (title: string, icon: string, props: Partial<SkillsProps>) => ({
  data: () => ({ title, items: [] }),
  props: { icon, ...props },
});

export const LIBRARY: LibraryItem[] = [
  // Personal information
  { id: 'profile-picture', label: 'Foto de perfil', description: 'Foto circular ou quadrada', category: 'personal', icon: CircleUser, blockType: 'profile-picture' },
  { id: 'name', label: 'Nome', description: 'Seu nome em destaque', category: 'personal', icon: Heading1, blockType: 'name' },
  { id: 'headline', label: 'Título profissional', description: 'Cargo ou área de atuação', category: 'personal', icon: Type, blockType: 'headline' },
  { id: 'summary', label: 'Descrição pessoal', description: 'Resumo sobre você', category: 'personal', icon: Text, blockType: 'summary' },

  // Contact
  { id: 'contact', label: 'Bloco de contato', description: 'Telefone, e-mail, local e site', category: 'contact', icon: Contact, blockType: 'contact' },
  { id: 'email', label: 'E-mail', description: 'Apenas o e-mail', category: 'contact', icon: Mail, blockType: 'contact', ...contact(['email'], 'mail', 'E-mail') },
  { id: 'phone', label: 'Telefone', description: 'Apenas o telefone', category: 'contact', icon: Phone, blockType: 'contact', ...contact(['phone'], 'phone', 'Telefone') },
  { id: 'location', label: 'Localização', description: 'Cidade e país', category: 'contact', icon: MapPin, blockType: 'contact', ...contact(['location'], 'map-pin', 'Localização') },
  { id: 'website', label: 'Website', description: 'Site pessoal', category: 'contact', icon: Globe, blockType: 'contact', ...contact(['website'], 'globe', 'Website') },
  { id: 'social', label: 'Redes sociais', description: 'LinkedIn, GitHub e outros', category: 'contact', icon: Share2, blockType: 'social-links' },

  // Professional
  {
    id: 'experience',
    label: 'Experiência profissional',
    description: 'Cargos e empresas',
    category: 'professional',
    icon: BriefcaseBusiness,
    blockType: 'entries',
    ...entries('Experiência', 'briefcase', { labels: { title: 'Cargo', subtitle: 'Empresa' } }),
  },
  {
    id: 'education',
    label: 'Formação acadêmica',
    description: 'Cursos e instituições',
    category: 'professional',
    icon: GraduationCap,
    blockType: 'entries',
    ...entries('Formação', 'graduation-cap', { labels: { title: 'Curso', subtitle: 'Instituição' } }),
  },
  {
    id: 'projects',
    label: 'Projetos',
    description: 'Projetos pessoais ou profissionais',
    category: 'professional',
    icon: FolderGit2,
    blockType: 'entries',
    ...entries('Projetos', 'folder', { display: 'list', datePosition: 'right', labels: { title: 'Projeto', subtitle: 'Tecnologias' } }),
  },
  {
    id: 'certifications',
    label: 'Certificações',
    description: 'Certificados e cursos livres',
    category: 'professional',
    icon: Award,
    blockType: 'entries',
    ...entries('Certificações', 'badge-check', { display: 'compact', showDescription: false, showBullets: false, labels: { title: 'Certificação', subtitle: 'Emissor' } }),
  },
  {
    id: 'achievements',
    label: 'Conquistas',
    description: 'Prêmios e reconhecimentos',
    category: 'professional',
    icon: Trophy,
    blockType: 'entries',
    ...entries('Conquistas', 'trophy', { display: 'list', datePosition: 'right', labels: { title: 'Conquista', subtitle: 'Organização' } }),
  },

  // Skills
  { id: 'skill-list', label: 'Lista de habilidades', description: 'Itens em lista', category: 'skills', icon: List, blockType: 'skills', ...skills('Habilidades', 'wrench', { display: 'list' }) },
  { id: 'skill-bars', label: 'Barras de habilidade', description: 'Nível em barras', category: 'skills', icon: BarChart3, blockType: 'skills', ...skills('Habilidades', 'wrench', { display: 'bars' }) },
  { id: 'skill-tags', label: 'Etiquetas de habilidade', description: 'Itens em etiquetas', category: 'skills', icon: Tags, blockType: 'skills', ...skills('Ferramentas', 'layers', { display: 'tags' }) },
  { id: 'languages', label: 'Idiomas', description: 'Idiomas e fluência', category: 'skills', icon: Languages, blockType: 'skills', ...skills('Idiomas', 'languages', { display: 'level-text', bullet: false }) },
  { id: 'proficiency', label: 'Indicadores de proficiência', description: 'Nível em pontos', category: 'skills', icon: Gauge, blockType: 'skills', ...skills('Proficiência', 'target', { display: 'dots' }) },

  // Visual elements
  {
    id: 'timeline',
    label: 'Linha do tempo',
    description: 'Eventos conectados por uma linha',
    category: 'visual',
    icon: Spline,
    blockType: 'entries',
    ...entries('Linha do tempo', 'calendar', { display: 'timeline', datePosition: 'inline', labels: { title: 'Evento', subtitle: 'Detalhe' } }),
  },
  { id: 'divider', label: 'Divisor de seção', description: 'Linha horizontal', category: 'visual', icon: SeparatorHorizontal, blockType: 'divider' },
  { id: 'decorative-line', label: 'Linha decorativa', description: 'Traço curto de destaque', category: 'visual', icon: Minus, blockType: 'divider', props: { style: 'accent', width: 18, thickness: 2 } },
  { id: 'label', label: 'Rótulo', description: 'Título ou sobrescrito', category: 'visual', icon: Tag, blockType: 'label' },
  { id: 'badges', label: 'Selos', description: 'Grupo de selos', category: 'visual', icon: Ellipsis, blockType: 'badges' },
  { id: 'icon', label: 'Ícone', description: 'Ícone decorativo', category: 'visual', icon: Shapes, blockType: 'icon' },
  { id: 'text', label: 'Texto livre', description: 'Parágrafo com título', category: 'visual', icon: AlignJustify, blockType: 'text' },
  { id: 'spacer', label: 'Espaço', description: 'Espaço vertical', category: 'visual', icon: MoveVertical, blockType: 'spacer' },
];
