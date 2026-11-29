import { useTranslation } from 'react-i18next'
import { PageShell, InfoSection, InfoLinks } from '../components/layout/PageShell'

export default function PrivacyPage() {
  const { t } = useTranslation()
  const sections = [
    { id: 'local', title: t('privacyPage.localTitle'), text: t('privacyPage.localText') },
    { id: 'no-server', title: t('privacyPage.noServerTitle'), text: t('privacyPage.noServerText') },
    { id: 'cookies', title: t('privacyPage.storageTitle'), text: t('privacyPage.storageText') },
    { id: 'analytics', title: t('privacyPage.analyticsTitle'), text: t('privacyPage.analyticsText') },
    { id: 'pwa', title: t('privacyPage.pwaTitle'), text: t('privacyPage.pwaText') },
    { id: 'choices', title: t('privacyPage.choicesTitle'), text: t('privacyPage.choicesText') },
    { id: 'contact', title: t('privacyPage.contactTitle'), text: t('privacyPage.contactText') },
  ]

  return (
    <PageShell
      eyebrow={t('privacyPage.eyebrow')}
      title={t('privacyPage.title')}
      intro={t('privacyPage.intro')}
      updated={t('privacyPage.updated')}
      aside={<InfoLinks links={sections.map((section) => ({ to: `#${section.id}`, label: section.title }))} />}
    >
      {sections.map((section) => (
        <InfoSection key={section.id} id={section.id} title={section.title}>
          <p>{section.text}</p>
        </InfoSection>
      ))}
    </PageShell>
  )
}
