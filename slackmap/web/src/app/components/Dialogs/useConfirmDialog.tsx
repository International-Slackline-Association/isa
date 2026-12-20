import React, { useState } from 'react';

import Button from '@mui/material/Button';

import { Text, messages } from 'i18n';

import { PopupDialog } from './PopupDialog';

const text = messages({
  cancel: { en: 'Cancel', es: 'Cancelar', fr: 'Annuler', pt: 'Cancelar' },
  confirm: { en: 'Confirm', es: 'Confirmar', fr: 'Confirmer', pt: 'Confirmar' },
});

interface Props {
  title: Text;
  description: Text;
  confirmText?: Text;
  cancelText?: Text;
  destructive?: boolean;
  onConfirm: () => void;
}

export const useConfirmDialog = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [dialogProps, setDialogProps] = useState<Props | null>(null);

  const ConfirmDialog: React.FC = () => (
    <PopupDialog
      open={isOpen}
      onClose={() => setIsOpen(false)}
      title={dialogProps?.title}
      description={dialogProps?.description}
      actions={
        <>
          <Button variant="outlined" onClick={() => setIsOpen(false)}>
            {dialogProps?.cancelText || text.cancel}
          </Button>
          <Button
            variant="contained"
            color={dialogProps?.destructive ? 'error' : 'primary'}
            onClick={() => {
              setIsOpen(false);
              dialogProps?.onConfirm();
            }}
          >
            {dialogProps?.confirmText || text.confirm}
          </Button>
        </>
      }
    />
  );

  const showConfirmDialog = (props: Props) => {
    setDialogProps(props);
    setIsOpen(true);
  };

  return { ConfirmDialog, showConfirmDialog };
};
