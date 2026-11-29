import { ChangeEvent, FormEvent, ReactNode, useEffect, useRef, useState } from 'react';

import { uploadData } from 'aws-amplify/storage';
import { countries } from 'countries-list';

import { User, put } from '../api';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icons';
import { Spinner } from '../components/Spinner';
import { showError, showSuccess } from '../components/Toast';

const phoneRegExp = /^$|^(\+\d{1,2}\s?)?1?-?\.?\s?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}$/;

const countryList = Object.entries(countries)
  .map(([code, value]) => ({ code, name: value.name }))
  .sort((a, b) => a.name.localeCompare(b.name));

const genders = [
  { label: 'Male', value: 'm' },
  { label: 'Female', value: 'f' },
  { label: 'Non-Binary/Other', value: 'o' },
];

type Form = Record<
  | 'name'
  | 'surname'
  | 'gender'
  | 'birthDate'
  | 'phoneNumber'
  | 'city'
  | 'country',
  string
>;

function validate(form: Form) {
  const v = Object.fromEntries(Object.entries(form).map(([k, value]) => [k, value.trim()])) as Form;
  if (!v.name) return { field: 'name', message: 'Required' } as const;
  if (!v.surname) return { field: 'surname', message: 'Required' } as const;
  if (!['m', 'f', 'o'].includes(v.gender)) return { field: 'gender', message: 'Required' } as const;
  if (!phoneRegExp.test(v.phoneNumber))
    return { field: 'phoneNumber', message: 'Invalid phone number' } as const;
  return {
    data: {
      name: v.name,
      surname: v.surname,
      gender: v.gender,
      birthDate: v.birthDate || undefined,
      phoneNumber: v.phoneNumber,
      city: v.city,
      country: v.country || undefined,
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
});

export function Profile({ user, refetchUser }: { user: User; refetchUser: () => void }) {
  const [saved, setSaved] = useState<Form>(() => formOf(user));
  const [form, setForm] = useState<Form>(saved);
  const [error, setError] = useState<{ field: keyof Form; message: string }>();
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
      showSuccess('Saved');
      setSaved(form);
      refetchUser();
    } catch {
      // put shows the error
    } finally {
      setIsSaving(false);
    }
  };

  const memberSince = user.createdDateTime
    ? new Date(user.createdDateTime).toLocaleDateString(undefined, { year: 'numeric', month: 'long' })
    : undefined;

  return (
    <section className="card">
      <div className="profile-head">
        <PictureMenu user={user} refetchUser={refetchUser} />
        <div className="profile-head-text">
          <h1>
            {user.name} {user.surname}
          </h1>
          {memberSince && <p className="caption">Member since {memberSince}</p>}
        </div>
      </div>
      <form noValidate autoComplete="off" onSubmit={submit}>
        <p className="section-title">About you</p>
        <div className="form-grid">
          <Field label="Name" required error={errorFor('name')}>
            <input value={form.name} onChange={set('name')} />
          </Field>
          <Field label="Surname" required error={errorFor('surname')}>
            <input value={form.surname} onChange={set('surname')} />
          </Field>
          <Field label="Gender" required error={errorFor('gender')}>
            <select value={form.gender} onChange={set('gender')}>
              <option value="" disabled />
              {genders.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Birth date">
            <input type="date" value={form.birthDate} onChange={set('birthDate')} />
          </Field>
        </div>
        <p className="section-title">How to reach you</p>
        <div className="form-grid">
          <Field label="Email">
            <input value={user.email} disabled />
          </Field>
          <Field label="Phone, with country code" error={errorFor('phoneNumber')}>
            <input
              type="tel"
              value={form.phoneNumber}
              placeholder="+1 (555) 555-5555"
              onChange={set('phoneNumber')}
            />
          </Field>
        </div>
        <p className="section-title">Where you are</p>
        <div className="form-grid">
          <Field label="City">
            <input value={form.city} onChange={set('city')} />
          </Field>
          <Field label="Country">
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
            Unsaved changes
            <button type="button" className="button small" onClick={discard} disabled={isSaving}>
              Discard
            </button>
            <button type="submit" className="button primary small" disabled={isSaving}>
              {isSaving && <Spinner size={16} />}
              Save
            </button>
          </div>
        )}
      </form>
    </section>
  );
}

function Field(props: { label: string; required?: boolean; error?: string; children: ReactNode }) {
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
      showSuccess('Saved');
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
      showError(`Allowed image types are: ${allowedFileTypes.join(', ')}`);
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
      showError('Uploading failed for unknown reason: Try with a smaller image file please');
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
        aria-label="Profile picture"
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
              Upload a photo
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
                Remove photo
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
