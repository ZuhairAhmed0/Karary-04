import React, { useCallback, useEffect } from 'react';
import { Box, CircularProgress, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { KColors } from '../theme/theme';
import { getHomeRouteForRole } from '../utils/routes';
export const SplashPage = () => {
    const navigate = useNavigate();
    const { hydrated, isAuthenticated, role } = useAuth();
    const { t, isArabic } = useSettings();
    const goNext = useCallback(() => {
        if (!hydrated)
            return;
        if (isAuthenticated) {
            navigate(getHomeRouteForRole(role), { replace: true });
        }
        else {
            navigate('/login', { replace: true });
        }
    }, [hydrated, isAuthenticated, role, navigate]);
    useEffect(() => {
        if (!hydrated)
            return;
        const timer = window.setTimeout(goNext, 1300);
        return () => window.clearTimeout(timer);
    }, [hydrated, goNext]);
    return (<Box onClick={goNext} sx={{
            minHeight: '100vh',
            width: '100%',
            background: 'linear-gradient(180deg, #5BA548 0%, #F5F2F2 95%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            px: 3,
            cursor: 'pointer',
            userSelect: 'none',
        }}>
      <Box sx={{ flex: 2 }}/>
      <Box component="img" src="/assets/karary_logo_color.png" alt={t.universityName} className="karary-splash-logo" sx={{ width: 150, height: 150, objectFit: 'contain' }}/>
      <Typography variant="h4" sx={{
            mt: 4,
            color: KColors.primaryDark,
            fontWeight: 800,
            letterSpacing: isArabic ? 0.5 : 2,
            textAlign: 'center',
        }}>
        {t.universityName}
      </Typography>
      <Typography variant="body2" sx={{
            mt: 0.75,
            color: KColors.textSecondary,
            fontWeight: 600,
            letterSpacing: isArabic ? 0.2 : 1.2,
            textAlign: 'center',
        }}>
        {t.portalSubtitle}
      </Typography>

      <Box sx={{ flex: 1.5 }}/>

      <CircularProgress size={28} thickness={3.5} sx={{ color: KColors.primary, mb: 6 }}/>
    </Box>);
};
