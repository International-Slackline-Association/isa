import { useState } from 'react';
import { Carousel } from 'app/components/Carousel';

import LandscapeIcon from '@mui/icons-material/Landscape';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { Dialog, IconButton, ImageList, ImageListItem, Paper, Typography } from '@mui/material';

import { messages } from 'i18n';
import { imageUrlFromS3Key } from 'utils';
import { useCarouselIndex } from 'utils/hooks/useCarouselIndex';

import { FeatureDetailFieldLayout } from './DetailFieldLayout';

const text = messages({
  anchorPhotos: { en: 'Anchor photos', es: 'Fotos de los anclajes', fr: 'Photos des ancrages', pt: 'Fotos das ancoragens' },
  photos: { en: 'Photos', es: 'Fotos', fr: 'Photos', pt: 'Fotos' },
  noAnchorPhotos: {
    en: 'No anchor photos yet. They help others a lot: add some by editing.',
    es: 'Aún no hay fotos de los anclajes. Ayudan mucho a los demás: agrega algunas editando.',
    fr: "Pas encore de photos des ancrages. Elles aident beaucoup les autres : ajoutez-en en modifiant.",
    pt: 'Ainda não há fotos das ancoragens. Elas ajudam muito os outros: adicione algumas editando.',
  },
  noPhotos: {
    en: 'No photos yet. Be the first: add some by editing.',
    es: 'Aún no hay fotos. Sé el primero: agrega algunas editando.',
    fr: 'Pas encore de photos. Soyez le premier : ajoutez-en en modifiant.',
    pt: 'Ainda não há fotos. Seja o primeiro: adicione algumas editando.',
  },
  openInNewTab: {
    en: 'Open in new tab',
    es: 'Abrir en una pestaña nueva',
    fr: 'Ouvrir dans un nouvel onglet',
    pt: 'Abrir em nova aba',
  },
});

interface Props {
  type?: 'anchor-images' | 'media';
  images?: {
    s3Key: string;
  }[];
}
export const FeatureMediaField = (props: Props) => {
  const images = props.images?.filter((i) => i.s3Key).map((i) => imageUrlFromS3Key(i.s3Key)) || [];
  const { carouselIndex, setCarouselIndex } = useCarouselIndex(props.images?.length ?? 0);

  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const title = props.type === 'anchor-images' ? text.anchorPhotos : text.photos;
  const noDataMessage =
    props.type === 'anchor-images'
      ? text.noAnchorPhotos
      : text.noPhotos;
  return (
    <FeatureDetailFieldLayout icon={<LandscapeIcon />} header={title}>
      <Dialog
        open={isDialogOpen}
        onClose={() => {
          setIsDialogOpen(false);
        }}
        sx={{
          '& .MuiDialog-paper': {
            maxWidth: 'unset',
            width: 'unset',
            height: 'unset',
            maxHeight: 'unset',
            p: 1,
            borderRadius: '16px',
          },
        }}
      >
        <Carousel
          index={carouselIndex}
          onChange={setCarouselIndex}
          sx={{
            width: '80vw',
            maxHeight: { xs: '80vh', lg: 'unset' },
            height: { xs: 'unset', lg: '80vh' },
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
          }}
        >
          {images.map((url, i) => (
            <Paper
              key={i}
              sx={{
                maxHeight: { xs: '80vh', lg: 'unset' },
                height: { xs: 'unset', lg: '80vh' },
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                position: 'relative',
              }}
            >
              <IconButton
                aria-label={text.openInNewTab}
                component="a"
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                sx={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  backgroundColor: 'rgba(255, 255, 255, 0.94)',
                  color: 'text.primary',
                  '&:hover': { backgroundColor: '#fff' },
                }}
              >
                <OpenInNewIcon />
              </IconButton>
              <img
                style={{
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                }}
                src={url}
                alt={''}
                loading="lazy"
              />
            </Paper>
          ))}
        </Carousel>
      </Dialog>
      {images.length === 0 ? (
        <Typography variant="body2" sx={{ color: (t) => t.palette.text.secondary }}>
          {noDataMessage}
        </Typography>
      ) : (
        <ImageList variant="standard" cols={3} gap={8}>
          {images.map((image, index) => (
            <ImageListItem
              key={index}
              sx={{ cursor: 'pointer', '& img': { borderRadius: '10px' } }}
              onClick={() => {
                setCarouselIndex(index);
                setIsDialogOpen(true);
              }}
            >
              <img src={image} alt={''} loading="lazy" />
            </ImageListItem>
          ))}
        </ImageList>
      )}
    </FeatureDetailFieldLayout>
  );
};
