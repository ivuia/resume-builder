import { getLibraryItem } from '../blocks/library';
import { createEntry } from '../blocks/entries';
import { instantiate } from '../engine/instantiate';
import { createSkill } from '../blocks/skills';
import { blockRole } from '../blocks/registry';
import { createPage } from '../engine/layout';
import { getTemplate } from '../templates/registry';
import { createId } from './ids';
import { SCHEMA_VERSION, type Block, type Profile, type ResumeDocument } from './schema';

export function emptyProfile(): Profile {
  return { name: '', title: '', summary: '', photoAssetId: null, email: '', phone: '', location: '', website: '', links: [] };
}

function baseDocument(templateId: string, name: string): ResumeDocument {
  const template = getTemplate(templateId);
  const now = Date.now();
  return {
    schemaVersion: SCHEMA_VERSION,
    id: createId(),
    name,
    createdAt: now,
    updatedAt: now,
    templateId: template.id,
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
export function createBlankDocument(templateId: string): ResumeDocument {
  return baseDocument(templateId, 'Novo currículo');
}

/** A document pre-filled with fictional sample content. */
export function createSampleDocument(templateId: string): ResumeDocument {
  const doc = baseDocument(templateId, 'Currículo de exemplo');
  doc.profile = {
    name: 'Helena Duarte',
    title: 'Engenheira de Software',
    summary:
      'Engenheira de software com 7 anos de experiência construindo produtos web de ponta a ponta. Gosto de transformar problemas complexos em interfaces simples, de cuidar da qualidade do código e de trabalhar perto de design e produto.',
    photoAssetId: null,
    email: 'helena.duarte@email.com',
    phone: '+55 11 98765-4321',
    location: 'São Paulo, Brasil',
    website: 'helenaduarte.dev',
    links: [
      { id: createId(), network: 'linkedin', label: 'LinkedIn', url: 'linkedin.com/in/helenaduarte' },
      { id: createId(), network: 'github', label: 'GitHub', url: 'github.com/helenaduarte' },
    ],
  };

  const template = getTemplate(templateId);
  const make = (itemId: string, data?: Record<string, unknown>) => instantiate(getLibraryItem(itemId), template, { data });

  // Created through library items, so each template's presets apply.
  placeBlocks(doc, [
    make('profile-picture'),
    make('name'),
    make('headline'),
    make('summary', { title: 'Sobre mim' }),
    make('contact'),
    make('skill-list', {
      title: 'Habilidades',
      items: [
        createSkill('TypeScript e React', 5),
        createSkill('Node.js e APIs', 4),
        createSkill('Design de sistemas', 4),
        createSkill('Testes automatizados', 4),
        createSkill('Gestão de projetos (Jira, Linear)', 3),
        createSkill('Acessibilidade', 4),
      ],
    }),
    make('languages', {
      title: 'Idiomas',
      items: [
        { ...createSkill('Português', 5), note: 'Nativo' },
        { ...createSkill('Inglês', 4), note: 'Avançado' },
        { ...createSkill('Espanhol', 3), note: 'Intermediário' },
      ],
    }),
    make('education', {
      title: 'Formação',
      items: [
        createEntry({
          title: 'Bacharelado em Ciência da Computação',
          subtitle: 'Universidade Federal',
          start: '2012',
          end: '2016',
          description: 'Trabalho de conclusão sobre acessibilidade em aplicações web.',
        }),
        createEntry({
          title: 'Especialização em Engenharia de Software',
          subtitle: 'Instituto de Tecnologia',
          start: '2018',
          end: '2019',
        }),
      ],
    }),
    make('experience', {
      title: 'Experiência',
      items: [
        createEntry({
          title: 'Engenheira de Software Sênior',
          subtitle: 'Nuvem Labs',
          location: 'Remoto',
          start: 'Mar 2021',
          end: 'Atual',
          bullets: [
            'Lidero o time de front-end da plataforma de pagamentos.',
            'Reduzi o tempo de carregamento do checkout em 40%.',
            'Criei o design system usado por 6 squads.',
          ],
        }),
        createEntry({
          title: 'Engenheira de Software',
          subtitle: 'Atlas Digital',
          location: 'São Paulo',
          start: 'Jan 2018',
          end: 'Fev 2021',
          bullets: [
            'Desenvolvi aplicações React e APIs Node.js para clientes do varejo.',
            'Migrei uma aplicação legada para TypeScript.',
          ],
        }),
        createEntry({
          title: 'Desenvolvedora Júnior',
          subtitle: 'Estúdio Pixel',
          location: 'São Paulo',
          start: '2016',
          end: '2017',
          bullets: ['Sites institucionais e landing pages com foco em performance.'],
        }),
      ],
    }),
  ]);
  return doc;
}
