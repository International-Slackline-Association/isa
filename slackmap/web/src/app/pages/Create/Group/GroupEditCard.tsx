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

import { isaMemberTypeLabel } from 'app/pages/Communities/GroupsManifestText';
import { FormikProps, useFormik } from 'formik';

import { CancelEditButton, EditingTextFieldHeader } from '../Line/LineEditCard';
import { GroupDetailsForm, groupLinkFields } from './types';
import { cleanGroupValues, validateGroupValues } from './validations';
import { messages } from 'i18n';

const text = messages({
  addGroup: {
    en: 'Add a slackline group',
    es: 'Agregar un grupo de slackline',
    fr: 'Ajouter un groupe de slackline',
    pt: 'Adicionar um grupo de slackline',
  },
  editGroup: {
    en: 'Edit slackline group',
    es: 'Editar grupo de slackline',
    fr: 'Modifier le groupe de slackline',
    pt: 'Editar grupo de slackline',
  },
  details: { en: 'Details', es: 'Detalles', fr: 'Détails', pt: 'Detalhes' },
  name: { en: 'Name of the group', es: 'Nombre del grupo', fr: 'Nom du groupe', pt: 'Nome do grupo' },
  contactHint: {
    en: 'Everything here is public. At least one is needed.',
    es: 'Todo lo de aquí es público. Se necesita al menos uno.',
    fr: 'Tout ce qui est ici est public. Au moins un est nécessaire.',
    pt: 'Tudo aqui é público. É preciso pelo menos um.',
  },
  contact: { en: 'Contact', es: 'Contacto', fr: 'Contact', pt: 'Contato' },
  email: { en: 'Email', es: 'Email', fr: 'E-mail', pt: 'E-mail' },
  membershipHint: {
    en: 'Only ISA sets this. A recognized group is edited by ISA only.',
    es: 'Solo la ISA define esto. Un grupo reconocido solo lo edita la ISA.',
    fr: "Seule l'ISA définit ceci. Un groupe reconnu n'est modifié que par l'ISA.",
    pt: 'Só a ISA define isto. Um grupo reconhecido só é editado pela ISA.',
  },
  isaMembership: { en: 'ISA Membership', es: 'Membresía ISA', fr: 'Adhésion ISA', pt: 'Filiação à ISA' },
  membership: { en: 'Membership', es: 'Membresía', fr: 'Adhésion', pt: 'Filiação' },
  notMember: { en: 'Not a member', es: 'No es miembro', fr: 'Non membre', pt: 'Não é membro' },
  membershipLink: {
    en: 'Membership info link',
    es: 'Enlace de información de membresía',
    fr: "Lien d'information sur l'adhésion",
    pt: 'Link de informações da filiação',
  },
  save: { en: 'Save', es: 'Guardar', fr: 'Enregistrer', pt: 'Salvar' },
});

interface Props {
  // Whether the drawing on the map differs from the saved or empty one.
  mapChanged?: boolean;
  initialValues?: GroupDetailsForm;
  mapErrors?: string[];
  onSubmit: (values: ReturnType<typeof cleanGroupValues>) => void;
  disableSubmit?: boolean;
  isSubmitting?: boolean;
  canManageMembership?: boolean;
}

const memberTypes = ['active', 'observer', 'associate', 'partner'] as const;

export const GroupEditCard = (props: Props) => {
  const isCreateMode = !props.initialValues;

  const formik = useFormik<GroupDetailsForm>({
    initialValues: props.initialValues ?? { name: '' },
    validate: validateGroupValues,
    onSubmit: (values) => props.onSubmit(cleanGroupValues(values)),
  });

  return (
    <Box component="form" onSubmit={formik.handleSubmit} sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: 'background.paper' }}>
      <Box sx={{ px: 2, pt: 2, pb: 1.25 }}>
        <Typography variant="h4" component="h1">
            {isCreateMode ? text.addGroup : text.editGroup}
          </Typography>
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
            <EditingTextField formik={formik} field={'name'} label={text.name} required />

            <EditingTextFieldHeader subHeader={text.contactHint}>
              {text.contact}
            </EditingTextFieldHeader>
            <EditingTextField formik={formik} field={'email'} label={text.email} />
            {groupLinkFields.map(({ field, label }) => (
              <EditingTextField key={field} formik={formik} field={field} label={label} />
            ))}

            {props.canManageMembership && (
              <>
                <EditingTextFieldHeader subHeader={text.membershipHint}>
                  {text.isaMembership}
                </EditingTextFieldHeader>
                <EditingTextField formik={formik} select field="isaMemberType" label={text.membership}>
                  <MenuItem value={''}>{text.notMember}</MenuItem>
                  {memberTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {isaMemberTypeLabel(type)}
                    </MenuItem>
                  ))}
                </EditingTextField>
                {formik.values.isaMemberType && (
                  <EditingTextField
                    formik={formik}
                    field={'isaMemberInfoUrl'}
                    label={text.membershipLink}
                  />
                )}
              </>
            )}

          </Stack>
        </>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end', px: 2, py: 1.25, borderTop: (t) => `1px solid ${t.palette.divider}` }}>
        <CancelEditButton
          noun="group"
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
  formik: FormikProps<GroupDetailsForm>;
  field: keyof GroupDetailsForm;
}
const EditingTextField = (props: EditingTextFieldProps) => {
  const { formik, field, ...rest } = props;
  return (
    <TextField
      fullWidth
      name={field}
      value={formik.values[field] ?? ''}
      onChange={formik.handleChange}
      onBlur={formik.handleBlur}
      error={formik.touched[field] && Boolean(formik.errors[field])}
      helperText={formik.touched[field] && formik.errors[field]}
      autoComplete="off"
      {...rest}
    />
  );
};
