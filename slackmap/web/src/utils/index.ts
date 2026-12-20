import { appActions } from 'app/slices/app';
import { imagesBaseUrl } from 'app/api/constants';
import { Text } from 'i18n';

export function showSuccessNotification(message: Text) {
  return appActions.updateSnackbarNotification({
    message: message,
    severity: 'success',
  });
}

export function showErrorNotification(message: Text) {
  return appActions.updateSnackbarNotification({
    message: message,
    severity: 'error',
  });
}

export function showWarningNotification(message: Text) {
  return appActions.updateSnackbarNotification({
    message: message,
    severity: 'warning',
  });
}

export function showInfoNotification(message: Text, duration?: number) {
  return appActions.updateSnackbarNotification({
    message: message,
    severity: 'info',
    duration,
  });
}

export const imageUrlFromS3Key = (s3Key?: string) => {
  if (!s3Key) {
    return undefined;
  }
  return `${imagesBaseUrl}/${s3Key}`;
};

export const trimString = (str?: string, maxLength?: number) => {
  if (!str) {
    return '';
  }
  if (!maxLength) {
    return str;
  }
  if (str.length <= maxLength) {
    return str;
  }
  return `${str.substring(0, maxLength)}...`;
};
