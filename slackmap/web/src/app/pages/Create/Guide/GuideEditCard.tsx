import React from 'react';

import Button from '@mui/material/Button';
import {
  Alert,
  Box,
  MenuItem,
  Stack,
  StandardTextFieldProps,
  TextField,
  Typography,
} from '@mui/material';

import { GuideType } from '@server/core/types';
import { S3ImageList, S3PhotoMeta } from 'app/components/ImageList';
import { useFormik } from 'formik';

import { CancelEditButton, EditingTextFieldHeader } from '../Line/LineEditCard';
import { GuideDetailsForm } from './types';
import { Text, messages } from 'i18n';

const text = messages({
  other: { en: 'Other', es: 'Otro', fr: 'Autre', pt: 'Outro' },
  parkingLot: { en: 'Parking Lot', es: 'Estacionamiento', fr: 'Parking', pt: 'Estacionamento' },
  accessPath: { en: 'Access Path', es: 'Camino de acceso', fr: "Chemin d'accès", pt: 'Trilha de acesso' },
  campingSpot: { en: 'Camping Spot', es: 'Zona de acampada', fr: 'Lieu de bivouac', pt: 'Área de acampamento' },
  riggingPath: { en: 'Rigging Path', es: 'Camino de montaje', fr: "Chemin d'installation", pt: 'Trilha de montagem' },
  information: { en: 'Information', es: 'Información', fr: 'Information', pt: 'Informação' },
  addGuide: {
    en: 'Add an access guide',
    es: 'Agregar una guía de acceso',
    fr: "Ajouter un guide d'accès",
    pt: 'Adicionar um guia de acesso',
  },
  editGuide: {
    en: 'Edit access guide',
    es: 'Editar guía de acceso',
    fr: "Modifier le guide d'accès",
    pt: 'Editar guia de acesso',
  },
  intro: {
    en: 'Access guides are used to provide extra visual information for the viewers. You can draw anything that can be helpful for the given area, such like parking lots, campings spots, hiking paths etc..',
    es: 'Las guías de acceso dan información visual extra a quienes vean el mapa. Puedes dibujar todo lo que sea útil para la zona: estacionamientos, zonas de acampada, senderos, etc.',
    fr: "Les guides d'accès donnent des informations visuelles supplémentaires aux visiteurs. Vous pouvez dessiner tout ce qui peut être utile pour la zone : parkings, lieux de bivouac, sentiers, etc.",
    pt: 'Os guias de acesso dão informações visuais extras para quem vê o mapa. Você pode desenhar tudo o que for útil para a área: estacionamentos, áreas de acampamento, trilhas etc.',
  },
  details: { en: 'Details', es: 'Detalles', fr: 'Détails', pt: 'Detalhes' },
  type: { en: 'Type', es: 'Tipo', fr: 'Type', pt: 'Tipo' },
  description: { en: 'Description', es: 'Descripción', fr: 'Description', pt: 'Descrição' },
  photosHint: {
    en: 'Upload your photos for better exprience. Max 2 photos. All the photos are publicly viewable.',
    es: 'Sube tus fotos para una mejor experiencia. Máximo 2 fotos. Todas las fotos son públicas.',
    fr: 'Ajoutez vos photos pour une meilleure expérience. 2 photos maximum. Toutes les photos sont visibles publiquement.',
    pt: 'Envie suas fotos para uma experiência melhor. Máximo de 2 fotos. Todas as fotos ficam públicas.',
  },
  photos: { en: 'Photos', es: 'Fotos', fr: 'Photos', pt: 'Fotos' },
  save: { en: 'Save', es: 'Guardar', fr: 'Enregistrer', pt: 'Salvar' },
});

const guideTypes: { value: GuideType; label: Text }[] = [
  { value: 'other', label: text.other },
  { value: 'parkingLot', label: text.parkingLot },
  { value: 'accessPath', label: text.accessPath },
  { value: 'campingSpot', label: text.campingSpot },
  { value: 'riggingPath', label: text.riggingPath },
  { value: 'information', label: text.information },
];

interface Props {
  // Whether the drawing on the map differs from the saved or empty one.
  mapChanged?: boolean;
  initialValues?: GuideDetailsForm;
  mapErrors?: string[];
  onSubmit: (values: GuideDetailsForm) => void;
  disableSubmit?: boolean;
  isSubmitting?: boolean;
}

const cleanValues = (values: GuideDetailsForm): GuideDetailsForm => {
  return {
    ...values, // Nothing needed
  };
};

export const GuideEditCard = (props: Props) => {
  const isCreateMode = !props.initialValues;

  const [images, setImages] = React.useState<S3PhotoMeta[]>(props.initialValues?.images ?? []);

  const onPhotosChanged = (photos: S3PhotoMeta[]) => {
    setImages(photos);
  };

  // const validationSchema = z.object({});
  const formik = useFormik<GuideDetailsForm>({
    initialValues: props.initialValues ?? {
      type: 'other',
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
            <Typography variant="h4" component="h1">
              {isCreateMode ? text.addGuide : text.editGuide}
            </Typography>
          </>
      </Box>
      <Stack spacing={1.5} sx={{ flex: 1, overflowY: 'auto', px: 2, pb: 2, scrollbarWidth: 'thin' }}>
        {isCreateMode && (
          <Typography variant="caption">
            {text.intro}
          </Typography>
        )}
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

            <EditingTextField formik={formik} select field="type" label={text.type} required>
              {guideTypes.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </EditingTextField>

            <EditingTextField
              formik={formik}
              field={'description'}
              label={text.description}
              multiline
            />

            <EditingTextFieldHeader subHeader={text.photosHint}>
              {text.photos}
            </EditingTextFieldHeader>

            <S3ImageList
              photos={props.initialValues?.images}
              onPhotosChanged={onPhotosChanged}
              maxPhotoCount={2}
            />

          </Stack>
        </>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', px: 2, py: 1.25, borderTop: (t) => `1px solid ${t.palette.divider}` }}>
        <CancelEditButton
          noun="guide"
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
  field: keyof GuideDetailsForm;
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
