# Resume Builder

Editor visual de currículos, open-source e 100% client-side. Combine templates completos, componentes individuais e elementos visuais, edite tudo com pré-visualização instantânea e exporte em PDF.

- **Sem backend, sem conta, sem rastreamento.** Projetos e imagens ficam no IndexedDB do seu navegador.
- **Conteúdo independente do template.** Troque de template a qualquer momento sem perder experiências, formação ou projetos.
- **O que você vê é o que vai para o PDF.** O editor, as miniaturas e a exportação usam o mesmo renderizador.

## Funcionalidades

| Área | O que faz |
| --- | --- |
| Projetos | Criar do zero ou a partir de um template com exemplo, abrir, renomear, duplicar, excluir |
| Templates | Editorial Timeline e Swiss Minimal; a troca mantém o conteúdo, reorganiza o layout e pode ser desfeita |
| Componentes | 28 itens na biblioteca (informações pessoais, contato, profissional, habilidades, elementos visuais) |
| Edição | Seleção no canvas; propriedades em três abas (**Conteúdo**, **Estilo**, **Layout**), sempre na ordem título → conteúdo → detalhes |
| Layout livre | Por componente: espaço acima/abaixo, recuos, deslocamento livre (também com Shift + setas), tamanho do texto e ocultar sem apagar |
| Drag and drop | Direto na página (reordenar, mover entre áreas e páginas), da biblioteca para a página, no painel **Estrutura** e nas listas de itens |
| Idioma | Português, English e Español: títulos de seção, níveis, “atual” e o `lang` do documento; o texto escrito por você não muda |
| Estilo | Paletas, 7 cores, fontes de título e texto, tamanho, altura de linha e espaçamento; **Preencher página** ajusta texto e espaçamento para ocupar o espaço livre sem cortar nada |
| Páginas | Várias páginas A4 ou Carta, lado a lado quando há espaço; aviso de excedente com “Ajustar para caber” ou “Mover excedente para a próxima página” |
| Interface | Zoom com “ajustar à largura”, painéis laterais recolhíveis |
| Histórico | Desfazer e refazer (Ctrl+Z / Ctrl+Shift+Z), com digitação agrupada em um único passo |
| Exportação | PDF, PNG (≈288 dpi, uma imagem por página), HTML autônomo, texto simples para ATS, Markdown, [JSON Resume](https://jsonresume.org/schema) e arquivo de projeto `.json` com as imagens embutidas |

### Atalhos

| Atalho | Ação |
| --- | --- |
| Ctrl/⌘ + Z | Desfazer |
| Ctrl/⌘ + Shift + Z, Ctrl + Y | Refazer |
| Ctrl/⌘ + D | Duplicar o componente selecionado |
| Delete / Backspace | Remover o componente selecionado |
| Alt + ↑ / ↓ | Mover o componente na área |
| Shift + setas | Deslocar o componente 0,5 mm (com Ctrl/⌘: 2 mm) |
| Ctrl/⌘ + P | Exportar PDF |
| Esc | Limpar a seleção |

## Começando

Requer [Bun](https://bun.sh) 1.2 ou mais recente.

```bash
bun install
bun run dev        # servidor de desenvolvimento com hot reload em http://localhost:3000
bun run build      # build estático em dist/
bun run preview    # serve dist/ em http://localhost:4173
bun run typecheck  # verificação de tipos
```

Não há Vite, Next.js nem Tailwind: o servidor de desenvolvimento e o bundler são os nativos do Bun (`bun ./index.html` e `Bun.build`).

## Publicação no GitHub Pages

1. Envie o repositório para o GitHub (branch `main`).
2. Em **Settings → Pages**, selecione **Source: GitHub Actions**.
3. Cada push na `main` executa [.github/workflows/deploy.yml](.github/workflows/deploy.yml): instala, verifica os tipos, gera o build e publica o `dist/`.

**Base path:** o build usa URLs de assets relativas (`./assets/...`) e as rotas ficam depois do `#` (`#/edit/<id>`). O mesmo build funciona em `usuario.github.io/repositorio/`, em `usuario.github.io/` ou em um domínio próprio, sem configuração e sem depender de reescrita no servidor. Para forçar URLs absolutas, use `BASE_PATH=/repositorio/ bun run build`. O build também gera `.nojekyll` e `404.html`.

## Arquitetura

```
src/
├── core/          Schema versionado, migrações, fábrica de documentos, fontes
├── blocks/        Biblioteca de componentes: definições, registro e presets
├── templates/     Templates (um diretório cada) e registro
├── engine/        Renderizador, mapeamento de regiões e variáveis de tema
├── editor/        Store (Zustand), canvas, painéis, inspector, campos de formulário
├── export/        Exportadores plugáveis (PDF, PNG, HTML, texto, Markdown, JSON Resume, projeto)
├── i18n/          Textos do documento por idioma e tradução de títulos padrão
├── persistence/   IndexedDB: projetos, imagens, arquivo de projeto JSON
├── pages/         Tela de projetos
└── styles/        CSS da aplicação, do documento, dos blocos e de impressão
```

Separação de responsabilidades:

| Camada | Onde | Responsabilidade |
| --- | --- | --- |
| Dados do documento | `core/schema.ts` | `profile`, `blocks`, `pages`, `theme`, `page`, mais `schemaVersion` |
| Configuração de template | `templates/*/index.tsx` | Regiões, tema padrão, mapeamento papel → região, layout da página |
| Definição de componentes | `blocks/*.tsx` | Dados padrão, props, `Render`, editores `Content` e `Style`, e `toMarkdown` de cada componente |
| Lógica de renderização | `engine/DocumentRenderer.tsx` | Transforma o documento em páginas; único ponto que gera o markup |
| Estilo | `styles/`, CSS de cada template | Unidades físicas (mm/pt) e variáveis CSS do tema |
| Exportação | `export/` | Interface `DocumentExporter`; cada formato é um módulo registrado em `export/index.ts` |

### Modelo de dados

```ts
ResumeDocument {
  schemaVersion: 2
  templateId: 'editorial-timeline'
  locale: 'pt-BR' | 'en' | 'es'
  profile: { name, title, summary, photoAssetId, email, phone, location, website, links[] }
  blocks:  { [id]: { id, type, preset?, data, props, layout? } }
           // conteúdo (data), apresentação (props), item de origem na biblioteca (preset)
           // e ajustes livres em mm (layout: margens, recuos, deslocamento, escala do texto, oculto)
  pages:   [{ id, regions: { sidebar: [blockId…], main: [blockId…] } }]
  theme:   { colors, fonts, fontScale, spacing, lineHeight }
  page:    { format: 'A4' | 'Letter' }
}
```

Os blocos não pertencem ao template. As páginas só referenciam ids e os distribuem nas regiões que o template declara. Ao trocar de template, em um único passo desfazível:

1. `engine/layout.ts` recoloca cada bloco na região que o novo template indica para o **papel** dele (`photo`, `identity`, `contact`, `summary`, `primary`, `secondary`, `decor`), na mesma página e na mesma ordem relativa. Foto, nome e título abrem a região.
2. O tema volta ao padrão do novo template.
3. Os **presets de componente** do template (`blockPresets`) são aplicados, por exemplo a posição da data e o estilo do marcador da linha do tempo. O conteúdo nunca é alterado.

Os presets também valem na criação: um componente adicionado pela biblioteca, ou o documento de exemplo, já nasce com o estilo do template ativo. Presets indexados por tipo (`entries`) valem na criação e na troca; presets indexados por item da biblioteca (`languages`) valem só na criação.

Para mudar o formato persistido, incremente `SCHEMA_VERSION` e adicione um passo em `core/migrations.ts`. Documentos antigos, salvos ou importados, são migrados ao abrir.

### Como adicionar um template

1. Crie `src/templates/meu-template/index.tsx` exportando um `TemplateDefinition` (regiões, `defaultTheme`, `regionForRole`, `PageLayout`, `className` e, se quiser, `blockPresets`).
2. Crie o CSS do template e escreva todas as regras sob a classe raiz (`.tpl-meu-template`).
3. Registre o template em `src/templates/registry.ts`.

O editor, a exportação e a persistência não mudam. Previstos: Classic Professional, Modern Minimal, Academic e Developer Portfolio.

### Como adicionar um componente

1. Crie um `BlockDefinition` (tipo, papel, `createData`, `defaultProps`, `Render`, `Content`, `Style` e, para as exportações em texto, `toMarkdown`). A aba **Layout** é comum a todos os componentes.
2. Registre-o em `src/blocks/registry.ts`.
3. Exponha-o (e suas variações) na biblioteca em `src/blocks/library.ts`.

Os componentes usam apenas as variáveis de tom (`--fg`, `--fg-muted`, `--fg-accent`, `--fg-rule`, `--fg-soft`, `--fg-contrast`), então funcionam em regiões claras e escuras de qualquer template. Um mesmo componente genérico atende vários itens da biblioteca: `entries` serve para Experiência, Formação, Projetos, Certificações, Conquistas e Linha do tempo, e `skills` serve para Lista, Barras, Etiquetas, Idiomas e Indicadores de proficiência.

## Exportação

Todos os formatos são gerados no navegador, a partir do mesmo renderizador:

| Formato | Como |
| --- | --- |
| PDF | Impressão do navegador (detalhes abaixo); texto selecionável |
| PNG | Cada página é serializada em um SVG `<foreignObject>` com CSS, fontes e fotos embutidos e desenhada em um canvas em 3× |
| HTML | Arquivo único com CSS, fontes e fotos embutidos; abre offline e imprime no tamanho certo |
| Texto (ATS) e Markdown | `toMarkdown` de cada bloco visível, em ordem de leitura: nome, contato, resumo, seções principais, seções laterais |
| JSON Resume | Mapeado pelo `preset` de cada bloco: experiência → `work`, formação → `education`, idiomas → `languages` etc. |
| Projeto | `.json` completo e reimportável |

### PDF

O exportador monta o documento em um contêiner isolado, aguarda imagens e fontes e abre a janela de impressão. Escolha **Salvar como PDF**. O CSS de impressão:

- define `@page` com o tamanho exato do papel e margem zero;
- dá a cada página a dimensão física do papel e força uma quebra depois dela, então uma página do editor é sempre uma página do PDF;
- preserva cores e fundos (`print-color-adjust: exact`).

Os componentes não são divididos entre páginas. Quando algo não cabe, o editor destaca o componente e oferece mover o excedente para a próxima página. Para um PDF fiel, use Chrome ou Edge com a escala em 100% e as "margens" em "Nenhuma" ou "Padrão".

## Privacidade

Nenhum dado sai do navegador. Não há requisições a serviços externos, nem mesmo para fontes: League Spartan e Questrial (licença OFL, via @fontsource) são empacotadas com o app, e as demais opções usam fontes do sistema. Limpar os dados do site no navegador apaga os projetos, então exporte o arquivo `.json` como backup.

## Licença

[MIT](LICENSE)
