import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Container, Divider, Grid2 as Grid, IconButton, InputAdornment, LinearProgress, Stack, TextField, Tooltip, Typography, } from '@mui/material';
import AccessTimeRoundedIcon from '@mui/icons-material/AccessTimeRounded';
import ArrowBackIosNewRoundedIcon from '@mui/icons-material/ArrowBackIosNewRounded';
import ArrowForwardIosRoundedIcon from '@mui/icons-material/ArrowForwardIosRounded';
import ClearIcon from '@mui/icons-material/Clear';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import SearchIcon from '@mui/icons-material/Search';
import AOS from 'aos';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { api, extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';
import { selectedPillBg } from '../../theme/theme';
export const ProfessorHomePage = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { t, isArabic, themeMode } = useSettings();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [profile, setProfile] = useState({});
    const [classes, setClasses] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFilter, setSelectedFilter] = useState('All');
    const loadData = useCallback(async (signal) => {
        setLoading(true);
        setError(null);
        try {
            const [prof, cls] = await Promise.all([
                api.getProfessorProfile({ signal }),
                api.getProfessorClasses({ signal }),
            ]);
            if (signal?.aborted)
                return;
            setProfile(prof);
            setClasses(cls);
        }
        catch (err) {
            if (isAbortError(err) || signal?.aborted)
                return;
            setError(extractErrorMessage(err, t.anErrorOccurred));
        }
        finally {
            if (!signal?.aborted)
                setLoading(false);
        }
    }, [t.anErrorOccurred]);
    useEffect(() => {
        const controller = new AbortController();
        void loadData(controller.signal);
        return () => controller.abort();
    }, [loadData]);
    useEffect(() => {
        AOS.refresh();
    }, [classes.length, selectedFilter, isArabic]);
    const professorName = useMemo(() => {
        if (isArabic) {
            return profile.fullNameAr || user?.fullName || profile.fullName || t.facultyMember;
        }
        return user?.fullNameEn || profile.fullName || user?.fullName || t.facultyMember;
    }, [isArabic, profile, user, t.facultyMember]);
    const title = isArabic
        ? profile.titleAr || profile.title || profile.departmentAr || user?.department || t.facultyMember
        : profile.title || profile.department || user?.department || t.facultyMember;
    const college = isArabic
        ? profile.collegeAr || profile.college || t.facultyNameDefault
        : profile.college || t.facultyNameDefault;
    const initials = useMemo(() => professorName
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join(''), [professorName]);
    const totalStudents = useMemo(() => classes.reduce((sum, c) => sum + (c.students || 0), 0), [classes]);
    const filters = useMemo(() => {
        const levels = Array.from(new Set(classes.map((c) => c.level).filter(Boolean))).sort();
        return ['All', ...levels];
    }, [classes]);
    const filteredClasses = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return classes.filter((c) => {
            if (selectedFilter !== 'All' && c.level !== selectedFilter)
                return false;
            if (!q)
                return true;
            return (c.code.toLowerCase().includes(q) ||
                c.title.toLowerCase().includes(q) ||
                (c.titleAr ?? '').toLowerCase().includes(q) ||
                c.room.toLowerCase().includes(q));
        });
    }, [classes, selectedFilter, searchQuery]);
    return (<AppLayout showLogo title={t.universityName} subtitle={`${t.facultyPortal} • ${t.navClasses}`} actions={<Tooltip title={t.refresh}>
          <IconButton onClick={() => void loadData()} disabled={loading}>
            <RefreshRoundedIcon />
          </IconButton>
        </Tooltip>}>
      {() => (<Container maxWidth="xl" sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 } }}>
          {loading ? (<Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>) : (<Stack spacing={{ xs: 2.25, sm: 3 }}>
              {error && (<Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void loadData()}>
                      {t.retry}
                    </Button>}>
                  {error}
                </Alert>)}

              {/* Professor Info Card */}
              <Card data-aos="fade-up" sx={{ borderRadius: 3.5 }}>
                <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
                  <Stack direction="row" spacing={2} alignItems="center">
                    <Avatar sx={{
                    width: { xs: 48, sm: 56 },
                    height: { xs: 48, sm: 56 },
                    bgcolor: 'primary.light',
                    color: 'primary.dark',
                    fontWeight: 700,
                    fontSize: { xs: '1rem', sm: '1.15rem' },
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
                      <Chip label={college} size="small" variant="outlined" sx={{
                    borderRadius: 1.5,
                    color: 'primary.dark',
                    fontWeight: 600,
                    fontSize: '0.68rem',
                    maxWidth: '100%',
                }}/>
                    </Box>
                  </Stack>

                  <Divider sx={{ my: 2 }}/>

                  <Grid container spacing={2} alignItems="center">
                    <Grid size={{ xs: 6 }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center" justifyContent="center" spacing={{ xs: 0.25, sm: 1.25 }} sx={{ textAlign: { xs: 'center', sm: 'start' } }}>
                        <SchoolOutlinedIcon sx={{ color: 'primary.dark', fontSize: 22 }}/>
                        <Box>
                          <Typography variant="subtitle1" fontWeight={700} lineHeight={1.1}>
                            {classes.length}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {t.coursesCount}
                          </Typography>
                        </Box>
                      </Stack>
                    </Grid>
                    <Grid size={{ xs: 6 }} sx={{ borderInlineStart: '1px solid', borderColor: 'divider' }}>
                      <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center" justifyContent="center" spacing={{ xs: 0.25, sm: 1.25 }} sx={{ textAlign: { xs: 'center', sm: 'start' } }}>
                        <PeopleAltOutlinedIcon sx={{ color: 'primary.dark', fontSize: 22 }}/>
                        <Box>
                          <Typography variant="subtitle1" fontWeight={700} lineHeight={1.1}>
                            {totalStudents}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {t.totalStudentsEnrolled}
                          </Typography>
                        </Box>
                      </Stack>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>

              {/* Search & Level Filters */}
              <Stack spacing={1.5}>
                <TextField fullWidth value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t.searchCoursesHint} InputProps={{
                    startAdornment: (<InputAdornment position="start">
                        <SearchIcon color="action"/>
                      </InputAdornment>),
                    endAdornment: searchQuery ? (<InputAdornment position="end">
                        <IconButton size="small" onClick={() => setSearchQuery('')} aria-label={t.clear ?? 'Clear search'}>
                          <ClearIcon fontSize="small"/>
                        </IconButton>
                      </InputAdornment>) : null,
                }}/>

                {filters.length > 1 && (<Box className="no-scrollbar" sx={{
                        display: 'flex',
                        gap: 1,
                        overflowX: { xs: 'auto', sm: 'visible' },
                        flexWrap: { xs: 'nowrap', sm: 'wrap' },
                        pb: { xs: 0.5, sm: 0 },
                    }}>
                    {filters.map((f) => {
                        const selected = f === selectedFilter;
                        return (<Chip key={f} label={f === 'All' ? t.all : f} onClick={() => setSelectedFilter(f)} sx={{
                                flexShrink: 0,
                                borderRadius: 99,
                                bgcolor: selected ? selectedPillBg(themeMode) : 'background.paper',
                                color: selected ? '#fff' : 'text.secondary',
                                border: '1px solid',
                                borderColor: selected ? selectedPillBg(themeMode) : 'divider',
                            }}/>);
                    })}
                  </Box>)}
              </Stack>

              {/* Section Header */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" fontWeight={700} color="text.secondary">
                  {t.coursesYouTeach}
                </Typography>
                <Typography variant="caption" fontWeight={700} color="primary.dark">
                  {filteredClasses.length} {t.coursesCount}
                </Typography>
              </Box>

              {/* Classes Grid */}
              {filteredClasses.length === 0 ? (<Card sx={{ p: { xs: 4, sm: 6 }, textAlign: 'center', borderRadius: 4 }}>
                  <SchoolOutlinedIcon sx={{ fontSize: 52, color: 'text.disabled', mb: 1.5 }}/>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    {t.noClassesAssigned}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {t.noClassesAssignedSubtitle}
                  </Typography>
                </Card>) : (<Grid container spacing={2.25}>
                  {filteredClasses.map((cls, idx) => {
                        const pct = Math.round((cls.progress || 0) * 100);
                        const courseTitle = isArabic && cls.titleAr ? cls.titleAr : cls.title;
                        return (<Grid key={cls.id || cls.code} size={{ xs: 12, sm: 6, xl: 4 }}>
                        <Card data-aos="fade-up" data-aos-delay={Math.min(idx * 60, 300)} sx={{
                                height: '100%',
                                borderRadius: 3.5,
                                transition: 'border-color 0.2s ease',
                                '&:hover': { borderColor: 'primary.main' },
                            }}>
                          <CardContent sx={{
                                p: 2.5,
                                height: '100%',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                            }}>
                            <Box>
                              <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
                                <Chip label={cls.code} size="small" sx={{
                                bgcolor: 'primary.light',
                                color: 'primary.dark',
                                fontWeight: 700,
                                borderRadius: 1.5,
                            }}/>
                                {cls.level && (<Chip label={cls.level} size="small" variant="outlined" sx={{
                                    borderRadius: 1.5,
                                    color: 'text.secondary',
                                    fontSize: '0.7rem',
                                }}/>)}
                                <Box sx={{ flexGrow: 1 }}/>
                                {isArabic ? (<ArrowBackIosNewRoundedIcon sx={{ fontSize: 14, color: 'text.disabled' }}/>) : (<ArrowForwardIosRoundedIcon sx={{ fontSize: 14, color: 'text.disabled' }}/>)}
                              </Stack>

                              <Typography variant="h6" fontWeight={700} sx={{ mb: 1 }}>
                                {courseTitle}
                              </Typography>

                              {(cls.time || cls.room) && (<Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap" useFlexGap sx={{ mb: 2 }}>
                                  {cls.time && (<Stack direction="row" alignItems="center" spacing={0.5}>
                                      <AccessTimeRoundedIcon sx={{ fontSize: 16, color: 'primary.dark' }}/>
                                      <Typography variant="caption" fontWeight={600}>
                                        {cls.time}
                                      </Typography>
                                    </Stack>)}
                                  {cls.room && (<Stack direction="row" alignItems="center" spacing={0.5}>
                                      <MeetingRoomOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }}/>
                                      <Typography variant="caption" color="text.secondary">
                                        {cls.room}
                                      </Typography>
                                    </Stack>)}
                                </Stack>)}
                            </Box>

                            <Box>
                              <Divider sx={{ my: 1.5 }}/>

                              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 2 }}>
                                <Stack direction="row" alignItems="center" spacing={0.5} sx={{ flexGrow: 1 }}>
                                  <PeopleAltOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary' }}/>
                                  <Typography variant="caption" fontWeight={600} color="text.secondary">
                                    {cls.students} {t.enrolledCount}
                                  </Typography>
                                </Stack>
                                <Typography variant="caption" fontWeight={700} color="text.secondary">
                                  {pct}%
                                </Typography>
                                <Box sx={{ width: 64 }}>
                                  <LinearProgress variant="determinate" value={pct} sx={{ height: 5, borderRadius: 99 }}/>
                                </Box>
                              </Stack>

                              <Button fullWidth variant="outlined" startIcon={<FolderOpenOutlinedIcon fontSize="small"/>} onClick={() => navigate(`/prof/class/${encodeURIComponent(cls.code)}/materials`)} sx={{ borderColor: 'divider', color: 'primary.dark' }}>
                                {t.courseMaterialsAndLectures}
                              </Button>
                            </Box>
                          </CardContent>
                        </Card>
                      </Grid>);
                    })}
                </Grid>)}
            </Stack>)}
        </Container>)}
    </AppLayout>);
};
