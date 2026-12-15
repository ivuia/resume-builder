import { getLibraryItem } from '../blocks/library';
import { createEntry } from '../blocks/entries';
import { instantiate } from '../engine/instantiate';
import { createSkill } from '../blocks/skills';
import { blockRole } from '../blocks/registry';
import { createPage } from '../engine/layout';
import { getTemplate } from '../templates/registry';
import { createId } from './ids';
import { DEFAULT_LOCALE, type Locale } from '../i18n/document';
import { SCHEMA_VERSION, type Block, type Entry, type Profile, type ResumeDocument } from './schema';

export function emptyProfile(): Profile {
  return { name: '', title: '', summary: '', photoAssetId: null, email: '', phone: '', location: '', website: '', links: [] };
}

function baseDocument(templateId: string, locale: Locale): ResumeDocument {
  const template = getTemplate(templateId);
  const now = Date.now();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: createId(),
    name: '',
    createdAt: now,
    updatedAt: now,
    templateId: template.id,
    locale,
    profile: emptyProfile(),
    blocks: {},
    pages: [createPage(template)],
    theme: structuredClone(template.defaultTheme),
    page: { format: 'A4' },
  };
}

/** Places blocks on the first page following the template's role mapping. */
function placeBlocks(doc: ResumeDocument, blocks: Block[]) {
  const template = getTemplate(doc.templateId);
  const page = doc.pages[0]!;
  for (const block of blocks) {
    doc.blocks[block.id] = block;
    page.regions[template.regionForRole(blockRole(block))]!.push(block.id);
  }
}

/** A completely empty document: the user builds it from the component library. */
export function createBlankDocument(templateId: string, locale: Locale = DEFAULT_LOCALE): ResumeDocument {
  const doc = baseDocument(templateId, locale);
  doc.name = { 'pt-BR': 'Novo currículo', en: 'New resume', es: 'Nuevo currículum' }[locale];
  return doc;
}

/** A document pre-filled with fictional sample content, in the given language. */
export function createSampleDocument(templateId: string, locale: Locale = DEFAULT_LOCALE): ResumeDocument {
  const doc = baseDocument(templateId, locale);
  const c = SAMPLE[locale];
  doc.name = c.docName;
  doc.profile = {
    name: 'Helena Duarte',
    title: c.title,
    summary: c.summary,
    photoAssetId: null,
    email: 'helena.duarte@email.com',
    phone: '+55 11 98765-4321',
    location: c.location,
    website: 'helenaduarte.dev',
    links: [
      { id: createId(), network: 'linkedin', label: 'LinkedIn', url: 'linkedin.com/in/helenaduarte' },
      { id: createId(), network: 'github', label: 'GitHub', url: 'github.com/helenaduarte' },
    ],
  };

  const template = getTemplate(templateId);
  const make = (itemId: string, data?: Record<string, unknown>) => instantiate(getLibraryItem(itemId), template, locale, { data });

  // Created through library items, so each template's presets apply.
  placeBlocks(doc, [
    make('profile-picture'),
    make('name'),
    make('headline'),
    make('summary'),
    make('contact'),
    make('skill-list', { items: c.skills.map(([name, level]) => createSkill(name, level)) }),
    make('languages', { items: c.languages.map(([name, level, note]) => ({ ...createSkill(name, level), note })) }),
    make('education', { items: c.education.map((e) => createEntry(e)) }),
    make('experience', { items: c.experience.map((e) => createEntry(e)) }),
  ]);
  return doc;
}

type SampleEntry = Partial<Entry>;
interface SampleContent {
  docName: string;
  title: string;
  summary: string;
  location: string;
  skills: [string, number][];
  languages: [string, number, string][];
  education: SampleEntry[];
  experience: SampleEntry[];
}

const SAMPLE: Record<Locale, SampleContent> = {
  'pt-BR': {
    docName: 'Currículo de exemplo',
    title: 'Engenheira de Software',
    summary:
      'Engenheira de software com 7 anos de experiência construindo produtos web de ponta a ponta. Gosto de transformar problemas complexos em interfaces simples, de cuidar da qualidade do código e de trabalhar perto de design e produto.',
    location: 'São Paulo, Brasil',
    skills: [
      ['TypeScript e React', 5],
      ['Node.js e APIs', 4],
      ['Design de sistemas', 4],
      ['Testes automatizados', 4],
      ['Gestão de projetos (Jira, Linear)', 3],
      ['Acessibilidade', 4],
    ],
    languages: [
      ['Português', 5, 'Nativo'],
      ['Inglês', 4, 'Avançado'],
      ['Espanhol', 3, 'Intermediário'],
    ],
    education: [
      { title: 'Bacharelado em Ciência da Computação', subtitle: 'Universidade Federal', start: '2012', end: '2016', description: 'Trabalho de conclusão sobre acessibilidade em aplicações web.' },
      { title: 'Especialização em Engenharia de Software', subtitle: 'Instituto de Tecnologia', start: '2018', end: '2019' },
    ],
    experience: [
      {
        title: 'Engenheira de Software Sênior',
        subtitle: 'Nuvem Labs',
        location: 'Remoto',
        start: 'Mar 2021',
        end: 'Atual',
        bullets: ['Lidero o time de front-end da plataforma de pagamentos.', 'Reduzi o tempo de carregamento do checkout em 40%.', 'Criei o design system usado por 6 squads.'],
      },
      {
        title: 'Engenheira de Software',
        subtitle: 'Atlas Digital',
        location: 'São Paulo',
        start: 'Jan 2018',
        end: 'Fev 2021',
        bullets: ['Desenvolvi aplicações React e APIs Node.js para clientes do varejo.', 'Migrei uma aplicação legada para TypeScript.'],
      },
      { title: 'Desenvolvedora Júnior', subtitle: 'Estúdio Pixel', location: 'São Paulo', start: '2016', end: '2017', bullets: ['Sites institucionais e landing pages com foco em performance.'] },
    ],
  },
  en: {
    docName: 'Sample resume',
    title: 'Software Engineer',
    summary:
      'Software engineer with 7 years of experience building web products end to end. I enjoy turning complex problems into simple interfaces, caring for code quality and working closely with design and product.',
    location: 'São Paulo, Brazil',
    skills: [
      ['TypeScript & React', 5],
      ['Node.js & APIs', 4],
      ['System design', 4],
      ['Automated testing', 4],
      ['Project management (Jira, Linear)', 3],
      ['Accessibility', 4],
    ],
    languages: [
      ['Portuguese', 5, 'Native'],
      ['English', 4, 'Advanced'],
      ['Spanish', 3, 'Intermediate'],
    ],
    education: [
      { title: 'B.Sc. in Computer Science', subtitle: 'Federal University', start: '2012', end: '2016', description: 'Thesis on accessibility in web applications.' },
      { title: 'Postgraduate Certificate in Software Engineering', subtitle: 'Institute of Technology', start: '2018', end: '2019' },
    ],
    experience: [
      {
        title: 'Senior Software Engineer',
        subtitle: 'Nuvem Labs',
        location: 'Remote',
        start: 'Mar 2021',
        end: 'Present',
        bullets: ['Lead the front-end team of the payments platform.', 'Cut checkout load time by 40%.', 'Built the design system used by 6 squads.'],
      },
      {
        title: 'Software Engineer',
        subtitle: 'Atlas Digital',
        location: 'São Paulo',
        start: 'Jan 2018',
        end: 'Feb 2021',
        bullets: ['Built React apps and Node.js APIs for retail clients.', 'Migrated a legacy application to TypeScript.'],
      },
      { title: 'Junior Developer', subtitle: 'Estúdio Pixel', location: 'São Paulo', start: '2016', end: '2017', bullets: ['Corporate websites and landing pages focused on performance.'] },
    ],
  },
  es: {
    docName: 'Currículum de ejemplo',
    title: 'Ingeniera de Software',
    summary:
      'Ingeniera de software con 7 años de experiencia creando productos web de principio a fin. Me gusta convertir problemas complejos en interfaces simples, cuidar la calidad del código y trabajar de cerca con diseño y producto.',
    location: 'São Paulo, Brasil',
    skills: [
      ['TypeScript y React', 5],
      ['Node.js y APIs', 4],
      ['Diseño de sistemas', 4],
      ['Pruebas automatizadas', 4],
      ['Gestión de proyectos (Jira, Linear)', 3],
      ['Accesibilidad', 4],
    ],
    languages: [
      ['Portugués', 5, 'Nativo'],
      ['Inglés', 4, 'Avanzado'],
      ['Español', 3, 'Intermedio'],
    ],
    education: [
      { title: 'Grado en Ciencias de la Computación', subtitle: 'Universidad Federal', start: '2012', end: '2016', description: 'Trabajo final sobre accesibilidad en aplicaciones web.' },
      { title: 'Especialización en Ingeniería de Software', subtitle: 'Instituto de Tecnología', start: '2018', end: '2019' },
    ],
    experience: [
      {
        title: 'Ingeniera de Software Sénior',
        subtitle: 'Nuvem Labs',
        location: 'Remoto',
        start: 'Mar 2021',
        end: 'Actual',
        bullets: ['Lidero el equipo de front-end de la plataforma de pagos.', 'Reduje el tiempo de carga del checkout en un 40%.', 'Creé el sistema de diseño usado por 6 equipos.'],
      },
      {
        title: 'Ingeniera de Software',
        subtitle: 'Atlas Digital',
        location: 'São Paulo',
        start: 'Ene 2018',
        end: 'Feb 2021',
        bullets: ['Desarrollé aplicaciones React y APIs Node.js para clientes minoristas.', 'Migré una aplicación heredada a TypeScript.'],
      },
      { title: 'Desarrolladora Júnior', subtitle: 'Estúdio Pixel', location: 'São Paulo', start: '2016', end: '2017', bullets: ['Sitios corporativos y landing pages enfocados en rendimiento.'] },
    ],
  },
};
