import { useState } from 'react';

import { Button, Stack } from '@mui/material';

import { Carousel } from 'app/components/Carousel';
import { PopupDialog } from 'app/components/Dialogs/PopupDialog';
import { Text, messages } from 'i18n';
import { useCarouselIndex } from 'utils/hooks/useCarouselIndex';

const text = messages({
  skip: { en: 'Skip', es: 'Omitir', fr: 'Passer', pt: 'Pular' },
  done: { en: 'Done', es: 'Listo', fr: 'Terminé', pt: 'Concluir' },
  next: { en: 'Next', es: 'Siguiente', fr: 'Suivant', pt: 'Próximo' },
});

interface Props {
  pages: React.JSX.Element[];
  onClose: () => void;
  closeText?: Text;
}

export const TutorialDialog = (props: Props) => {
  const [isOpen, setIsOpen] = useState(props.pages.length > 0);
  const { carouselIndex, setCarouselIndex, isOnLastIndex } = useCarouselIndex(props.pages.length);

  const close = () => {
    setIsOpen(false);
    props.onClose();
  };

  return (
    <PopupDialog open={isOpen} onClose={close} width={460}>
      <Carousel indicators cycleNavigation={false} swipe={false} index={carouselIndex} onChange={setCarouselIndex}>
        {props.pages}
      </Carousel>
      <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
        <Button onClick={close}>{text.skip}</Button>
        <Button variant="contained" onClick={() => (isOnLastIndex ? close() : setCarouselIndex(carouselIndex + 1))}>
          {isOnLastIndex ? props.closeText || text.done : text.next}
        </Button>
      </Stack>
    </PopupDialog>
  );
};
