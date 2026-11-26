import React from 'react';
import { Avatar, Box, Dialog, DialogContent, DialogTitle, Stack, Typography, } from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import RadioButtonCheckedIcon from '@mui/icons-material/RadioButtonChecked';
import { useSettings } from '../../context/SettingsContext';
import { selectedPillBg } from '../../theme/theme';
export const LanguageDialog = ({ open, onClose }) => {
    const { locale, setLocale, t, themeMode } = useSettings();
    const options = [
        { code: 'ar', title: 'العربية', subtitle: 'Arabic (RTL)' },
        { code: 'en', title: 'English', subtitle: 'English (LTR)' },
    ];
    return (<Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>{t.selectLanguageTitle}</DialogTitle>
      <DialogContent sx={{ pb: 3 }}>
        <Stack spacing={1.5} sx={{ mt: 1 }}>
          {options.map((opt) => {
            const selected = locale === opt.code;
            return (<Box key={opt.code} onClick={() => {
                    setLocale(opt.code);
                    onClose();
                }} sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 2,
                    p: 1.75,
                    borderRadius: 3,
                    cursor: 'pointer',
                    bgcolor: selected ? 'primary.light' : 'background.default',
                    border: '1.5px solid',
                    borderColor: selected ? 'primary.main' : 'divider',
                    transition: 'all 0.18s ease',
                    '&:hover': {
                        borderColor: 'primary.main',
                    },
                }}>
                <Avatar sx={{
                    width: 36,
                    height: 36,
                    bgcolor: selected ? selectedPillBg(themeMode) : 'background.paper',
                    color: selected ? '#fff' : 'text.secondary',
                    border: '1px solid',
                    borderColor: selected ? selectedPillBg(themeMode) : 'divider',
                    fontSize: '0.9rem',
                    fontWeight: 700,
                }}>
                  {selected ? <CheckIcon fontSize="small"/> : opt.title[0]}
                </Avatar>
                <Box sx={{ flexGrow: 1 }}>
                  <Typography variant="subtitle1" fontWeight={700} color={selected ? 'primary.dark' : 'text.primary'}>
                    {opt.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {opt.subtitle}
                  </Typography>
                </Box>
                {selected && <RadioButtonCheckedIcon color="primary"/>}
              </Box>);
        })}
        </Stack>
      </DialogContent>
    </Dialog>);
};
