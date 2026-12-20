import CallIcon from '@mui/icons-material/Call';
import MailIcon from '@mui/icons-material/Mail';
import { Button, IconButton, Typography } from '@mui/material';

import { contactApi } from 'app/api/contact-api';
import { messages } from 'i18n';

import { useTextBoxDialog } from '../Dialogs/useTextBoxDialog';
import { FeatureDetailFieldLayout } from './DetailFieldLayout';

const text = messages({
  contactTitle: {
    en: 'Contact User (Email)',
    es: 'Contactar al usuario (email)',
    fr: "Contacter l'utilisateur (e-mail)",
    pt: 'Contatar o usuário (e-mail)',
  },
  contactDescription: {
    en: 'You can send a message to the user here and they will receive it as an Email. Don`t forget to include your contact information. Spam messages and the user will be blocked!',
    es: 'Aquí puedes enviar un mensaje al usuario y lo recibirá por email. No olvides incluir tus datos de contacto. ¡Los mensajes de spam y su autor serán bloqueados!',
    fr: "Vous pouvez envoyer ici un message à l'utilisateur, qui le recevra par e-mail. N'oubliez pas d'indiquer vos coordonnées. Les messages de spam et leur auteur seront bloqués !",
    pt: 'Aqui você pode enviar uma mensagem ao usuário, que a receberá por e-mail. Não esqueça de incluir seus dados de contato. Mensagens de spam e seu autor serão bloqueados!',
  },
  message: { en: 'Message', es: 'Mensaje', fr: 'Message', pt: 'Mensagem' },
  send: { en: 'Send', es: 'Enviar', fr: 'Envoyer', pt: 'Enviar' },
  contact: { en: 'Contact', es: 'Contacto', fr: 'Contact', pt: 'Contato' },
  contactUser: { en: 'Contact', es: 'Contactar', fr: 'Contacter', pt: 'Contatar' },
  noContact: {
    en: 'User has not provided any contact information!',
    es: 'El usuario no ha dado ningún dato de contacto.',
    fr: "L'utilisateur n'a indiqué aucune coordonnée.",
    pt: 'O usuário não informou nenhum dado de contato.',
  },
});

interface Props {
  content?: string;
  contactUserId: string;
  feature: { id: string; type: 'line' | 'spot' };
}

export const ContactUserButton = (props: {
  contactUserId: string;
  // The server sends to the email in this feature's contact info, or else to its creator.
  feature?: { id: string; type: 'line' | 'spot' };
  noText?: boolean;
}) => {
  const { TextBoxDialog, showTextBoxDialog } = useTextBoxDialog();
  const [sendContactMessage] = contactApi.useSendUserMessageMutation();

  if (!props.contactUserId || props.contactUserId === 'unknown') {
    return null;
  }

  const onClick = () => {
    showTextBoxDialog({
      title: text.contactTitle,
      description: text.contactDescription,
      textBoxLabel: text.message,
      confirmText: text.send,
      onConfirm: (message) => {
        sendContactMessage({
          recipient: props.feature
            ? { type: 'featureContact', featureId: props.feature.id, featureType: props.feature.type }
            : { type: 'userId', userId: props.contactUserId },
          message,
          context_url: window.location.href,
        });
      },
    });
  };

  return (
    <>
      <TextBoxDialog />
      {props.noText ? (
        <IconButton size="small" color="primary" onClick={onClick}>
          <MailIcon sx={{ fontSize: '1rem' }} />
        </IconButton>
      ) : (
        <Button
          startIcon={<MailIcon />}
          size="small"
          color="primary"
          sx={{ alignSelf: 'flex-start' }}
          onClick={onClick}
        >
          {text.contactUser}
        </Button>
      )}
    </>
  );
};

export const FeatureContactField = (props: Props) => {
  return (
    <FeatureDetailFieldLayout icon={<CallIcon fontSize="small" />} header={text.contact}>
      {props.content && props.content.length > 0 ? (
        <Typography variant="body2" sx={{ color: (t) => t.palette.text.secondary }}>
          {props.content}
        </Typography>
      ) : (
        <Typography variant="body2" sx={{ color: (t) => t.palette.text.secondary }}>
          {text.noContact}
        </Typography>
      )}
      <ContactUserButton contactUserId={props.contactUserId} feature={props.feature} />
    </FeatureDetailFieldLayout>
  );
};
