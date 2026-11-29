import { useTranslation } from 'react-i18next'
import { PageShell, InfoSection, InfoLinks } from '../components/layout/PageShell'

export default function SecurityPage() {
  const { t } = useTranslation()
  const sections = [
    { id: 'architecture', title: t('securityPage.principleTitle'), text: t('securityPage.principleText') },
    { id: 'validation', title: t('securityPage.validationTitle'), text: t('securityPage.validationText') },
    { id: 'memory', title: t('securityPage.memoryTitle'), text: t('securityPage.memoryText') },
    { id: 'transport', title: t('securityPage.transportTitle'), text: t('securityPage.transportText') },
    { id: 'encryption', title: t('securityPage.encryptionTitle'), text: t('securityPage.encryptionText') },
    { id: 'report', title: t('securityPage.reportTitle'), text: t('securityPage.reportText') },
  ]

  return (
    <PageShell
      eyebrow={t('securityPage.eyebrow')}
      title={t('securityPage.title')}
      intro={t('securityPage.intro')}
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
