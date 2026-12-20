import { useState } from 'react';
import { useSelector } from 'react-redux';

import { Button, Checkbox, FormControlLabel, Link, Typography } from '@mui/material';

import { meApi } from 'app/api/me-api';
import { PopupDialog } from 'app/components/Dialogs/PopupDialog';
import { selectIsUserSignedIn } from 'app/slices/app/selectors';
import { messages } from 'i18n';

const text = messages({
  title: {
    en: 'Your contributions to SlackMap',
    es: 'Tus contribuciones a SlackMap',
    fr: 'Vos contributions à SlackMap',
    pt: 'Suas contribuições para o SlackMap',
  },
  notNow: { en: 'Not now', es: 'Ahora no', fr: 'Pas maintenant', pt: 'Agora não' },
  accept: { en: 'Accept', es: 'Aceptar', fr: 'Accepter', pt: 'Aceitar' },
  body: {
    en: "SlackMap's data is free for slackliners, not for apps that copy it. So that ISA can stop them, you let ISA use what you add (lines, spots, guides, photos, texts) and act against copies. It stays yours: use it anywhere, delete it here anytime. Only add texts and photos you made yourself or may share.",
    es: 'Los datos de SlackMap son gratis para los slackliners, no para las apps que los copian. Para que la ISA pueda detenerlas, le permites usar lo que agregas (líneas, spots, guías, fotos, textos) y actuar contra las copias. Sigue siendo tuyo: úsalo donde quieras y bórralo aquí cuando quieras. Agrega solo textos y fotos que hayas hecho tú o que puedas compartir.',
    fr: "Les données de SlackMap sont gratuites pour les slackliners, pas pour les applis qui les copient. Pour que l'ISA puisse les arrêter, vous lui permettez d'utiliser ce que vous ajoutez (lignes, spots, guides, photos, textes) et d'agir contre les copies. Cela reste à vous : utilisez-le partout, supprimez-le ici à tout moment. N'ajoutez que des textes et photos que vous avez faits vous-même ou que vous pouvez partager.",
    pt: 'Os dados do SlackMap são grátis para slackliners, não para apps que os copiam. Para que a ISA possa impedi-los, você permite que a ISA use o que você adiciona (linhas, spots, guias, fotos, textos) e aja contra cópias. Continua sendo seu: use onde quiser e apague aqui quando quiser. Adicione apenas textos e fotos que você mesmo fez ou que pode compartilhar.',
  },
  iAccept: { en: 'I accept the ', es: 'Acepto el ', fr: "J'accepte l'", pt: 'Aceito o ' },
  agreement: {
    en: 'contributor agreement',
    es: 'acuerdo de colaborador',
    fr: 'accord de contribution',
    pt: 'acordo de colaborador',
  },
});

// Writes to the map are refused until it is accepted.
export const ContributorAgreementDialog = () => {
  const isSignedIn = useSelector(selectIsUserSignedIn);
  const { data } = meApi.useGetContributorAgreementQuery(undefined, { skip: !isSignedIn });
  const [accept, { isLoading }] = meApi.useAcceptContributorAgreementMutation();
  const [checked, setChecked] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  const open = Boolean(isSignedIn && data && !data.accepted && !dismissed);

  return (
    <PopupDialog
      open={open}
      onClose={() => setDismissed(true)}
      width={440}
      title={text.title}
      actions={
        <>
          <Button variant="outlined" onClick={() => setDismissed(true)}>
            {text.notNow}
          </Button>
          <Button variant="contained" disabled={!checked || isLoading || !data} onClick={() => data && accept(data.version)}>
            {text.accept}
          </Button>
        </>
      }
    >
      <Typography variant="body2" sx={{ color: 'text.secondary' }}>
        {text.body}
      </Typography>
      <FormControlLabel
        control={<Checkbox checked={checked} onChange={(e) => setChecked(e.target.checked)} />}
        label={
          <Typography variant="body2">
            {text.iAccept}
            <Link href="/terms#contributor-agreement" target="_blank">
              {text.agreement}
            </Link>
          </Typography>
        }
      />
    </PopupDialog>
  );
};
