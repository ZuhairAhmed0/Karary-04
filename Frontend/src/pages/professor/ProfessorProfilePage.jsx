import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Avatar, Box, Button, ButtonBase, Card, CardContent, Chip, Container, Divider, Grid2 as Grid, Snackbar, Stack, Typography, } from '@mui/material';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import BusinessOutlinedIcon from '@mui/icons-material/BusinessOutlined';
import ChevronLeftRoundedIcon from '@mui/icons-material/ChevronLeftRounded';
import ChevronRightRoundedIcon from '@mui/icons-material/ChevronRightRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import LanguageOutlinedIcon from '@mui/icons-material/LanguageOutlined';
import LockOutlineIcon from '@mui/icons-material/LockOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';
import PeopleOutlineIcon from '@mui/icons-material/PeopleOutline';
import PhoneAndroidOutlinedIcon from '@mui/icons-material/PhoneAndroidOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import { useNavigate } from 'react-router-dom';
import { LanguageDialog } from '../../components/common/LanguageDialog';
import { LogoutDialog } from '../../components/common/LogoutDialog';
import { AppLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { api } from '../../services/api';
export const ProfessorProfilePage = () => {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const { t, isArabic } = useSettings();
    const [profile, setProfile] = useState({});
    const [coursesCount, setCoursesCount] = useState(0);
    const [totalStudents, setTotalStudents] = useState(0);
    const [pendingReviews, setPendingReviews] = useState(0);
    const [langOpen, setLangOpen] = useState(false);
    const [logoutOpen, setLogoutOpen] = useState(false);
    const [snackMsg, setSnackMsg] = useState(null);
    const loadMetrics = useCallback(async () => {
        const [profRes, classesRes, subsRes] = await Promise.allSettled([
            api.getProfessorProfile(),
            api.getProfessorClasses(),
            api.getProfessorSubmissions(),
        ]);
        if (profRes.status === 'fulfilled')
            setProfile(profRes.value);
        if (classesRes.status === 'fulfilled') {
            const cls = classesRes.value;
            setCoursesCount(cls.length);
            setTotalStudents(cls.reduce((s, c) => s + (c.students || 0), 0));
        }
        if (subsRes.status === 'fulfilled') {
            setPendingReviews(subsRes.value.filter((s) => !s.isGraded).length);
        }
    }, []);
    useEffect(() => {
        void loadMetrics();
    }, [loadMetrics]);
    const professorName = useMemo(() => {
        if (isArabic)
            return profile.fullNameAr || user?.fullName || profile.fullName || t.facultyMember;
        return user?.fullNameEn || profile.fullName || user?.fullName || t.facultyMember;
    }, [isArabic, profile, user, t.facultyMember]);
    const title = isArabic
        ? profile.titleAr || profile.title || t.facultyMember
        : profile.title || t.facultyMember;
    const college = isArabic
        ? profile.collegeAr || profile.college || t.facultyNameDefault
        : profile.college || t.facultyNameDefault;
    const department = isArabic
        ? profile.departmentAr || profile.department || user?.department || t.departmentNameDefault
        : profile.department || user?.department || t.departmentNameDefault;
    const officeLocation = isArabic
        ? profile.officeLocationAr || profile.officeLocation || t.facultyOfficeDefault
        : profile.officeLocation || t.facultyOfficeDefault;
    const officeHours = isArabic
        ? profile.officeHoursAr || profile.officeHours || t.facultyHoursDefault
        : profile.officeHours || t.facultyHoursDefault;
    const email = profile.email || user?.email || '—';
    const phone = profile.phone || '—';
    const rawId = user?.id || profile.id || '0000';
    const facultyIdNumber = rawId.startsWith('FAC-') ? rawId : `FAC-${rawId}`;
    const initials = professorName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('');
    const handleCopyId = async () => {
        try {
            await navigator.clipboard.writeText(facultyIdNumber);
            setSnackMsg(t.facultyIdCopied);
        }
        catch {
            // ignore
        }
    };
    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };
    return (<AppLayout title={t.facultyProfile}>
      {() => (<Container maxWidth="xl" sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 } }}>
          <Grid container spacing={3} alignItems="flex-start">
            {/* Identity + Metrics Column */}
            <Grid size={{ xs: 12, md: 5 }}>
              <Stack spacing={2.5}>
                <Card data-aos="fade-up" sx={{ borderRadius: 3.5 }}>
                  <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
                    <Stack direction="row" spacing={2} alignItems="center">
                      <Avatar sx={{
                width: 60,
                height: 60,
                bgcolor: 'primary.light',
                color: 'primary.dark',
                fontWeight: 700,
                fontSize: '1.25rem',
            }}>
                        {initials || 'P'}
                      </Avatar>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="h6" fontWeight={700} noWrap>
                          {professorName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }} noWrap>
                          {title}
                        </Typography>
                        <Chip label={college} size="small" variant="outlined" sx={{ borderRadius: 1.5, color: 'primary.dark', fontWeight: 600, maxWidth: '100%' }}/>
                      </Box>
                    </Stack>

                    <Divider sx={{ my: 2 }}/>

                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                      <Typography variant="caption" color="text.secondary">
                        {t.facultyId}:{' '}
                        <Box component="span" sx={{ fontWeight: 700, color: 'text.primary' }}>
                          {facultyIdNumber}
                        </Box>
                      </Typography>
                      <Button size="small" startIcon={<ContentCopyRoundedIcon sx={{ fontSize: 15 }}/>} onClick={() => void handleCopyId()} sx={{ color: 'primary.dark' }}>
                        {t.copy}
                      </Button>
                    </Stack>
                  </CardContent>
                </Card>

                <Grid container spacing={1.25}>
                  {[
                {
                    label: t.coursesCount,
                    val: coursesCount,
                    icon: <SchoolOutlinedIcon fontSize="small"/>,
                    highlight: false,
                },
                {
                    label: t.totalStudentsEnrolled,
                    val: totalStudents,
                    icon: <PeopleOutlineIcon fontSize="small"/>,
                    highlight: false,
                },
                {
                    label: t.pendingReviews,
                    val: pendingReviews,
                    icon: <FactCheckOutlinedIcon fontSize="small"/>,
                    highlight: pendingReviews > 0,
                },
            ].map((m) => (<Grid key={m.label} size={{ xs: 4 }}>
                      <Card sx={{
                    p: { xs: 1.25, sm: 2 },
                    textAlign: 'center',
                    borderRadius: 3,
                    borderColor: m.highlight ? 'primary.main' : undefined,
                }}>
                        <Box sx={{ color: m.highlight ? 'primary.dark' : 'text.secondary', mb: 0.5 }}>
                          {m.icon}
                        </Box>
                        <Typography variant="h6" fontWeight={700} color={m.highlight ? 'primary.dark' : 'text.primary'}>
                          {m.val}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {m.label}
                        </Typography>
                      </Card>
                    </Grid>))}
                </Grid>
              </Stack>
            </Grid>

            {/* Academic Info + Preferences + Logout Column */}
            <Grid size={{ xs: 12, md: 7 }}>
              <Stack spacing={2.5}>
                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ px: 1, mb: 1, display: 'block' }}>
                    {t.teachingOverview}
                  </Typography>
                  <Card sx={{ borderRadius: 3.5 }}>
                    {[
                { icon: <BusinessOutlinedIcon fontSize="small"/>, title: t.facultyDepartment, sub: department },
                { icon: <EmailOutlinedIcon fontSize="small"/>, title: t.contactEmail, sub: email },
                { icon: <PhoneAndroidOutlinedIcon fontSize="small"/>, title: t.contactPhone, sub: phone },
                { icon: <MeetingRoomOutlinedIcon fontSize="small"/>, title: t.officeLocation, sub: officeLocation },
                { icon: <AccessTimeOutlinedIcon fontSize="small"/>, title: t.officeHours, sub: officeHours },
            ].map((row, idx) => (<React.Fragment key={row.title}>
                        {idx > 0 && <Divider />}
                        <Box sx={{ px: 2.25, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.75 }}>
                          <Box sx={{ color: 'text.secondary', display: 'flex' }}>{row.icon}</Box>
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="caption" color="text.secondary">
                              {row.title}
                            </Typography>
                            <Typography variant="body2" fontWeight={600}>
                              {row.sub}
                            </Typography>
                          </Box>
                        </Box>
                      </React.Fragment>))}
                  </Card>
                </Box>

                <Box>
                  <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ px: 1, mb: 1, display: 'block' }}>
                    {t.settings}
                  </Typography>
                  <Card sx={{ borderRadius: 3.5 }}>
                    <ButtonBase onClick={() => setLangOpen(true)} sx={{
                width: '100%',
                px: 2.25,
                py: 1.5,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                textAlign: 'start',
                '&:hover': { bgcolor: 'action.hover' },
            }}>
                      <LanguageOutlinedIcon fontSize="small" color="action"/>
                      <Typography variant="body2" fontWeight={600} sx={{ flexGrow: 1 }}>
                        {t.language}
                      </Typography>
                      <Typography variant="caption" color="primary.dark" fontWeight={700}>
                        {isArabic ? 'العربية' : 'English'}
                      </Typography>
                      {isArabic ? (<ChevronLeftRoundedIcon fontSize="small" color="action"/>) : (<ChevronRightRoundedIcon fontSize="small" color="action"/>)}
                    </ButtonBase>
                    <Divider />
                    <ButtonBase onClick={() => setSnackMsg(t.pinManagementNotice)} sx={{
                width: '100%',
                px: 2.25,
                py: 1.5,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5,
                textAlign: 'start',
                '&:hover': { bgcolor: 'action.hover' },
            }}>
                      <LockOutlineIcon fontSize="small" color="action"/>
                      <Typography variant="body2" fontWeight={600} sx={{ flexGrow: 1 }}>
                        {t.changeSecurityPin}
                      </Typography>
                      {isArabic ? (<ChevronLeftRoundedIcon fontSize="small" color="action"/>) : (<ChevronRightRoundedIcon fontSize="small" color="action"/>)}
                    </ButtonBase>
                  </Card>
                </Box>

                <Button fullWidth variant="outlined" color="error" startIcon={<LogoutRoundedIcon />} onClick={() => setLogoutOpen(true)} sx={{ py: 1.4, borderColor: 'rgba(239, 68, 68, 0.5)' }}>
                  {t.logout}
                </Button>
              </Stack>
            </Grid>
          </Grid>

          <LanguageDialog open={langOpen} onClose={() => setLangOpen(false)}/>
          <LogoutDialog open={logoutOpen} onClose={() => setLogoutOpen(false)} onConfirm={handleLogout}/>
          <Snackbar open={Boolean(snackMsg)} autoHideDuration={2500} onClose={() => setSnackMsg(null)} message={snackMsg ?? ''}/>
        </Container>)}
    </AppLayout>);
};
