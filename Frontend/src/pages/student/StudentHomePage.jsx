import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, Card, CardContent, Chip, CircularProgress, Container, Divider, Grid2 as Grid, IconButton, InputAdornment, Stack, TextField, Tooltip, Typography, } from '@mui/material';
import AutoStoriesOutlinedIcon from '@mui/icons-material/AutoStoriesOutlined';
import ClearIcon from '@mui/icons-material/Clear';
import GradeOutlinedIcon from '@mui/icons-material/GradeOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import SearchIcon from '@mui/icons-material/Search';
import AOS from 'aos';
import { AppLayout } from '../../components/layout/AppLayout';
import { CourseCard } from '../../components/student/CourseCard';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { api, extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';
import { selectedPillBg } from '../../theme/theme';
export const StudentHomePage = () => {
    const { user } = useAuth();
    const { t, isArabic, themeMode } = useSettings();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [profile, setProfile] = useState({});
    const [courses, setCourses] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFilter, setSelectedFilter] = useState('All');
    const loadData = useCallback(async (signal) => {
        setLoading(true);
        setError(null);
        try {
            const [prof, crs] = await Promise.all([
                api.getStudentProfile({ signal }),
                api.getCourses({ signal }),
            ]);
            if (signal?.aborted)
                return;
            setProfile(prof);
            setCourses(crs);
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
    }, [courses.length, selectedFilter, isArabic]);
    const studentName = useMemo(() => {
        if (isArabic) {
            return profile.fullNameAr || user?.fullName || profile.fullName || 'طالب';
        }
        return user?.fullNameEn || profile.fullName || user?.fullName || 'Student';
    }, [isArabic, profile, user]);
    const college = isArabic
        ? profile.collegeAr || profile.college
        : profile.college;
    const major = isArabic
        ? profile.majorAr || profile.major || profile.departmentAr || user?.department
        : profile.major || profile.department || user?.department;
    const studentId = user?.id || profile.id || '';
    const gpa = profile.gpa || '—';
    const initials = useMemo(() => {
        return studentName
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0].toUpperCase())
            .join('');
    }, [studentName]);
    const totalCredits = useMemo(() => courses.reduce((sum, c) => sum + (c.credits || 0), 0), [courses]);
    const filters = useMemo(() => {
        const types = Array.from(new Set(courses.map((c) => c.type).filter((x) => x && x.trim().length > 0))).sort();
        return ['All', ...types];
    }, [courses]);
    const filteredCourses = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return courses.filter((c) => {
            if (selectedFilter !== 'All' && c.type !== selectedFilter)
                return false;
            if (!q)
                return true;
            return (c.code.toLowerCase().includes(q) ||
                c.title.toLowerCase().includes(q) ||
                c.professor.toLowerCase().includes(q) ||
                (c.scheduleHall ?? '').toLowerCase().includes(q));
        });
    }, [courses, selectedFilter, searchQuery]);
    const translateTypeLabel = (f) => {
        if (f === 'All')
            return t.all;
        if (!isArabic)
            return f;
        const lower = f.toLowerCase();
        if (lower.includes('core'))
            return t.coreCourse;
        if (lower.includes('elective'))
            return t.electiveCourse;
        if (lower.includes('requirement'))
            return t.requirementCourse;
        if (lower.includes('lab'))
            return t.labCourse;
        return f;
    };
    return (<AppLayout showLogo title={t.universityName} subtitle={`${t.portalSubtitle} • ${t.navCourses}`} actions={<Tooltip title={t.refresh}>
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

              {/* Student Info Card */}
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
                      {initials || 'S'}
                    </Avatar>
                    <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                      <Typography variant="h6" fontWeight={700} noWrap>
                        {studentName}
                      </Typography>
                      {major && (<Typography variant="body2" color="text.secondary" sx={{ mb: 0.75 }} noWrap>
                          {major}
                        </Typography>)}
                      <Stack direction="row" flexWrap="wrap" gap={0.75}>
                        {college && (<Chip label={college} size="small" variant="outlined" sx={{
                        borderRadius: 1.5,
                        color: 'primary.dark',
                        fontWeight: 600,
                        fontSize: '0.68rem',
                        maxWidth: '100%',
                    }}/>)}
                        {studentId && (<Chip label={studentId} size="small" variant="outlined" sx={{
                        borderRadius: 1.5,
                        color: 'text.secondary',
                        fontWeight: 600,
                        fontSize: '0.68rem',
                    }}/>)}
                      </Stack>
                    </Box>
                  </Stack>

                  <Divider sx={{ my: 2 }}/>

                  {/* Responsive Quick Stats Row */}
                  <Grid container spacing={1} alignItems="center">
                    {[
                    {
                        icon: <SchoolOutlinedIcon sx={{ color: 'primary.dark', fontSize: 22 }}/>,
                        val: courses.length,
                        label: t.coursesCount,
                        bordered: false,
                    },
                    {
                        icon: <AutoStoriesOutlinedIcon sx={{ color: 'primary.dark', fontSize: 22 }}/>,
                        val: totalCredits,
                        label: t.credits,
                        bordered: true,
                    },
                    {
                        icon: <GradeOutlinedIcon sx={{ color: 'primary.dark', fontSize: 22 }}/>,
                        val: gpa,
                        label: t.gpaLabel,
                        bordered: false,
                    },
                ].map((stat) => (<Grid key={stat.label} size={{ xs: 4 }} sx={stat.bordered
                        ? { borderInline: '1px solid', borderColor: 'divider' }
                        : undefined}>
                        <Stack direction={{ xs: 'column', sm: 'row' }} alignItems="center" justifyContent="center" spacing={{ xs: 0.25, sm: 1 }} sx={{ textAlign: { xs: 'center', sm: 'start' } }}>
                          {stat.icon}
                          <Box>
                            <Typography variant="subtitle1" fontWeight={700} lineHeight={1.1}>
                              {stat.val}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" noWrap>
                              {stat.label}
                            </Typography>
                          </Box>
                        </Stack>
                      </Grid>))}
                  </Grid>
                </CardContent>
              </Card>

              {/* Search & Filters */}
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
                        return (<Chip key={f} label={translateTypeLabel(f)} onClick={() => setSelectedFilter(f)} color={selected ? 'primary' : 'default'} variant={selected ? 'filled' : 'outlined'} sx={{
                                flexShrink: 0,
                                borderRadius: 99,
                                bgcolor: selected ? selectedPillBg(themeMode) : 'background.paper',
                                color: selected ? '#fff' : 'text.secondary',
                            }}/>);
                    })}
                  </Box>)}
              </Stack>

              {/* Section Title */}
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="subtitle2" fontWeight={700} color="text.secondary">
                  {t.enrolledCourses}
                </Typography>
                <Typography variant="caption" fontWeight={700} color="primary.dark">
                  {filteredCourses.length} {t.coursesCount}
                </Typography>
              </Box>

              {/* Courses Grid */}
              {filteredCourses.length === 0 ? (<Card sx={{ p: { xs: 4, sm: 5 }, textAlign: 'center', borderRadius: 4 }}>
                  <SchoolOutlinedIcon sx={{ fontSize: 52, color: 'text.disabled', mb: 1.5 }}/>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    {courses.length === 0 ? t.noCoursesRegistered : t.noCoursesMatch}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                    {courses.length === 0 ? t.noCoursesRegisteredSubtitle : t.noCoursesMatchSubtitle}
                  </Typography>
                  {courses.length > 0 && (<Button variant="outlined" startIcon={<RefreshRoundedIcon />} onClick={() => {
                            setSearchQuery('');
                            setSelectedFilter('All');
                        }}>
                      {t.resetFilters}
                    </Button>)}
                </Card>) : (<Grid container spacing={2.25}>
                  {filteredCourses.map((c, idx) => (<Grid key={c.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                      <CourseCard course={c} index={idx}/>
                    </Grid>))}
                </Grid>)}
            </Stack>)}
        </Container>)}
    </AppLayout>);
};
