import { useState } from 'react';

import CheckIcon from '@mui/icons-material/Check';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import LanguageIcon from '@mui/icons-material/Language';
import { ButtonBase, ListItemIcon, ListItemText, Menu, MenuItem } from '@mui/material';

import { chooseLocale, locale, localeNames, locales, messages } from 'i18n';
import { radius, ui } from 'styles/theme/ui';

const text = messages({
  language: { en: 'Language', es: 'Idioma', fr: 'Langue', pt: 'Idioma' },
});

export const LanguageSelect = () => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <ButtonBase
        aria-label={text.language}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        onClick={(e) => setAnchor(e.currentTarget)}
        sx={{
          gap: 0.5,
          px: 1,
          py: 0.25,
          borderRadius: radius.pill,
          bgcolor: ui.onBlueFill,
          color: 'text.primary',
          fontSize: 12.5,
          fontWeight: 500,
          '&:hover': { bgcolor: ui.onBlueFillHover },
        }}
      >
        <LanguageIcon sx={{ fontSize: 15 }} />
        {locale.toUpperCase()}
        <ExpandMoreIcon sx={{ fontSize: 15 }} />
      </ButtonBase>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        transformOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {locales.map((l) => (
          <MenuItem
            key={l}
            selected={l === locale}
            onClick={() => {
              setAnchor(null);
              if (l !== locale) chooseLocale(l);
            }}
          >
            <ListItemIcon>{l === locale && <CheckIcon fontSize="small" />}</ListItemIcon>
            <ListItemText>{localeNames[l]}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
};
