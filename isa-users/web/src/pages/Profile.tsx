import { ChangeEvent, FormEvent, ReactNode, useEffect, useRef, useState } from 'react';

import { uploadData } from 'aws-amplify/storage';
import { countries } from 'countries-list';

import { User, put } from '../api';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icons';
import { Spinner } from '../components/Spinner';
import { showError, showSuccess } from '../components/Toast';
import { Text, isLocale, locale, localeNames, locales, messages } from '../i18n';

const text = messages({
  male: { en: 'Male', es: 'Masculino', fr: 'Homme', pt: 'Masculino' },
  female: { en: 'Female', es: 'Femenino', fr: 'Femme', pt: 'Feminino' },
  other: {
    en: 'Non-Binary/Other',
    es: 'No binario/Otro',
    fr: 'Non binaire/Autre',
    pt: 'Não binário/Outro',
  },
  required: { en: 'Required', es: 'Obligatorio', fr: 'Obligatoire', pt: 'Obrigatório' },
  invalidPhone: {
    en: 'Invalid phone number',
    es: 'Número de teléfono no válido',
    fr: 'Numéro de téléphone invalide',
    pt: 'Número de telefone inválido',
  },
  saved: { en: 'Saved', es: 'Guardado', fr: 'Enregistré', pt: 'Salvo' },
  memberSince: {
    en: (date: string) => `Member since ${date}`,
    es: (date: string) => `Miembro desde ${date}`,
    fr: (date: string) => `Membre depuis ${date}`,
    pt: (date: string) => `Membro desde ${date}`,
  },
  aboutYou: { en: 'About you', es: 'Sobre ti', fr: 'À propos de vous', pt: 'Sobre você' },
  name: { en: 'Name', es: 'Nombre', fr: 'Prénom', pt: 'Nome' },
  surname: { en: 'Surname', es: 'Apellido', fr: 'Nom', pt: 'Sobrenome' },
  gender: { en: 'Gender', es: 'Género', fr: 'Genre', pt: 'Gênero' },
  birthDate: {
    en: 'Birth date',
    es: 'Fecha de nacimiento',
    fr: 'Date de naissance',
    pt: 'Data de nascimento',
  },
  reach: {
    en: 'How to reach you',
    es: 'Cómo contactarte',
    fr: 'Comment vous joindre',
    pt: 'Como falar com você',
  },
  email: { en: 'Email', es: 'Email', fr: 'E-mail', pt: 'E-mail' },
  phone: {
    en: 'Phone, with country code',
    es: 'Teléfono, con prefijo del país',
    fr: 'Téléphone, avec indicatif du pays',
    pt: 'Telefone, com código do país',
  },
  where: { en: 'Where you are', es: 'Dónde estás', fr: 'Où vous êtes', pt: 'Onde você está' },
  city: { en: 'City', es: 'Ciudad', fr: 'Ville', pt: 'Cidade' },
  language: { en: 'Language', es: 'Idioma', fr: 'Langue', pt: 'Idioma' },
  country: { en: 'Country', es: 'País', fr: 'Pays', pt: 'País' },
  unsaved: {
    en: 'Unsaved changes',
    es: 'Cambios sin guardar',
    fr: 'Modifications non enregistrées',
    pt: 'Alterações não salvas',
  },
  discard: { en: 'Discard', es: 'Descartar', fr: 'Annuler', pt: 'Descartar' },
  save: { en: 'Save', es: 'Guardar', fr: 'Enregistrer', pt: 'Salvar' },
  allowedTypes: {
    en: (types: string) => `Allowed image types are: ${types}`,
    es: (types: string) => `Tipos de imagen permitidos: ${types}`,
    fr: (types: string) => `Types d'image autorisés : ${types}`,
    pt: (types: string) => `Tipos de imagem permitidos: ${types}`,
  },
  uploadFailed: {
    en: 'Uploading failed for unknown reason: Try with a smaller image file please',
    es: 'La subida falló por un motivo desconocido. Prueba con una imagen más pequeña.',
    fr: 'Le téléversement a échoué pour une raison inconnue. Essayez avec une image plus petite.',
    pt: 'O envio falhou por um motivo desconhecido. Tente com uma imagem menor.',
  },
  picture: {
    en: 'Profile picture',
    es: 'Foto de perfil',
    fr: 'Photo de profil',
    pt: 'Foto de perfil',
  },
  upload: {
    en: 'Upload a photo',
    es: 'Subir una foto',
    fr: 'Téléverser une photo',
    pt: 'Enviar uma foto',
  },
  remove: { en: 'Remove photo', es: 'Quitar foto', fr: 'Supprimer la photo', pt: 'Remover foto' },
});


const phoneRegExp = /^$|^(\+\d{1,2}\s?)?1?-?\.?\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/;

const regionNames = new Intl.DisplayNames(locale, { type: 'region' });
const languageNames = new Intl.DisplayNames(locale, { type: 'language' });
const countryList = Object.entries(countries)
  .map(([code, value]) => ({ code, name: regionNames.of(code) ?? value.name }))
  .sort((a, b) => a.name.localeCompare(b.name, locale));

const genders = [
  { label: text.male, value: 'm' },
  { label: text.female, value: 'f' },
  { label: text.other, value: 'o' },
];

type Form = Record<
  | 'name'
  | 'surname'
  | 'gender'
  | 'birthDate'
  | 'phoneNumber'
  | 'city'
  | 'country'
  | 'language',
  string
>;

function validate(form: Form) {
  const v = Object.fromEntries(Object.entries(form).map(([k, value]) => [k, value.trim()])) as Form;
  if (!v.name) return { field: 'name', message: text.required } as const;
  if (!v.surname) return { field: 'surname', message: text.required } as const;
  if (!['m', 'f', 'o'].includes(v.gender))
    return { field: 'gender', message: text.required } as const;
  if (!phoneRegExp.test(v.phoneNumber))
    return { field: 'phoneNumber', message: text.invalidPhone } as const;
  return {
    data: {
      name: v.name,
      surname: v.surname,
      gender: v.gender,
      birthDate: v.birthDate || undefined,
      phoneNumber: v.phoneNumber,
      city: v.city,
      country: v.country || undefined,
      language: v.language || undefined,
    },
  };
}

const formOf = (user: User): Form => ({
  name: user.name ?? '',
  surname: user.surname ?? '',
  gender: user.gender ?? '',
  birthDate: user.birthDate ?? '',
  phoneNumber: user.phoneNumber ?? '',
  city: user.city ?? '',
  country: user.country ?? '',
  language: user.language ?? '',
});

export function Profile({ user, refetchUser }: { user: User; refetchUser: () => void }) {
  const [saved, setSaved] = useState<Form>(() => formOf(user));
  const [form, setForm] = useState<Form>(saved);
  const [error, setError] = useState<{ field: keyof Form; message: Text }>();
  const [isSaving, setIsSaving] = useState(false);
  const isDirty = (Object.keys(form) as (keyof Form)[]).some((k) => form[k] !== saved[k]);

  const set = (field: keyof Form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));
  const errorFor = (field: keyof Form) => (error?.field === field ? error.message : undefined);

  const discard = () => {
    setForm(saved);
    setError(undefined);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const result = validate(form);
    if (!('data' in result)) {
      setError(result);
      return;
    }
    setError(undefined);
    setIsSaving(true);
    try {
      await put('user/details', result.data);
      showSuccess(text.saved);
      setSaved(form);
      refetchUser();
    } catch {
      // put shows the error
    } finally {
      setIsSaving(false);
    }
  };

  const memberSince = user.createdDateTime
    ? new Date(user.createdDateTime).toLocaleDateString(locale, { year: 'numeric', month: 'long' })
    : undefined;

  return (
    <section className="card">
      <div className="profile-head">
        <PictureMenu user={user} refetchUser={refetchUser} />
        <div className="profile-head-text">
          <h1>
            {user.name} {user.surname}
          </h1>
          {memberSince && <p className="caption">{text.memberSince(memberSince)}</p>}
        </div>
      </div>
      <form noValidate autoComplete="off" onSubmit={submit}>
        <p className="section-title">{text.aboutYou}</p>
        <div className="form-grid">
          <Field label={text.name} required error={errorFor('name')}>
            <input value={form.name} onChange={set('name')} />
          </Field>
          <Field label={text.surname} required error={errorFor('surname')}>
            <input value={form.surname} onChange={set('surname')} />
          </Field>
          <Field label={text.gender} required error={errorFor('gender')}>
            <select value={form.gender} onChange={set('gender')}>
              <option value="" disabled />
              {genders.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label={text.birthDate}>
            <input type="date" value={form.birthDate} onChange={set('birthDate')} />
          </Field>
          <Field label={text.language}>
            <select value={form.language} onChange={set('language')}>
              <option value="" disabled />
              {locales.map((l) => (
                <option key={l} value={l}>
                  {localeNames[l]}
                </option>
              ))}
              {form.language && !isLocale(form.language) && (
                <option value={form.language}>{languageNames.of(form.language)}</option>
              )}
            </select>
          </Field>
        </div>
        <p className="section-title">{text.reach}</p>
        <div className="form-grid">
          <Field label={text.email}>
            <input value={user.email} disabled />
          </Field>
          <Field label={text.phone} error={errorFor('phoneNumber')}>
            <input
              type="tel"
              value={form.phoneNumber}
              placeholder="+1 (555) 555-5555"
              onChange={set('phoneNumber')}
            />
          </Field>
        </div>
        <p className="section-title">{text.where}</p>
        <div className="form-grid">
          <Field label={text.city}>
            <input value={form.city} onChange={set('city')} />
          </Field>
          <Field label={text.country}>
            <select value={form.country} onChange={set('country')}>
              <option value="" />
              {countryList.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {isDirty && (
          <div className="save-bar" role="status">
            {text.unsaved}
            <button type="button" className="button small" onClick={discard} disabled={isSaving}>
              {text.discard}
            </button>
            <button type="submit" className="button primary small" disabled={isSaving}>
              {isSaving && <Spinner size={16} />}
              {text.save}
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

function Field(props: { label: Text; required?: boolean; error?: Text; children: ReactNode }) {
  return (
    <label className={`field ${props.error ? 'has-error' : ''}`}>
      <span className="field-label">
        {props.label}
        {props.required && <em> *</em>}
      </span>
      {props.children}
      {props.error && <span className="field-error">{props.error}</span>}
    </label>
  );
}

// No HEIC: without it in `accept`, iOS converts photos to JPEG; the server cannot read HEIC.
const allowedFileTypes = ['image/jpg', 'image/png', 'image/jpeg', 'image/webp'];

function PictureMenu({ user, refetchUser }: { user: User; refetchUser: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const closeOutside = (e: Event) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    return () => document.removeEventListener('pointerdown', closeOutside);
  }, [menuOpen]);

  const updatePicture = async (processingBucketKey: string | null) => {
    setIsUpdating(true);
    try {
      await put('user/profilePicture', { processingBucketKey });
      showSuccess(text.saved);
      refetchUser();
    } catch {
      // put shows the error
    } finally {
      setIsUpdating(false);
    }
  };

  const onFileChosen = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    setMenuOpen(false);
    if (!file) return;
    if (!allowedFileTypes.includes(file.type)) {
      showError(text.allowedTypes(allowedFileTypes.join(', ')));
      return;
    }
    const ext = file.type.split('/')[1];
    const randomId = Math.random().toString(36).substring(2, 8);
    const path = `public/isa-users/${user.userId}/${randomId}.${ext}`;
    setIsUpdating(true);
    try {
      await uploadData({ path, data: file, options: { contentType: file.type } }).result;
    } catch (error) {
      console.error(error);
      setIsUpdating(false);
      showError(text.uploadFailed);
      return;
    }
    await updatePicture(path);
  };

  return (
    <div className="menu-anchor" ref={menuRef}>
      <button
        className="avatar-button"
        onClick={() => setMenuOpen((open) => !open)}
        aria-haspopup="true"
        aria-expanded={menuOpen}
        aria-label={text.picture}
        disabled={isUpdating}
      >
        {isUpdating ? (
          <span className="avatar large">
            <Spinner size={28} />
          </span>
        ) : (
          <Avatar user={user} large />
        )}
        <span className="avatar-badge">
          <Icon name="camera" size={14} />
        </span>
      </button>
      {menuOpen && (
        <ul className="menu">
          <li>
            <label>
              <Icon name="image" size={18} />
              {text.upload}
              <input type="file" accept={allowedFileTypes.join(', ')} onChange={onFileChosen} hidden />
            </label>
          </li>
          {user.profilePictureS3Key && (
            <li>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  updatePicture(null);
                }}
              >
                <Icon name="delete" size={18} />
                {text.remove}
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
