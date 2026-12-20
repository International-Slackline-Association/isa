import React, { ReactNode } from 'react';

import Button from '@mui/material/Button';
import {
  Alert,
  Box,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Stack,
  StandardTextFieldProps,
  TextField,
  Typography,
} from '@mui/material';

import { SlacklineRestrictionLevel, SlacklineType } from '@server/core/types';
import { S3ImageList, S3PhotoMeta } from 'app/components/ImageList';
import { useFormik } from 'formik';

import { LineDetailsForm } from './types';
import { FeatureNoun, useLeaveEditing } from 'app/components/FeatureFormLayout';
import { Text, messages } from 'i18n';

const text = messages({
  other: { en: 'Other', es: 'Otro', fr: 'Autre', pt: 'Outro' },
  highline: { en: 'Highline', es: 'Highline', fr: 'Highline', pt: 'Highline' },
  waterline: { en: 'Waterline', es: 'Waterline', fr: 'Waterline', pt: 'Waterline' },
  midline: { en: 'Midline', es: 'Midline', fr: 'Midline', pt: 'Midline' },
  longline: { en: 'Longline', es: 'Longline', fr: 'Longline', pt: 'Longline' },
  rodeoline: { en: 'Rodeoline', es: 'Rodeoline', fr: 'Rodeoline', pt: 'Rodeoline' },
  trickline: { en: 'Trickline', es: 'Trickline', fr: 'Trickline', pt: 'Trickline' },
  parkline: { en: 'Parkline', es: 'Parkline', fr: 'Parkline', pt: 'Parkline' },
  indoor: { en: 'Indoor', es: 'Interior', fr: 'Intérieur', pt: 'Indoor' },
  restrictionNone: { en: 'None', es: 'Sin restricción', fr: 'Aucune restriction', pt: 'Sem restrição' },
  restrictionPartial: {
    en: 'Partially Restricted',
    es: 'Restricción parcial',
    fr: 'Restriction partielle',
    pt: 'Restrição parcial',
  },
  restrictionFull: {
    en: 'Fully Restricted',
    es: 'Restricción total',
    fr: 'Restriction totale',
    pt: 'Restrição total',
  },
  addLine: { en: 'Add a line', es: 'Agregar una línea', fr: 'Ajouter une ligne', pt: 'Adicionar uma linha' },
  editLine: { en: 'Edit line', es: 'Editar línea', fr: 'Modifier la ligne', pt: 'Editar linha' },
  specs: { en: 'Specs', es: 'Características', fr: 'Caractéristiques', pt: 'Especificações' },
  type: { en: 'Type', es: 'Tipo', fr: 'Type', pt: 'Tipo' },
  length: { en: 'Length (meters)', es: 'Longitud (metros)', fr: 'Longueur (mètres)', pt: 'Comprimento (metros)' },
  height: { en: 'Height (meters)', es: 'Altura (metros)', fr: 'Hauteur (mètres)', pt: 'Altura (metros)' },
  measured: {
    en: 'Accurately measured',
    es: 'Medida con precisión',
    fr: 'Mesurée avec précision',
    pt: 'Medida com precisão',
  },
  details: { en: 'Details', es: 'Detalles', fr: 'Détails', pt: 'Detalhes' },
  name: { en: 'Name of the line', es: 'Nombre de la línea', fr: 'Nom de la ligne', pt: 'Nome da linha' },
  description: { en: 'Description', es: 'Descripción', fr: 'Description', pt: 'Descrição' },
  anchors: { en: 'Anchors', es: 'Anclajes', fr: 'Ancrages', pt: 'Ancoragens' },
  gear: { en: 'Gear', es: 'Material', fr: 'Matériel', pt: 'Equipamento' },
  access: { en: 'Access', es: 'Acceso', fr: 'Accès', pt: 'Acesso' },
  contact: { en: 'Contact', es: 'Contacto', fr: 'Contact', pt: 'Contato' },
  extra: {
    en: 'Additional details',
    es: 'Detalles adicionales',
    fr: 'Informations complémentaires',
    pt: 'Detalhes adicionais',
  },
  restrictionHint: {
    en: 'Access restriction warnings will be displayed to viewers to prevent further problems with access. "Partial" restriction warnings need to be taken seriously, defined procedures need to be followed, "Full" restriction means the line is either illegal or can not be rigged anymore.',
    es: 'Las advertencias de restricción de acceso se muestran a quienes vean la línea para evitar más problemas de acceso. Las advertencias de restricción "parcial" deben tomarse en serio y hay que seguir los procedimientos definidos; la restricción "total" significa que la línea es ilegal o ya no se puede montar.',
    fr: "Les avertissements de restriction d'accès sont affichés aux visiteurs pour éviter d'autres problèmes d'accès. Une restriction « partielle » doit être prise au sérieux et les procédures définies doivent être suivies ; une restriction « totale » signifie que la ligne est illégale ou ne peut plus être installée.",
    pt: 'Os avisos de restrição de acesso são mostrados a quem visualiza, para evitar mais problemas de acesso. Avisos de restrição "parcial" devem ser levados a sério e os procedimentos definidos devem ser seguidos; restrição "total" significa que a linha é ilegal ou não pode mais ser montada.',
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
  anchorPhotosHint: {
    en: 'Upload your anchor photos to document your line. Max 5 photos. All the photos are publicly viewable.',
    es: 'Sube fotos de los anclajes para documentar tu línea. Máximo 5 fotos. Todas las fotos son públicas.',
    fr: "Ajoutez des photos des ancrages pour documenter votre ligne. 5 photos maximum. Toutes les photos sont visibles publiquement.",
    pt: 'Envie fotos das ancoragens para documentar sua linha. Máximo de 5 fotos. Todas as fotos ficam públicas.',
  },
  anchorPhotos: { en: 'Anchor photos', es: 'Fotos de los anclajes', fr: 'Photos des ancrages', pt: 'Fotos das ancoragens' },
  linePhotosHint: {
    en: 'Upload your line photos. Max 3 images. All the photos are publicly viewable.',
    es: 'Sube fotos de tu línea. Máximo 3 imágenes. Todas las fotos son públicas.',
    fr: 'Ajoutez des photos de votre ligne. 3 images maximum. Toutes les photos sont visibles publiquement.',
    pt: 'Envie fotos da sua linha. Máximo de 3 imagens. Todas as fotos ficam públicas.',
  },
  linePhotos: { en: 'Line photos', es: 'Fotos de la línea', fr: 'Photos de la ligne', pt: 'Fotos da linha' },
  save: { en: 'Save', es: 'Guardar', fr: 'Enregistrer', pt: 'Salvar' },
  cancel: { en: 'Cancel', es: 'Cancelar', fr: 'Annuler', pt: 'Cancelar' },
});

const lineTypes: { value: SlacklineType; label: Text }[] = [
  { value: 'other', label: text.other },
  { value: 'highline', label: text.highline },
  { value: 'waterline', label: text.waterline },
  { value: 'midline', label: text.midline },
  { value: 'longline', label: text.longline },
  { value: 'rodeoline', label: text.rodeoline },
  { value: 'trickline', label: text.trickline },
  { value: 'parkline', label: text.parkline },
  { value: 'indoor', label: text.indoor },
];

export const restrictionSelectOptions: {
  value: SlacklineRestrictionLevel;
  label: Text;
}[] = [
  { value: 'none', label: text.restrictionNone },
  { value: 'partial', label: text.restrictionPartial },
  { value: 'full', label: text.restrictionFull },
];
interface Props {
  // Whether the drawing on the map differs from the saved or empty one.
  mapChanged?: boolean;
  initialValues?: LineDetailsForm;
  mapErrors?: string[];
  onSubmit: (values: LineDetailsForm) => void;
  disableSubmit?: boolean;
  isSubmitting?: boolean;
  onLengthChange?: (length?: number) => void;
}

const cleanValues = (values: LineDetailsForm): LineDetailsForm => {
  return {
    ...values,
    length: values.length || undefined, // avoid empty string
    height: values.height || undefined,
  };
};

export const LineEditCard = (props: Props) => {
  const isCreateMode = !props.initialValues;

  const [images, setImages] = React.useState<S3PhotoMeta[]>(props.initialValues?.images ?? []);
  const [anchorImages, setAnchorImages] = React.useState<S3PhotoMeta[]>(
    props.initialValues?.anchorImages ?? [],
  );

  const onImagesChanged = (photos: S3PhotoMeta[]) => {
    setImages(photos);
  };

  const onAnchorImagesChanged = (photos: S3PhotoMeta[]) => {
    setAnchorImages(photos);
  };

  // const validationSchema = z.object({});
  const formik = useFormik<LineDetailsForm>({
    initialValues: props.initialValues ?? {
      isMeasured: false,
      type: 'other',
      restrictionLevel: 'none',
    },
    // validationSchema: toFormikValidationSchema(validationSchema),
    // validateOnChange: true,
    onSubmit: (values) => {
      const allValues = {
        ...values,
        images: images,
        anchorImages: anchorImages,
      };
      props.onSubmit(cleanValues(allValues));
    },
  });

  React.useEffect(() => {
    const length = Number(formik.values.length);
    props.onLengthChange?.(length > 0 ? length : undefined);
  }, [formik.values.length]);

  return (
    <Box component="form" onSubmit={formik.handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.paper' }}>
      <Box sx={{ px: 2, pt: 2, pb: 1.25 }}>
        <Typography variant="h4" component="h1">{isCreateMode ? text.addLine : text.editLine}</Typography>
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
            <EditingTextFieldHeader>{text.specs}</EditingTextFieldHeader>

            <EditingTextField formik={formik} select field="type" label={text.type} required>
              {lineTypes.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </EditingTextField>

            <EditingTextField
              formik={formik}
              field="length"
              label={text.length}
              type="number"
            />

            <EditingTextField
              formik={formik}
              field="height"
              label={text.height}
              type="number"
            />

            <FormControlLabel
              control={<Checkbox />}
              label={text.measured}
              checked={formik.values.isMeasured}
              name="isMeasured"
              onChange={formik.handleChange}
            />

            <EditingTextFieldHeader>{text.details}</EditingTextFieldHeader>

            <EditingTextField formik={formik} field={'name'} label={text.name} />
            <EditingTextField
              formik={formik}
              field={'description'}
              label={text.description}
              multiline
            />
            <EditingTextField
              formik={formik}
              field={'anchorsInfo'}
              label={text.anchors}
              multiline
            />
            <EditingTextField
              formik={formik}
              field={'gearInfo'}
              label={text.gear}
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

            <EditingTextFieldHeader subHeader={text.anchorPhotosHint}>
              {text.anchorPhotos}
            </EditingTextFieldHeader>

            <S3ImageList
              photos={props.initialValues?.anchorImages}
              onPhotosChanged={onAnchorImagesChanged}
              maxPhotoCount={5}
              htmlId="anchor-images"
              disableCoverPhoto
            />

            <EditingTextFieldHeader subHeader={text.linePhotosHint}>
              {text.linePhotos}
            </EditingTextFieldHeader>

            <S3ImageList
              photos={props.initialValues?.images}
              onPhotosChanged={onImagesChanged}
              maxPhotoCount={3}
              htmlId="line-images"
            />

          </Stack>
        </>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', px: 2, py: 1.25, borderTop: (t) => `1px solid ${t.palette.divider}` }}>
        <CancelEditButton
          noun="line"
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

export const CancelEditButton = (props: { hasChanges: boolean; isCreateMode: boolean; noun: FeatureNoun }) => {
  const { ConfirmDialog, requestLeave } = useLeaveEditing(props);
  return (
    <>
      <ConfirmDialog />
      <Button variant="outlined" onClick={requestLeave}>
        {text.cancel}
      </Button>
    </>
  );
};

export const EditingTextFieldHeader = (props: { children: ReactNode; subHeader?: Text }) => {
  const { children, subHeader } = props;

  return (
    <Box sx={{ pt: 1.5 }}>
      <Typography variant="h6" component="h2">
        {children}
      </Typography>
      {subHeader && (
        <Typography variant="caption" component="p" sx={{ color: 'text.secondary', mt: 0.25 }}>
          {subHeader}
        </Typography>
      )}
    </Box>
  );
};

interface EditingTextFieldProps extends StandardTextFieldProps {
  formik: any;
  field: keyof LineDetailsForm;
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
