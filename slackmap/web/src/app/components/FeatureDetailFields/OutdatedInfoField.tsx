import { Alert, Box } from '@mui/material';

import { messages } from 'i18n';

const text = messages({
  outdated: {
    en: 'Last updated more than 2 years ago. The information might be outdated.',
    es: 'Actualizado por última vez hace más de 2 años. La información puede estar desactualizada.',
    fr: 'Dernière mise à jour il y a plus de 2 ans. Les informations sont peut-être dépassées.',
    pt: 'Atualizado pela última vez há mais de 2 anos. As informações podem estar desatualizadas.',
  },
});

interface Props {
  updatedDate: string;
}

export const OutdatedInfoField = (props: Props) => {
  const now = new Date();
  const daysAgo = new Date(now.getTime());
  daysAgo.setDate(now.getDate() - 730);

  if (!props.updatedDate || new Date(props.updatedDate) > daysAgo) {
    return null;
  }

  return (
    <Box>
      <Alert severity={'warning'}>
        {text.outdated}
      </Alert>
    </Box>
  );
};
