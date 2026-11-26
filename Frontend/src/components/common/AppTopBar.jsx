import React from 'react';
import { AppBar, Box, IconButton, Toolbar, Typography } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
export const AppTopBar = ({ title, subtitle, showBack = false, onBack, onOpenDrawer, actions, showLogo = false, }) => {
    const navigate = useNavigate();
    const { isArabic, t } = useSettings();
    const handleBack = () => {
        if (onBack)
            onBack();
        else
            navigate(-1);
    };
    return (<AppBar position="sticky" elevation={0} className="no-print">
      <Toolbar sx={{ px: { xs: 1.5, sm: 2.5, lg: 3.5 }, minHeight: 64, gap: 1 }}>
        {showBack && (<IconButton edge="start" onClick={handleBack} aria-label={t.back}>
            {isArabic ? <ArrowForwardIcon /> : <ArrowBackIcon />}
          </IconButton>)}

        {onOpenDrawer && !showBack && (<IconButton edge="start" onClick={onOpenDrawer} aria-label={t.menu} sx={{ display: { xs: 'none', sm: 'inline-flex', lg: 'none' } }}>
            <MenuRoundedIcon />
          </IconButton>)}

        {showLogo && (<Box component="img" src="/assets/karary_logo_color.png" alt="Karary Logo" sx={{ width: 32, height: 32, objectFit: 'contain', flexShrink: 0 }}/>)}

        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
          <Typography variant="h6" noWrap sx={{
            fontWeight: 700,
            fontSize: { xs: '0.98rem', sm: '1.1rem' },
            lineHeight: 1.25,
        }}>
            {title}
          </Typography>
          {subtitle && (<Typography variant="caption" noWrap color="text.secondary" sx={{ display: 'block', fontSize: '0.72rem' }}>
              {subtitle}
            </Typography>)}
        </Box>

        {actions && (<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
            {actions}
          </Box>)}
      </Toolbar>
    </AppBar>);
};
