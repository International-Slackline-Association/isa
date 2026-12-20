import React, { useState } from 'react';

import { Button, TextField } from '@mui/material';

import { Text, messages } from 'i18n';

import { PopupDialog } from './PopupDialog';

const text = messages({
  cancel: { en: 'Cancel', es: 'Cancelar', fr: 'Annuler', pt: 'Cancelar' },
  confirm: { en: 'Confirm', es: 'Confirmar', fr: 'Confirmer', pt: 'Confirmar' },
});

interface ConfirmDialogProps {
  title: Text;
  description: Text;
  textBoxLabel: Text;
  confirmText?: Text;
  cancelText?: Text;
  onConfirm: (text: string) => void;
  onCancel?: () => void;
}

export const useTextBoxDialog = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [dialogProps, setDialogProps] = useState<ConfirmDialogProps | null>(null);

  const TextBoxDialog: React.FC = () => {
    const [answer, setAnswer] = useState('');
    const cancel = () => {
      setIsOpen(false);
      dialogProps?.onCancel?.();
    };

    return (
      <PopupDialog
        open={isOpen}
        onClose={cancel}
        width={480}
        title={dialogProps?.title}
        description={dialogProps?.description}
        onSubmit={(event) => {
          event.preventDefault();
          dialogProps?.onConfirm(answer);
          setIsOpen(false);
        }}
        actions={
          <>
            <Button variant="outlined" onClick={cancel}>
              {dialogProps?.cancelText || text.cancel}
            </Button>
            <Button type="submit" variant="contained" disabled={answer.length <= 5}>
              {dialogProps?.confirmText || text.confirm}
            </Button>
          </>
        }
      >
        <TextField
          autoFocus
          required
          name="text"
          label={dialogProps?.textBoxLabel}
          multiline
          minRows={3}
          fullWidth
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
        />
      </PopupDialog>
    );
  };

  const showTextBoxDialog = (props: ConfirmDialogProps) => {
    setDialogProps(props);
    setIsOpen(true);
  };

  return { TextBoxDialog, showTextBoxDialog };
};
