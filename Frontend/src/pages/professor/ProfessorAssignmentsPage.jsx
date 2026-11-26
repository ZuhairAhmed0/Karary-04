import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, Card, CardActionArea, Chip, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Grid2 as Grid, IconButton, InputAdornment, MenuItem, Select, Snackbar, Stack, TextField, Tooltip, Typography, useMediaQuery, useTheme, } from '@mui/material';
import AddTaskOutlinedIcon from '@mui/icons-material/AddTaskOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import ClearIcon from '@mui/icons-material/Clear';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import GradeOutlinedIcon from '@mui/icons-material/GradeOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../../components/layout/AppLayout';
import { useSettings } from '../../context/SettingsContext';
import { api, extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';
export const ProfessorAssignmentsPage = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const navigate = useNavigate();
    const { t } = useSettings();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [submissions, setSubmissions] = useState([]);
    const [classes, setClasses] = useState([]);
    const [selectedStatus, setSelectedStatus] = useState('All');
    const [selectedCourse, setSelectedCourse] = useState('All Courses');
    const [searchQuery, setSearchQuery] = useState('');
    // Create Assignment dialog state
    const [createOpen, setCreateOpen] = useState(false);
    const [newTitle, setNewTitle] = useState('');
    const [newDesc, setNewDesc] = useState('');
    const [newCourseId, setNewCourseId] = useState('');
    const [newDeadline, setNewDeadline] = useState(() => {
        const d = new Date(Date.now() + 14 * 86400000);
        return d.toISOString().slice(0, 10);
    });
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState(null);
    const [snackMsg, setSnackMsg] = useState(null);
    const loadData = useCallback(async (signal) => {
        setLoading(true);
        setError(null);
        try {
            const [subs, cls] = await Promise.all([
                api.getProfessorSubmissions({ signal }),
                api.getProfessorClasses({ signal }),
            ]);
            if (signal?.aborted)
                return;
            setSubmissions(subs);
            setClasses(cls);
            if (cls.length > 0) {
                setNewCourseId((prev) => prev || cls[0].id || cls[0].code);
            }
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
    const courseOptions = useMemo(() => {
        const set = new Set();
        classes.forEach((c) => {
            if (c.code)
                set.add(c.title ? `${c.code} • ${c.title}` : c.code);
        });
        submissions.forEach((s) => {
            if (s.course && !Array.from(set).some((x) => x.startsWith(s.course))) {
                set.add(s.course);
            }
        });
        return ['All Courses', ...Array.from(set)];
    }, [classes, submissions]);
    const filteredSubmissions = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return submissions.filter((s) => {
            if (selectedStatus === 'Pending' && s.isGraded)
                return false;
            if (selectedStatus === 'Graded' && !s.isGraded)
                return false;
            if (selectedCourse !== 'All Courses') {
                const codePrefix = selectedCourse.split(' • ')[0];
                if (!s.course.startsWith(codePrefix) && s.classCode !== codePrefix)
                    return false;
            }
            if (!q)
                return true;
            return (s.studentName.toLowerCase().includes(q) ||
                s.assignmentTitle.toLowerCase().includes(q) ||
                s.studentId.toLowerCase().includes(q));
        });
    }, [submissions, selectedStatus, selectedCourse, searchQuery]);
    const pendingCount = useMemo(() => submissions.filter((s) => !s.isGraded).length, [submissions]);
    const gradedCount = useMemo(() => submissions.filter((s) => s.isGraded).length, [submissions]);
    const handleCreateAssignment = async () => {
        if (!newTitle.trim() || !newCourseId)
            return;
        setCreating(true);
        setCreateError(null);
        try {
            await api.createAssignment({
                courseId: newCourseId,
                assignmentName: newTitle.trim(),
                description: newDesc.trim(),
                deadline: new Date(`${newDeadline}T23:59:00Z`).toISOString(),
                credits: 2,
            });
            setCreateOpen(false);
            setNewTitle('');
            setNewDesc('');
            setSnackMsg(t.assignmentCreatedSuccess);
            await loadData();
        }
        catch (err) {
            setCreateError(extractErrorMessage(err, t.anErrorOccurred));
        }
        finally {
            setCreating(false);
        }
    };
    return (<AppLayout title={t.navAssignmentsReview} subtitle={t.manageAndGradeAssignments} actions={<Tooltip title={t.createAssignment}>
          <IconButton color="primary" onClick={() => setCreateOpen(true)}>
            <AddTaskOutlinedIcon />
          </IconButton>
        </Tooltip>}>
      {() => (<Container maxWidth="xl" sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 } }}>
          {loading ? (<Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>) : (<Stack spacing={2.5}>
              {error && (<Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void loadData()}>
                      {t.retry}
                    </Button>}>
                  {error}
                </Alert>)}

              {/* Summary Metric Filter Cards */}
              <Grid container spacing={{ xs: 1, sm: 1.75 }}>
                {[
                    {
                        key: 'Pending',
                        label: t.pendingSubmissions,
                        val: pendingCount,
                        color: theme.palette.warning.main,
                    },
                    {
                        key: 'Graded',
                        label: t.gradedSubmissions,
                        val: gradedCount,
                        color: theme.palette.success.main,
                    },
                    {
                        key: 'All',
                        label: t.allSubmissions,
                        val: submissions.length,
                        color: theme.palette.primary.dark,
                    },
                ].map((m) => {
                    const selected = selectedStatus === m.key;
                    return (<Grid key={m.key} size={{ xs: 4 }}>
                      <Card onClick={() => setSelectedStatus(m.key)} sx={{
                            cursor: 'pointer',
                            borderRadius: 3,
                            textAlign: 'center',
                            py: { xs: 1.1, sm: 1.75 },
                            px: 1,
                            bgcolor: selected ? `${m.color}14` : 'background.paper',
                            border: selected ? `1.5px solid ${m.color}` : undefined,
                        }}>
                        <Typography variant={isMobile ? 'h6' : 'h5'} fontWeight={700} sx={{ color: m.color }}>
                          {m.val}
                        </Typography>
                        <Typography variant="caption" fontWeight={selected ? 700 : 500} sx={{
                            color: selected ? m.color : 'text.secondary',
                            fontSize: { xs: '0.68rem', sm: '0.78rem' },
                        }} noWrap>
                          {m.label}
                        </Typography>
                      </Card>
                    </Grid>);
                })}
              </Grid>

              {/* Controls: Course Selector, Search & Create Button */}
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                {courseOptions.length > 1 && (<Select size="small" value={selectedCourse} onChange={(e) => setSelectedCourse(e.target.value)} sx={{ minWidth: { sm: 220 }, bgcolor: 'background.paper', borderRadius: 3 }}>
                    {courseOptions.map((c) => (<MenuItem key={c} value={c}>
                        {c === 'All Courses' ? t.allCourses : c}
                      </MenuItem>))}
                  </Select>)}

                <TextField fullWidth size="small" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder={t.searchSubmissionsHint} InputProps={{
                    startAdornment: (<InputAdornment position="start">
                        <SearchIcon fontSize="small" color="action"/>
                      </InputAdornment>),
                    endAdornment: searchQuery ? (<InputAdornment position="end">
                        <IconButton size="small" onClick={() => setSearchQuery('')}>
                          <ClearIcon fontSize="small"/>
                        </IconButton>
                      </InputAdornment>) : null,
                }}/>

                <Button variant="contained" startIcon={<AddTaskOutlinedIcon fontSize="small"/>} onClick={() => setCreateOpen(true)} sx={{ flexShrink: 0, display: { xs: 'none', md: 'inline-flex' } }}>
                  {t.createAssignment}
                </Button>
              </Stack>

              {/* Submissions Grid */}
              {filteredSubmissions.length === 0 ? (<Card sx={{ p: 6, textAlign: 'center', borderRadius: 4 }}>
                  <FactCheckOutlinedIcon sx={{ fontSize: 52, color: 'text.disabled', mb: 1.5 }}/>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    {submissions.length === 0 ? t.noSubmissionsYet : t.noMatchingSubmissions}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {submissions.length === 0
                        ? t.noSubmissionsSubtitle
                        : t.noMatchingSubmissionsSubtitle}
                  </Typography>
                </Card>) : (<Grid container spacing={2}>
                  {filteredSubmissions.map((item) => (<Grid key={item.id} size={{ xs: 12, lg: 6 }}>
                      <Card sx={{ height: '100%', borderRadius: 3.5 }}>
                        <CardActionArea onClick={() => navigate(`/prof/assignment-review/${encodeURIComponent(item.id)}`)} sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'stretch', justifyContent: 'space-between' }}>
                          <Box>
                            <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                              {item.course && (<Chip label={item.course} size="small" sx={{
                                bgcolor: 'primary.light',
                                color: 'primary.dark',
                                fontWeight: 700,
                                borderRadius: 1.5,
                                fontSize: '0.7rem',
                            }}/>)}
                              <Typography variant="body2" fontWeight={700} noWrap sx={{ flexGrow: 1 }}>
                                {item.assignmentTitle}
                              </Typography>
                              <Chip size="small" label={item.isGraded
                            ? `${t.graded}: ${item.grade}/${item.maxScore}`
                            : t.pending} sx={{
                            borderRadius: 99,
                            bgcolor: item.isGraded
                                ? 'rgba(34, 197, 94, 0.16)'
                                : 'rgba(245, 158, 11, 0.16)',
                            color: item.isGraded
                                ? theme.palette.success.main
                                : theme.palette.warning.main,
                            fontWeight: 700,
                            fontSize: '0.7rem',
                        }}/>
                            </Stack>

                            <Stack direction="row" alignItems="center" spacing={1.25} sx={{ mb: 1.5 }}>
                              <Avatar sx={{
                            width: 34,
                            height: 34,
                            bgcolor: 'background.default',
                            color: 'text.primary',
                            fontWeight: 700,
                            fontSize: '0.8rem',
                        }}>
                                {item.studentName?.[0]?.toUpperCase() || 'S'}
                              </Avatar>
                              <Box sx={{ minWidth: 0 }}>
                                <Typography variant="body2" fontWeight={600} noWrap>
                                  {item.studentName || t.student}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" noWrap>
                                  {[
                            item.studentId ? `${t.studentIdTitle}: ${item.studentId}` : '',
                            item.submittedAt,
                        ]
                            .filter(Boolean)
                            .join(' • ')}
                                </Typography>
                              </Box>
                            </Stack>
                          </Box>

                          <Box>
                            <Divider sx={{ my: 1.25 }}/>
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <PictureAsPdfOutlinedIcon sx={{ fontSize: 17, color: 'error.main' }}/>
                              <Typography variant="caption" color="text.secondary" noWrap sx={{ flexGrow: 1 }}>
                                {item.fileSize ? `${item.fileName} (${item.fileSize})` : item.fileName}
                              </Typography>
                              <Button size="small" variant="outlined" sx={{ borderColor: 'divider', color: 'primary.dark', py: 0.25, flexShrink: 0 }}>
                                {item.isGraded ? t.viewGrade : t.reviewAndGrade}
                              </Button>
                            </Stack>
                          </Box>
                        </CardActionArea>
                      </Card>
                    </Grid>))}
                </Grid>)}
            </Stack>)}

          {/* Create Assignment Dialog */}
          <Dialog open={createOpen} fullScreen={isMobile} onClose={creating ? undefined : () => setCreateOpen(false)} maxWidth="xs" fullWidth>
            <DialogTitle fontWeight={700}>{t.createAssignment}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                {classes.length > 0 && (<Select size="small" fullWidth value={newCourseId} onChange={(e) => setNewCourseId(e.target.value)} disabled={creating}>
                    {classes.map((c) => (<MenuItem key={c.id || c.code} value={c.id || c.code}>
                        {c.code} • {c.title}
                      </MenuItem>))}
                  </Select>)}
                <TextField fullWidth size="small" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder={t.assignmentTitleHint} disabled={creating}/>
                <TextField fullWidth size="small" multiline rows={3} value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder={t.assignmentInstructionsHint} disabled={creating}/>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                  <TextField fullWidth size="small" type="date" value={newDeadline} onChange={(e) => setNewDeadline(e.target.value)} disabled={creating} InputProps={{
                startAdornment: (<InputAdornment position="start">
                          <CalendarMonthOutlinedIcon fontSize="small"/>
                        </InputAdornment>),
            }}/>
                  <Chip icon={<GradeOutlinedIcon fontSize="small"/>} label={t.maxPoints} variant="outlined"/>
                </Stack>
                {createError && <Alert severity="error">{createError}</Alert>}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button onClick={() => setCreateOpen(false)} disabled={creating}>
                {t.cancel}
              </Button>
              <Button variant="contained" onClick={() => void handleCreateAssignment()} disabled={creating || !newTitle.trim() || !newCourseId}>
                {t.createAssignment}
              </Button>
            </DialogActions>
          </Dialog>

          <Snackbar open={Boolean(snackMsg)} autoHideDuration={2500} onClose={() => setSnackMsg(null)} message={snackMsg ?? ''}/>
        </Container>)}
    </AppLayout>);
};
