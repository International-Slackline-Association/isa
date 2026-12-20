import React from 'react';

import Button from '@mui/material/Button';
import {
  Alert,
  Box,
  Chip,
  MenuItem,
  Stack,
  StandardTextFieldProps,
  TextField,
  Typography,
} from '@mui/material';

import { S3ImageList, S3PhotoMeta } from 'app/components/ImageList';
import { useFormik } from 'formik';

import { CancelEditButton, EditingTextFieldHeader, restrictionSelectOptions } from '../Line/LineEditCard';
import { spotTypeOptions } from 'utils/spotTypes';

import { SpotDetailsForm } from './types';
import { messages } from 'i18n';

const text = messages({
  addSpot: { en: 'Add a spot', es: 'Agregar un spot', fr: 'Ajouter un spot', pt: 'Adicionar um spot' },
  editSpot: { en: 'Edit spot', es: 'Editar spot', fr: 'Modifier le spot', pt: 'Editar spot' },
  details: { en: 'Details', es: 'Detalles', fr: 'Détails', pt: 'Detalhes' },
  name: { en: 'Name of the spot', es: 'Nombre del spot', fr: 'Nom du spot', pt: 'Nome do spot' },
  pickAll: {
    en: 'Pick all that apply.',
    es: 'Elige todos los que correspondan.',
    fr: "Choisissez tous ceux qui s'appliquent.",
    pt: 'Escolha todos os que se aplicam.',
  },
  spotType: { en: 'Spot type', es: 'Tipo de spot', fr: 'Type de spot', pt: 'Tipo de spot' },
  description: { en: 'Description', es: 'Descripción', fr: 'Description', pt: 'Descrição' },
  access: { en: 'Access', es: 'Acceso', fr: 'Accès', pt: 'Acesso' },
  contact: { en: 'Contact', es: 'Contacto', fr: 'Contact', pt: 'Contato' },
  extra: {
    en: 'Additional details',
    es: 'Detalles adicionales',
    fr: 'Informations complémentaires',
    pt: 'Detalhes adicionais',
  },
  restrictionHint: {
    en: 'Access restriction warnings will be displayed to viewers to prevent further problems with access. "Partial" restriction warnings need to be taken seriously, defined procedures need to be followed, "Full" restriction means the spot is either illegal or can not be rigged anymore.',
    es: 'Las advertencias de restricción de acceso se muestran a quienes vean el spot para evitar más problemas de acceso. Las advertencias de restricción "parcial" deben tomarse en serio y hay que seguir los procedimientos definidos; la restricción "total" significa que el spot es ilegal o que ya no se puede montar en él.',
    fr: "Les avertissements de restriction d'accès sont affichés aux visiteurs pour éviter d'autres problèmes d'accès. Une restriction « partielle » doit être prise au sérieux et les procédures définies doivent être suivies ; une restriction « totale » signifie que le spot est illégal ou qu'on ne peut plus y installer de ligne.",
    pt: 'Os avisos de restrição de acesso são mostrados a quem visualiza, para evitar mais problemas de acesso. Avisos de restrição "parcial" devem ser levados a sério e os procedimentos definidos devem ser seguidos; restrição "total" significa que o spot é ilegal ou não pode mais ser usado para montar.',
  },
  restriction: { en: 'Restriction', es: 'Restricción', fr: 'Restriction', pt: 'Restrição' },
  restrictionLevel: {
    en: 'Restriction level',
    es: 'Nivel de restricción',
    fr: 'Niveau de restriction',
    pt: 'Nível de restrição',
  },
  restrictionDetails: {
    en: 'Restriction details',
    es: 'Detalles de la restricción',
    fr: 'Détails de la restriction',
    pt: 'Detalhes da restrição',
  },
  restrictionPlaceholder: {
    en: "Don't forget to add your contact info for people to reach you",
    es: 'No olvides agregar tu contacto para que puedan comunicarse contigo',
    fr: "N'oubliez pas d'ajouter vos coordonnées pour que l'on puisse vous joindre",
    pt: 'Não esqueça de adicionar seu contato para que as pessoas possam falar com você',
  },
  photosHint: {
    en: 'Upload your photos for better experience. Max 3 photos. All the photos are publicly viewable.',
    es: 'Sube tus fotos para una mejor experiencia. Máximo 3 fotos. Todas las fotos son públicas.',
    fr: 'Ajoutez vos photos pour une meilleure expérience. 3 photos maximum. Toutes les photos sont visibles publiquement.',
    pt: 'Envie suas fotos para uma experiência melhor. Máximo de 3 fotos. Todas as fotos ficam públicas.',
  },
  photos: { en: 'Photos', es: 'Fotos', fr: 'Photos', pt: 'Fotos' },
  save: { en: 'Save', es: 'Guardar', fr: 'Enregistrer', pt: 'Salvar' },
});

interface Props {
  // Whether the drawing on the map differs from the saved or empty one.
  mapChanged?: boolean;
  initialValues?: SpotDetailsForm;
  mapErrors?: string[];
  onSubmit: (values: SpotDetailsForm) => void;
  disableSubmit?: boolean;
  isSubmitting?: boolean;
}

const cleanValues = (values: SpotDetailsForm): SpotDetailsForm => {
  return {
    ...values, // Nothing needed
  };
};

export const SpotEditCard = (props: Props) => {
  const isCreateMode = !props.initialValues;

  const [images, setImages] = React.useState<S3PhotoMeta[]>(props.initialValues?.images ?? []);

  const onPhotosChanged = (photos: S3PhotoMeta[]) => {
    setImages(photos);
  };

  // const validationSchema = z.object({});
  const formik = useFormik<SpotDetailsForm>({
    initialValues: props.initialValues ?? {
      restrictionLevel: 'none',
    },
    // validationSchema: toFormikValidationSchema(validationSchema),
    // validateOnChange: true,
    onSubmit: (values) => {
      const allValues = { ...values, images: images };
      props.onSubmit(cleanValues(allValues));
    },
  });

  return (
    <Box component="form" onSubmit={formik.handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.paper' }}>
      <Box sx={{ px: 2, pt: 2, pb: 1.25 }}>
        <>
            <Typography variant="h4" component="h1">{isCreateMode ? text.addSpot : text.editSpot}</Typography>
          </>
      </Box>
      <Stack spacing={1.5} sx={{ flex: 1, overflowY: 'auto', px: 2, pb: 2, scrollbarWidth: 'thin' }}>
        <Stack spacing={1}>
          {props.mapErrors?.map((e) => (
            <Alert key={e} severity="error">
              {e}
            </Alert>
          ))}
        </Stack>
        <>
          <Stack spacing={1}>
            <EditingTextFieldHeader>{text.details}</EditingTextFieldHeader>

            <EditingTextField formik={formik} field={'name'} label={text.name} />
            <EditingTextFieldHeader subHeader={text.pickAll}>
              {text.spotType}
            </EditingTextFieldHeader>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1 }}>
              {spotTypeOptions.map((option) => {
                const types = formik.values.types ?? [];
                const selected = types.includes(option.value);
                return (
                  <Chip
                    key={option.value}
                    label={option.label}
                    color={selected ? 'primary' : 'default'}
                    variant={selected ? 'filled' : 'outlined'}
                    onClick={() =>
                      formik.setFieldValue(
                        'types',
                        selected ? types.filter((t) => t !== option.value) : [...types, option.value],
                      )
                    }
                  />
                );
              })}
            </Stack>

            <EditingTextField
              formik={formik}
              field={'description'}
              label={text.description}
              multiline
            />
            <EditingTextField
              formik={formik}
              field={'accessInfo'}
              label={text.access}
              multiline
            />
            <EditingTextField
              formik={formik}
              field={'contactInfo'}
              label={text.contact}
              multiline
            />
            <EditingTextField
              formik={formik}
              field={'extraInfo'}
              label={text.extra}
              multiline
            />

            <EditingTextFieldHeader subHeader={text.restrictionHint}>
              {text.restriction}
            </EditingTextFieldHeader>

            <EditingTextField
              formik={formik}
              select
              field="restrictionLevel"
              label={text.restrictionLevel}
              required
            >
              <MenuItem value={''}></MenuItem>
              {restrictionSelectOptions.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </EditingTextField>

            <EditingTextField
              formik={formik}
              field={'restrictionInfo'}
              label={text.restrictionDetails}
              multiline
              placeholder={text.restrictionPlaceholder}
            />

            <EditingTextFieldHeader subHeader={text.photosHint}>
              {text.photos}
            </EditingTextFieldHeader>

            <S3ImageList
              photos={props.initialValues?.images}
              onPhotosChanged={onPhotosChanged}
              maxPhotoCount={3}
            />

          </Stack>
        </>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', px: 2, py: 1.25, borderTop: (t) => `1px solid ${t.palette.divider}` }}>
        <CancelEditButton
          noun="spot"
          isCreateMode={isCreateMode}
          hasChanges={formik.dirty || Boolean(props.mapChanged)}
        />
        <Button variant="contained" type="submit" disabled={props.disableSubmit} loading={props.isSubmitting}>
          {text.save}
        </Button>
      </Stack>
    </Box>
  );
};

interface EditingTextFieldProps extends StandardTextFieldProps {
  formik: any;
  field: keyof SpotDetailsForm;
}
const EditingTextField = (props: EditingTextFieldProps) => {
  const { formik, field, ...rest } = props;

  return (
    <TextField
      fullWidth
      name={field}
      value={formik.values[field]}
      onChange={formik.handleChange}
      error={formik.touched[field] && Boolean(formik.errors[field])}
      helperText={formik.touched[field] && formik.errors[field]}
      autoComplete="off"
      {...rest}
    />
  );
};
