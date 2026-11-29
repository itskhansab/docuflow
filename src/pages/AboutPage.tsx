import { useTranslation } from 'react-i18next'
import { PageShell, InfoSection, InfoLinks } from '../components/layout/PageShell'

export default function AboutPage() {
  const { t } = useTranslation()
  const sections = [
    { id: 'why', title: t('aboutPage.whyTitle'), text: t('aboutPage.whyText') },
    { id: 'free', title: t('aboutPage.freeTitle'), text: t('aboutPage.freeText') },
    { id: 'honest', title: t('aboutPage.honestTitle'), text: t('aboutPage.honestText') },
    { id: 'global', title: t('aboutPage.globalTitle'), text: t('aboutPage.globalText') },
    { id: 'open', title: t('aboutPage.openTitle'), text: t('aboutPage.openText') },
  ]

  return (
    <PageShell
      eyebrow={t('aboutPage.eyebrow')}
      title={t('aboutPage.title')}
      intro={t('aboutPage.intro')}
      aside={<InfoLinks links={sections.map((section) => ({ to: `#${section.id}`, label: section.title }))} />}
    >
      {sections.map((section) => (
        <InfoSection key={section.id} id={section.id} title={section.title}>
          <p>{section.text}</p>
        </InfoSection>
      ))}
      <InfoSection id="contact" title={t('footer.contact')}>
        <p>{t('privacyPage.contactText')}</p>
        <p>
          <a href="mailto:hello@docuflow.app">hello@docuflow.app</a>
        </p>
      </InfoSection>
    </PageShell>
  )
}
