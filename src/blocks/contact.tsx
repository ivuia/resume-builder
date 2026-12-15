import { Contact, Share2 } from 'lucide-react';
import { createId } from '../core/ids';
import type { Profile, SocialLink, SocialNetwork } from '../core/schema';
import { FieldGroup, Segmented, Select, SortableList, TextInput, Toggle } from '../editor/fields';
import { Icon, SOCIAL_NETWORKS, socialIcon } from '../ui/icons';
import { Placeholder, SectionFields, SectionHeader, cx, sectionDefaults } from './shared';
import type { BlockDefinition, SectionProps } from './types';

/* ------------------------------------------------------------------ */
/* Contact (email, phone, location, website)                           */
/* ------------------------------------------------------------------ */

export type ContactField = 'email' | 'phone' | 'location' | 'website';

const CONTACT_FIELDS: { id: ContactField; label: string; icon: string; placeholder: string }[] = [
  { id: 'phone', label: 'Telefone', icon: 'phone', placeholder: '+55 11 90000-0000' },
  { id: 'email', label: 'E-mail', icon: 'mail', placeholder: 'voce@email.com' },
  { id: 'location', label: 'Localização', icon: 'map-pin', placeholder: 'Cidade, País' },
  { id: 'website', label: 'Website', icon: 'globe', placeholder: 'seusite.com' },
];

interface ContactData {
  title: string;
}
interface ContactProps extends SectionProps {
  fields: ContactField[];
  showIcons: boolean;
  layout: 'stack' | 'inline';
}

export const contactBlock: BlockDefinition<ContactData, ContactProps> = {
  type: 'contact',
  label: 'Contato',
  icon: Contact,
  role: 'contact',
  createData: () => ({ title: 'Contato' }),
  defaultProps: {
    ...sectionDefaults('phone'),
    fields: ['phone', 'email', 'location', 'website'],
    showIcons: true,
    layout: 'stack',
  },
  describe: (b) => (b.props.fields.length === 1 ? labelOf(b.props.fields[0]!) : b.data.title),
  Render: ({ block, ctx }) => {
    const { profile } = ctx.doc;
    const items = CONTACT_FIELDS.filter((f) => block.props.fields.includes(f.id))
      .sort((a, b) => block.props.fields.indexOf(a.id) - block.props.fields.indexOf(b.id))
      .map((f) => ({ ...f, value: profile[f.id as keyof Profile] as string }))
      .filter((f) => f.value);
    return (
      <section className="rb-section rb-contact">
        <SectionHeader title={block.data.title} props={block.props} />
        {items.length === 0 ? (
          <Placeholder mode={ctx.mode} text="Preencha seus dados de contato." />
        ) : (
          <ul className={cx('rb-contact-list', `rb-contact-list--${block.props.layout}`)}>
            {items.map((f) => (
              <li key={f.id} className="rb-contact-item">
                {block.props.showIcons && (
                  <span className="rb-contact-icon">
                    <Icon name={f.icon} />
                  </span>
                )}
                <span className="rb-contact-value">{f.value}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  },
  Inspector: ({ block, doc, setData, setProps, setProfile }) => {
    const p = block.props;
    return (
      <>
        <FieldGroup title="Dados de contato">
          {CONTACT_FIELDS.map((f) => (
            <div key={f.id} className="contact-field-row">
              <TextInput
                label={f.label}
                value={doc.profile[f.id]}
                placeholder={f.placeholder}
                onChange={(v) => setProfile({ [f.id]: v }, `profile.${f.id}`)}
              />
              <Toggle
                label="Exibir"
                checked={p.fields.includes(f.id)}
                onChange={(v) =>
                  setProps({ fields: v ? [...p.fields, f.id] : p.fields.filter((x) => x !== f.id) })
                }
              />
            </div>
          ))}
        </FieldGroup>
        <SectionFields
          title={block.data.title}
          props={p}
          setTitle={(v) => setData({ title: v }, 'title')}
          setProps={(x) => setProps(x)}
        />
        <FieldGroup title="Aparência">
          <Toggle label="Ícones" checked={p.showIcons} onChange={(v) => setProps({ showIcons: v })} />
          <Segmented
            label="Disposição"
            value={p.layout}
            onChange={(v) => setProps({ layout: v })}
            options={[
              { value: 'stack', label: 'Lista' },
              { value: 'inline', label: 'Em linha' },
            ]}
          />
        </FieldGroup>
      </>
    );
  },
};

function labelOf(id: ContactField): string {
  return CONTACT_FIELDS.find((f) => f.id === id)?.label ?? id;
}

/* ------------------------------------------------------------------ */
/* Social links                                                        */
/* ------------------------------------------------------------------ */

interface SocialData {
  title: string;
}
interface SocialProps extends SectionProps {
  showIcons: boolean;
  display: 'url' | 'label';
  layout: 'stack' | 'inline';
}

export const socialLinksBlock: BlockDefinition<SocialData, SocialProps> = {
  type: 'social-links',
  label: 'Redes sociais',
  icon: Share2,
  role: 'contact',
  createData: () => ({ title: 'Links' }),
  defaultProps: { ...sectionDefaults('link'), showIcons: true, display: 'url', layout: 'stack' },
  describe: (b) => b.data.title,
  Render: ({ block, ctx }) => {
    const links = ctx.doc.profile.links.filter((l) => l.url || l.label);
    return (
      <section className="rb-section rb-contact rb-social">
        <SectionHeader title={block.data.title} props={block.props} />
        {links.length === 0 ? (
          <Placeholder mode={ctx.mode} text="Adicione seus links." />
        ) : (
          <ul className={cx('rb-contact-list', `rb-contact-list--${block.props.layout}`)}>
            {links.map((l) => (
              <li key={l.id} className="rb-contact-item">
                {block.props.showIcons && (
                  <span className="rb-contact-icon">
                    <Icon name={socialIcon(l.network)} />
                  </span>
                )}
                <span className="rb-contact-value">
                  {block.props.display === 'label' && l.label ? l.label : prettyUrl(l.url) || l.label}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  },
  Inspector: ({ block, doc, setData, setProps, setProfile }) => {
    const p = block.props;
    return (
      <>
        <FieldGroup title="Links">
          <SortableList<SocialLink>
            items={doc.profile.links}
            onChange={(links) => setProfile({ links }, 'profile.links')}
            itemTitle={(l) => l.label || prettyUrl(l.url)}
            addLabel="Adicionar link"
            createItem={() => ({ id: createId(), network: 'linkedin', label: '', url: '' })}
            renderItem={(l, update) => (
              <>
                <Select<SocialNetwork>
                  label="Rede"
                  value={l.network}
                  options={SOCIAL_NETWORKS.map((n) => ({ value: n.id, label: n.label }))}
                  onChange={(v) => update({ network: v })}
                />
                <TextInput label="Rótulo" value={l.label} onChange={(v) => update({ label: v })} />
                <TextInput label="URL" value={l.url} placeholder="linkedin.com/in/voce" onChange={(v) => update({ url: v })} />
              </>
            )}
          />
        </FieldGroup>
        <SectionFields
          title={block.data.title}
          props={p}
          setTitle={(v) => setData({ title: v }, 'title')}
          setProps={(x) => setProps(x)}
        />
        <FieldGroup title="Aparência">
          <Toggle label="Ícones" checked={p.showIcons} onChange={(v) => setProps({ showIcons: v })} />
          <Segmented
            label="Exibir"
            value={p.display}
            onChange={(v) => setProps({ display: v })}
            options={[
              { value: 'url', label: 'Endereço' },
              { value: 'label', label: 'Rótulo' },
            ]}
          />
          <Segmented
            label="Disposição"
            value={p.layout}
            onChange={(v) => setProps({ layout: v })}
            options={[
              { value: 'stack', label: 'Lista' },
              { value: 'inline', label: 'Em linha' },
            ]}
          />
        </FieldGroup>
      </>
    );
  },
};

export function prettyUrl(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '');
}
