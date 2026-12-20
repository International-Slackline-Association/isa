import { useState } from 'react';

import instructorMark from '../isa-brand/logos/certifications/instructor-filled-color.svg';
import judgeMark from '../isa-brand/logos/certifications/judge-filled-color.svg';
import riggerMark from '../isa-brand/logos/certifications/rigger-filled-color.svg';

import { CertificatesResponse, put, useFetch } from '../api';
import { Icon } from '../components/Icons';
import { Spinner } from '../components/Spinner';
import { locale, messages } from '../i18n';

const text = messages({
  title: {
    en: 'Your certificates',
    es: 'Tus certificados',
    fr: 'Vos certificats',
    pt: 'Seus certificados',
  },
  intro: {
    en: 'Pick a language to get the PDF. Not all certificates are available as PDF yet; missing a language?',
    es: 'Elige un idioma para obtener el PDF. Todavía no todos los certificados están disponibles en PDF. ¿Te falta un idioma?',
    fr: "Choisissez une langue pour obtenir le PDF. Tous les certificats ne sont pas encore disponibles en PDF. Une langue manque ?",
    pt: 'Escolha um idioma para obter o PDF. Nem todos os certificados estão disponíveis em PDF ainda. Falta um idioma?',
  },
  tellUs: { en: 'Tell us', es: 'Avísanos', fr: 'Dites-le-nous', pt: 'Avise-nos' },
  loadFailed: {
    en: 'Your certificates could not be loaded.',
    es: 'No se pudieron cargar tus certificados.',
    fr: "Vos certificats n'ont pas pu être chargés.",
    pt: 'Não foi possível carregar seus certificados.',
  },
  empty: {
    en: 'Certificates from ISA courses and awards show up here.',
    es: 'Aquí aparecen los certificados de cursos y premios de la ISA.',
    fr: 'Les certificats des cours et distinctions ISA apparaissent ici.',
    pt: 'Os certificados de cursos e prêmios da ISA aparecem aqui.',
  },
  making: {
    en: 'Making the PDF…',
    es: 'Creando el PDF…',
    fr: 'Création du PDF…',
    pt: 'Gerando o PDF…',
  },
  open: { en: 'Open PDF', es: 'Abrir PDF', fr: 'Ouvrir le PDF', pt: 'Abrir PDF' },
  noPdf: {
    en: 'No PDF yet',
    es: 'Aún sin PDF',
    fr: 'Pas encore de PDF',
    pt: 'Ainda sem PDF',
  },
  mailSubject: {
    en: 'Certificates',
    es: 'Certificados',
    fr: 'Certificats',
    pt: 'Certificados',
  },
});

const languageNames = new Intl.DisplayNames(locale, { type: 'language' });

// isa-brand has marks only for these certifications.
const marks: Record<string, string> = {
  instructor: instructorMark,
  rigger: riggerMark,
  judge: judgeMark,
};

export function Certificates() {
  const { data, isFetching } = useFetch<CertificatesResponse>('certificate/all');
  const [generatingId, setGeneratingId] = useState<string>();
  const [generated, setGenerated] = useState<{ certificateId: string; pdfUrl: string }>();

  const generate = async (certificateType: string, certificateId: string, language: string) => {
    setGeneratingId(certificateId);
    try {
      setGenerated(
        await put<{ certificateId: string; pdfUrl: string }>('certificate/generate', {
          certificateType,
          certificateId,
          language,
        }),
      );
    } catch {
      // put shows the error
    } finally {
      setGeneratingId(undefined);
    }
  };

  return (
    <section className="card">
      <h1>{text.title}</h1>
      <p className="caption" style={{ marginTop: 4 }}>
        {text.intro}{' '}
        <a
          href={`mailto:account@slacklineinternational.org?subject=${encodeURIComponent(text.mailSubject)}`}
        >
          {text.tellUs}
        </a>
      </p>
      {isFetching ? (
        <div className="empty">
          <Spinner size={32} />
        </div>
      ) : !data ? (
        <p className="empty">{text.loadFailed}</p>
      ) : data.certificates.length === 0 ? (
        <p className="empty">{text.empty}</p>
      ) : (
        <div className="certificates">
          {data.certificates.map((certificate) => {
            const languages = data.certificateLanguages[certificate.certificateType] ?? [];
            const mark = marks[certificate.certificateType];
            return (
              <div className="certificate" key={certificate.certId}>
                <div className="certificate-text">
                  <p className="certificate-title">{certificate.title}</p>
                  {mark && <img className="certificate-mark" alt="" src={mark} />}
                </div>
                {generatingId === certificate.certId ? (
                  <div className="languages">
                    <span className="caption">{text.making}</span>
                    <Spinner size={20} />
                  </div>
                ) : generated?.certificateId === certificate.certId ? (
                  <a
                    className="button primary small"
                    href={generated.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Icon name="openInNew" size={16} />
                    {text.open}
                  </a>
                ) : languages.length === 0 ? (
                  <span className="caption">{text.noPdf}</span>
                ) : (
                  <div className="languages">
                    {languages.map((language) => (
                      <button
                        key={language}
                        className="button white small"
                        disabled={generatingId !== undefined}
                        onClick={() =>
                          generate(certificate.certificateType, certificate.certId, language)
                        }
                      >
                        {languageNames.of(language)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
