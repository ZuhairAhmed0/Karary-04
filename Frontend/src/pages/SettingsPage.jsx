import React, { useState } from 'react';
import { Box, Button, ButtonBase, Card, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid2 as Grid, Stack, Switch, Typography, } from '@mui/material';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import LanguageIcon from '@mui/icons-material/Language';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import PrivacyTipOutlinedIcon from '@mui/icons-material/PrivacyTipOutlined';
import { useNavigate } from 'react-router-dom';
import { LanguageDialog } from '../components/common/LanguageDialog';
import { LogoutDialog } from '../components/common/LogoutDialog';
import { AppLayout } from '../components/layout/AppLayout';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { KColors } from '../theme/theme';
export const SettingsPage = () => {
    const navigate = useNavigate();
    const { logout } = useAuth();
    const { t, isArabic, themeMode, toggleThemeMode, notificationsEnabled, setNotificationsEnabled, } = useSettings();
    const [langOpen, setLangOpen] = useState(false);
    const [logoutOpen, setLogoutOpen] = useState(false);
    const [privacyOpen, setPrivacyOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await logout();
            navigate('/login', { replace: true });
        }
        finally {
            setLoggingOut(false);
            setLogoutOpen(false);
        }
    };
    return (<AppLayout title={t.settings}>
      {() => (<Container maxWidth="lg" sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 } }}>
          <Grid container spacing={3}>
            {/* Preferences + Language */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Stack spacing={3}>
                <Box data-aos="fade-up">
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ px: 1, mb: 1, display: 'block' }}>
                    {t.preferences}
                  </Typography>
                  <Card sx={{ borderRadius: 4 }}>
                    <SettingsRow icon={<NotificationsOutlinedIcon fontSize="small"/>} label={t.pushNotifications} trailing={<Switch checked={notificationsEnabled} onChange={(e) => setNotificationsEnabled(e.target.checked)}/>}/>
                    <Divider />
                    <SettingsRow icon={<DarkModeOutlinedIcon fontSize="small"/>} label={t.darkMode} trailing={<Switch checked={themeMode === 'dark'} onChange={toggleThemeMode}/>}/>
                  </Card>
                </Box>

                <Box data-aos="fade-up" data-aos-delay="50">
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ px: 1, mb: 1, display: 'block' }}>
                    {t.language}
                  </Typography>
                  <Card sx={{ borderRadius: 4 }}>
                    <SettingsRow icon={<LanguageIcon fontSize="small"/>} label={t.language} value={isArabic ? 'العربية' : 'English'} onClick={() => setLangOpen(true)} isArabic={isArabic}/>
                  </Card>
                </Box>
              </Stack>
            </Grid>

            {/* About + Logout */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Stack spacing={3}>
                <Box data-aos="fade-up" data-aos-delay="100">
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ px: 1, mb: 1, display: 'block' }}>
                    {t.about}
                  </Typography>
                  <Card sx={{ borderRadius: 4 }}>
                    <SettingsRow icon={<InfoOutlinedIcon fontSize="small"/>} label={t.appVersion} value="1.0.0"/>
                    <Divider />
                    <SettingsRow icon={<PrivacyTipOutlinedIcon fontSize="small"/>} label={t.privacyPolicy} onClick={() => setPrivacyOpen(true)} isArabic={isArabic}/>
                  </Card>
                </Box>

                <Button data-aos="fade-up" data-aos-delay="150" variant="outlined" color="error" size="large" fullWidth startIcon={<LogoutRoundedIcon />} onClick={() => setLogoutOpen(true)} sx={{
                height: 52,
                borderRadius: 4,
                bgcolor: 'rgba(239, 68, 68, 0.08)',
                borderColor: KColors.error,
                fontWeight: 700,
            }}>
                  {t.logout}
                </Button>
              </Stack>
            </Grid>
          </Grid>

          <LanguageDialog open={langOpen} onClose={() => setLangOpen(false)}/>
          <LogoutDialog open={logoutOpen} onClose={() => setLogoutOpen(false)} onConfirm={handleLogout} loading={loggingOut}/>

          <Dialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} maxWidth="xs" fullWidth>
            <DialogTitle fontWeight={700}>{t.privacyPolicy}</DialogTitle>
            <DialogContent>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.75 }}>
                {t.privacyPolicyBody}
              </Typography>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button variant="contained" fullWidth onClick={() => setPrivacyOpen(false)}>
                {t.close}
              </Button>
            </DialogActions>
          </Dialog>
        </Container>)}
    </AppLayout>);
};
const SettingsRow = ({ icon, label, value, trailing, onClick, isArabic = true, }) => {
    const content = (<>
    <Box sx={{
        p: 1,
        borderRadius: 2,
        bgcolor: 'primary.light',
        color: 'primary.dark',
        display: 'flex',
    }}>
      {icon}
    </Box>
    <Typography variant="body1" fontWeight={600} sx={{ flexGrow: 1, textAlign: 'start' }}>
      {label}
    </Typography>
    {value && (<Typography variant="body2" color="text.secondary">
        {value}
      </Typography>)}
    {trailing}
    {!trailing && onClick && (isArabic ? (<ChevronLeftRoundedIcon fontSize="small" color="action"/>) : (<ChevronRightRoundedIcon fontSize="small" color="action"/>))}
  </>);
    const sharedSx = {
        width: '100%',
        px: 2.25,
        py: 1.75,
        display: 'flex',
        alignItems: 'center',
        gap: 1.75,
    };
    if (onClick) {
        return (<ButtonBase onClick={onClick} sx={{ ...sharedSx, '&:hover': { bgcolor: 'action.hover' } }}>
        {content}
      </ButtonBase>);
    }
    return <Box sx={sharedSx}>{content}</Box>;
};
