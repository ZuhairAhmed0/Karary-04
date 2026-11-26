import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Checkbox, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid2 as Grid, IconButton, InputAdornment, Paper, Stack, TextField, Typography, } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import CancelRoundedIcon from '@mui/icons-material/CancelRounded';
import DevicesRoundedIcon from '@mui/icons-material/DevicesRounded';
import LanguageIcon from '@mui/icons-material/Language';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LockResetRoundedIcon from '@mui/icons-material/LockResetRounded';
import LockRoundedIcon from '@mui/icons-material/LockRounded';
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import VisibilityOffRoundedIcon from '@mui/icons-material/VisibilityOffRounded';
import VisibilityRoundedIcon from '@mui/icons-material/VisibilityRounded';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import { api, extractErrorMessage } from '../services/api';
import { MOCK_CONFIG } from '../services/mockData';
import { getHomeRouteForRole } from '../utils/routes';
import { safeGetItem, safeRemoveItem, safeSetItem } from '../utils/storage';
const REMEMBER_ID_KEY = 'karary_remembered_id';
export const LoginPage = () => {
    const navigate = useNavigate();
    const { isAuthenticated, role, loginSession } = useAuth();
    const { t, isArabic, toggleLocale } = useSettings();
    const [userId, setUserId] = useState(() => safeGetItem(REMEMBER_ID_KEY, ''));
    const [password, setPassword] = useState('');
    const [showPin, setShowPin] = useState(false);
    const [rememberId, setRememberId] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [forgotOpen, setForgotOpen] = useState(false);
    useEffect(() => {
        if (isAuthenticated) {
            navigate(getHomeRouteForRole(role), { replace: true });
        }
    }, [isAuthenticated, role, navigate]);
    const performLogin = async (rawId, rawPin, opts = {}) => {
        const cleanId = rawId.trim();
        const cleanPin = rawPin.trim();
        if (!cleanId || !cleanPin) {
            setError(t.fillAllFields);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const result = await api.login(cleanId, cleanPin, opts);
            if (result.success && result.user) {
                if (rememberId) {
                    safeSetItem(REMEMBER_ID_KEY, cleanId);
                }
                else {
                    safeRemoveItem(REMEMBER_ID_KEY);
                }
                loginSession(result.user);
                navigate(getHomeRouteForRole(result.user.role), { replace: true });
            }
            else {
                setError(result.message || t.invalidCredentials);
            }
        }
        catch (err) {
            setError(extractErrorMessage(err, t.invalidCredentials));
        }
        finally {
            setLoading(false);
        }
    };
    const handleSubmit = async (e) => {
        e.preventDefault();
        await performLogin(userId, password);
    };
    return (<Box sx={{
            minHeight: '100vh',
            bgcolor: (theme) => (theme.palette.mode === 'dark' ? '#0B1220' : '#F6FAF7'),
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
        }}>
      {/* Mobile/Small Tablet Top Backdrop */}
      <Box sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: { xs: 280, md: '100%' },
            width: { xs: '100%', md: '50%' },
            background: 'linear-gradient(135deg, #063319 0%, #0A582C 50%, #0D8140 100%)',
            overflow: 'hidden',
            pointerEvents: 'none',
        }}>
        <Box component="svg" viewBox="0 0 800 400" sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.65 }}>
          {[55, 95, 140, 190, 245, 305].map((r, idx) => (<circle key={r} cx="400" cy="170" r={r} fill="none" stroke="#FFFFFF" strokeWidth="1" strokeOpacity={0.04 + (idx % 2) * 0.03}/>))}
        </Box>
      </Box>

      {/* Top Controls Bar */}
      <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2, pt: 2.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            px: 1.5,
            py: 0.5,
            borderRadius: 99,
            bgcolor: 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(255,255,255,0.25)',
        }}>
            <VerifiedOutlinedIcon sx={{ fontSize: 15, color: '#89CAA5' }}/>
            <Typography variant="caption" sx={{ color: '#fff', fontWeight: 700, fontSize: '0.7rem', letterSpacing: 0.4 }}>
              {t.unifiedPortal}
            </Typography>
          </Box>

          <Button size="small" onClick={toggleLocale} startIcon={<LanguageIcon sx={{ fontSize: 16 }}/>} sx={{
            borderRadius: 99,
            px: 1.75,
            py: 0.5,
            color: { xs: '#fff', md: 'text.primary' },
            bgcolor: { xs: 'rgba(255,255,255,0.18)', md: 'background.paper' },
            border: '1px solid',
            borderColor: { xs: 'rgba(255,255,255,0.35)', md: 'divider' },
            fontSize: '0.75rem',
            '&:hover': {
                bgcolor: { xs: 'rgba(255,255,255,0.28)', md: 'action.hover' },
            },
        }}>
            {isArabic ? 'English' : 'العربية'}
          </Button>
        </Box>
      </Container>

      {/* Responsive Split Container (1-col on mobile/portrait tablet, 2-col on md+ desktop) */}
      <Container maxWidth="lg" sx={{
            position: 'relative',
            zIndex: 1,
            flexGrow: 1,
            display: 'flex',
            alignItems: 'center',
            py: { xs: 2.5, md: 4 },
        }}>
        <Grid container spacing={{ xs: 2.5, md: 6 }} alignItems="center" sx={{ width: '100%' }}>
          {/* Brand Column */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Stack alignItems={{ xs: 'center', md: 'flex-start' }} spacing={1.25} sx={{ px: { md: 2 }, textAlign: { xs: 'center', md: 'start' } }} data-aos="fade-down">
              <Box sx={{
            width: { xs: 68, md: 82 },
            height: { xs: 68, md: 82 },
            p: 1.5,
            borderRadius: 4,
            bgcolor: 'rgba(255,255,255,0.15)',
            border: '1.5px solid rgba(255,255,255,0.4)',
            boxShadow: '0 6px 18px rgba(0,0,0,0.18)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
        }}>
                <Box component="img" src="/assets/karary_logo_white.png" alt={t.universityName} sx={{ width: '100%', height: '100%', objectFit: 'contain' }}/>
              </Box>
              <Typography variant="h4" sx={{
            color: '#fff',
            fontWeight: 800,
            letterSpacing: isArabic ? 0.4 : 1.5,
        }}>
                {t.universityName}
              </Typography>
              <Typography variant="body2" sx={{ color: '#D4EBDC', fontWeight: 600 }}>
                {t.portalSubtitle}
              </Typography>

              {/* Desktop institutional summary */}
              <Box sx={{ display: { xs: 'none', md: 'block' }, pt: 2, maxWidth: 440 }}>
                <Typography variant="h6" sx={{ color: '#fff', fontWeight: 700, mb: 1 }}>
                  {t.portalOverviewTitle}
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.82)', lineHeight: 1.8, mb: 2.5 }}>
                  {t.portalOverviewSubtitle}
                </Typography>
                <Stack direction="row" spacing={2}>
                  <Stack direction="row" alignItems="center" spacing={0.75}>
                    <SchoolRoundedIcon sx={{ fontSize: 18, color: '#89CAA5' }}/>
                    <Typography variant="caption" sx={{ color: '#fff', fontWeight: 600 }}>
                      {t.roleStudent} &bull; {t.roleProfessor}
                    </Typography>
                  </Stack>
                  <Stack direction="row" alignItems="center" spacing={0.75}>
                    <DevicesRoundedIcon sx={{ fontSize: 18, color: '#89CAA5' }}/>
                    <Typography variant="caption" sx={{ color: '#fff', fontWeight: 600 }}>
                      Mobile &bull; Tablet &bull; PC
                    </Typography>
                  </Stack>
                </Stack>
              </Box>
            </Stack>
          </Grid>

          {/* Auth Card Column */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Paper data-aos="zoom-in" elevation={0} sx={{
            maxWidth: 440,
            mx: 'auto',
            p: { xs: 2.25, sm: 3.5 },
            borderRadius: 5,
            border: '1px solid',
            borderColor: 'divider',
            boxShadow: '0 10px 30px rgba(8, 76, 38, 0.12), 0 2px 8px rgba(0,0,0,0.03)',
        }}>
              <Box component="form" onSubmit={handleSubmit} noValidate>
                <Typography variant="h6" align="center" fontWeight={800}>
                  {t.welcomeBack}
                </Typography>
                <Typography variant="body2" align="center" color="text.secondary" sx={{ mb: 2.75, mt: 0.25 }}>
                  {t.signInPrompt}
                </Typography>

                <Stack spacing={2}>
                  <Box>
                    <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 0.75, px: 0.5 }}>
                      <BadgeOutlinedIcon sx={{ fontSize: 15, color: 'primary.dark' }}/>
                      <Typography variant="caption" fontWeight={700} sx={{ fontSize: '0.7rem', letterSpacing: 0.5 }}>
                        {t.universityIdLabel}
                      </Typography>
                    </Stack>
                    <TextField fullWidth value={userId} onChange={(e) => setUserId(e.target.value)} placeholder={t.studentIdHint} autoComplete="username" disabled={loading} InputProps={{
            startAdornment: (<InputAdornment position="start">
                            <BadgeOutlinedIcon fontSize="small" color="action"/>
                          </InputAdornment>),
            endAdornment: userId ? (<InputAdornment position="end">
                            <IconButton size="small" onClick={() => setUserId('')} edge="end" aria-label={t.clear ?? 'Clear'}>
                              <CancelRoundedIcon fontSize="small"/>
                            </IconButton>
                          </InputAdornment>) : null,
        }}/>
                  </Box>

                  <Box>
                    <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mb: 0.75, px: 0.5 }}>
                      <LockOutlinedIcon sx={{ fontSize: 15, color: 'primary.dark' }}/>
                      <Typography variant="caption" fontWeight={700} sx={{ fontSize: '0.7rem', letterSpacing: 0.5 }}>
                        {t.pinLabel}
                      </Typography>
                    </Stack>
                    <TextField fullWidth type={showPin ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" autoComplete="current-password" disabled={loading} InputProps={{
            startAdornment: (<InputAdornment position="start">
                            <LockOutlinedIcon fontSize="small" color="action"/>
                          </InputAdornment>),
            endAdornment: (<InputAdornment position="end">
                            <IconButton size="small" onClick={() => setShowPin((p) => !p)} edge="end" aria-label="toggle password visibility">
                              {showPin ? (<VisibilityOffRoundedIcon fontSize="small"/>) : (<VisibilityRoundedIcon fontSize="small"/>)}
                            </IconButton>
                          </InputAdornment>),
        }}/>
                  </Box>

                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <FormControlLabel control={<Checkbox size="small" checked={rememberId} onChange={(e) => setRememberId(e.target.checked)}/>} label={<Typography variant="caption" fontWeight={600} color="text.secondary">
                          {t.rememberMe}
                        </Typography>}/>
                    <Button size="small" variant="text" onClick={() => setForgotOpen(true)} sx={{ fontSize: '0.75rem', fontWeight: 700, color: 'primary.dark' }}>
                      {t.forgotPassword}
                    </Button>
                  </Box>

                  {error && (<Alert severity="error" sx={{ borderRadius: 2.5 }}>
                      {error}
                    </Alert>)}

                  <Button type="submit" variant="contained" size="large" fullWidth disabled={loading} sx={{
            height: 48,
            borderRadius: 3.5,
            background: 'linear-gradient(90deg, #0D8140 0%, #085D2D 100%)',
            boxShadow: '0 4px 12px rgba(8, 93, 45, 0.25)',
            '&:hover': {
                background: 'linear-gradient(90deg, #085D2D 0%, #064521 100%)',
            },
        }} endIcon={loading ? undefined : isArabic ? (<ArrowBackRoundedIcon fontSize="small"/>) : (<ArrowForwardRoundedIcon fontSize="small"/>)}>
                    {loading ? (<CircularProgress size={22} sx={{ color: '#fff' }}/>) : (t.secureLogin)}
                  </Button>

                  <Box sx={{
                p: 1.5,
                borderRadius: 3,
                bgcolor: 'primary.light',
                border: '1px solid',
                borderColor: 'divider',
            }}>
                      <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.5} sx={{ mb: 1 }}>
                        <BoltRoundedIcon sx={{ fontSize: 16, color: 'primary.dark' }}/>
                        <Typography variant="caption" fontWeight={700} sx={{ color: 'primary.dark', fontSize: '0.72rem' }}>
                          {isArabic
                ? 'حسابات تجريبية بدون خادم (كلمة المرور: 0000)'
                : 'Offline Demo Accounts (PIN: 0000)'}
                        </Typography>
                      </Stack>
                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                        {[
                { id: MOCK_CONFIG.studentId, label: isArabic ? '🎓 طالب (1111)' : '🎓 Student (1111)' },
                { id: MOCK_CONFIG.professorId, label: isArabic ? '👨‍🏫 أستاذ (2222)' : '👨‍🏫 Professor (2222)' },
                { id: MOCK_CONFIG.adminId, label: isArabic ? '🛡️ إدارة (3333)' : '🛡️ Admin (3333)' },
            ].map((demo) => (<Button key={demo.id} fullWidth size="small" variant="outlined" disabled={loading} onClick={() => {
                    setUserId(demo.id);
                    setPassword(MOCK_CONFIG.defaultPassword);
                    void performLogin(demo.id, MOCK_CONFIG.defaultPassword, { demo: true });
                }} sx={{
                    bgcolor: 'background.paper',
                    borderColor: 'divider',
                    color: 'primary.dark',
                    fontSize: '0.74rem',
                    py: 0.75,
                }}>
                            {demo.label}
                          </Button>))}
                      </Stack>
                    </Box>
                </Stack>
              </Box>
            </Paper>

            <Stack direction="row" justifyContent="center" alignItems="center" spacing={0.75} sx={{ mt: 2.5 }}>
              <LockRoundedIcon sx={{ fontSize: 13, color: 'primary.main' }}/>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                {t.securityPolicyNotice}
              </Typography>
            </Stack>
          </Grid>
        </Grid>
      </Container>

      {/* Forgot Password Dialog */}
      <Dialog open={forgotOpen} onClose={() => setForgotOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{
            p: 1,
            borderRadius: 2,
            bgcolor: 'primary.light',
            color: 'primary.dark',
            display: 'flex',
        }}>
            <LockResetRoundedIcon />
          </Box>
          <Typography variant="h6" fontWeight={700}>
            {t.forgotPassword}
          </Typography>
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2, lineHeight: 1.7 }}>
            {t.forgotPasswordBody}
          </Typography>
          <Box sx={{
            p: 1.5,
            borderRadius: 2,
            bgcolor: 'background.default',
            border: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
        }}>
            <MailOutlineRoundedIcon fontSize="small" color="primary"/>
            <Typography variant="body2" fontWeight={700} color="primary.dark" dir="ltr">
              it.support@karary.edu.sd
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button variant="contained" fullWidth onClick={() => setForgotOpen(false)}>
            {t.close}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>);
};
