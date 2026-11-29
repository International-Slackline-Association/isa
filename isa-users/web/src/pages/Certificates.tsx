import { useState } from 'react';

import instructorMark from '../isa-brand/logos/certifications/instructor-filled-color.svg';
import judgeMark from '../isa-brand/logos/certifications/judge-filled-color.svg';
import riggerMark from '../isa-brand/logos/certifications/rigger-filled-color.svg';

import { CertificatesResponse, put, useFetch } from '../api';
import { Icon } from '../components/Icons';
import { Spinner } from '../components/Spinner';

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
      <h1>Your certificates</h1>
      <p className="caption" style={{ marginTop: 4 }}>
        Pick a language to get the PDF. Not all certificates are available as PDF yet; missing a
        language?{' '}
        <a href="mailto:account@slacklineinternational.org?subject=Certificates">Tell us</a>.
      </p>
      {isFetching ? (
        <div className="empty">
          <Spinner size={32} />
        </div>
      ) : !data ? (
        <p className="empty">Your certificates could not be loaded.</p>
      ) : data.certificates.length === 0 ? (
        <p className="empty">Certificates from ISA courses and awards show up here.</p>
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
                    <span className="caption">Making the PDF…</span>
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
                    Open PDF
                  </a>
                ) : languages.length === 0 ? (
                  <span className="caption">No PDF yet</span>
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
                        {language}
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
