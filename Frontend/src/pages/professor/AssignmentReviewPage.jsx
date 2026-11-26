import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Avatar, Box, Button, Card, CardActionArea, CardContent, Chip, CircularProgress, Container, Dialog, DialogActions, DialogContent, Divider, Grid2 as Grid, IconButton, Snackbar, Stack, TextField, Typography, useMediaQuery, useTheme, } from '@mui/material';
import DomainRoundedIcon from '@mui/icons-material/DomainRounded';
import DownloadOutlinedIcon from '@mui/icons-material/DownloadOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import InfoOutlineIcon from '@mui/icons-material/InfoOutlined';
import LayersRoundedIcon from '@mui/icons-material/LayersRounded';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../../components/layout/AppLayout';
import { useSettings } from '../../context/SettingsContext';
import { api, extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';
import { openExternalUrl } from '../../utils/url';
export const AssignmentReviewPage = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const { id } = useParams();
    const navigate = useNavigate();
    const { t } = useSettings();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [submission, setSubmission] = useState(null);
    const [grade, setGrade] = useState('');
    const [feedback, setFeedback] = useState('');
    const [saving, setSaving] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [snackMsg, setSnackMsg] = useState(null);
    const navTimerRef = useRef(null);
    const loadSubmission = useCallback(async (signal) => {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const sub = await api.getProfessorSubmissionDetails(id, { signal });
            if (signal?.aborted)
                return;
            setSubmission(sub);
            if (sub) {
                setGrade(sub.grade || '');
                setFeedback(sub.feedback || '');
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
    }, [id, t.anErrorOccurred]);
    useEffect(() => {
        const controller = new AbortController();
        void loadSubmission(controller.signal);
        return () => {
            controller.abort();
            if (navTimerRef.current)
                window.clearTimeout(navTimerRef.current);
        };
    }, [loadSubmission]);
    const handleSaveGrade = async () => {
        if (!id)
            return;
        setSaving(true);
        setError(null);
        try {
            await api.gradeSubmission(id, grade.trim(), feedback.trim());
            setSnackMsg(t.gradeSavedSuccess);
            navTimerRef.current = window.setTimeout(() => navigate(-1), 600);
        }
        catch (err) {
            setError(extractErrorMessage(err, t.anErrorOccurred));
        }
        finally {
            setSaving(false);
        }
    };
    return (<AppLayout title={t.reviewAssignment} subtitle={submission?.course} showBack>
      {() => (<Container maxWidth="xl" sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 } }}>
          {loading ? (<Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>) : (<Stack spacing={2.5}>
              {error && <Alert severity="error">{error}</Alert>}

              <Grid container spacing={3} alignItems="flex-start">
                {/* Student & File Info Column */}
                <Grid size={{ xs: 12, lg: 5 }}>
                  <Stack spacing={2.5}>
                    <Card sx={{ borderRadius: 3.5 }}>
                      <CardActionArea onClick={() => setProfileOpen(true)} sx={{ p: 2.25, display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar sx={{
                    width: 46,
                    height: 46,
                    bgcolor: 'background.default',
                    color: 'text.primary',
                    fontWeight: 700,
                }}>
                          {submission?.studentName?.[0]?.toUpperCase() || 'S'}
                        </Avatar>
                        <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                          <Stack direction="row" alignItems="center" spacing={0.75}>
                            <Typography variant="subtitle1" fontWeight={700} noWrap>
                              {submission?.studentName || `Student #${id}`}
                            </Typography>
                            <InfoOutlineIcon sx={{ fontSize: 15, color: 'primary.dark' }}/>
                          </Stack>
                          <Typography variant="caption" color="text.secondary" noWrap>
                            {[
                    submission?.studentId ? `${t.studentIdTitle}: ${submission.studentId}` : '',
                    submission?.course,
                ]
                    .filter(Boolean)
                    .join(' • ')}
                          </Typography>
                        </Box>
                        <Chip label={t.submissionLabel} size="small" sx={{
                    bgcolor: 'primary.light',
                    color: 'primary.dark',
                    fontWeight: 700,
                    borderRadius: 1.5,
                }}/>
                      </CardActionArea>
                    </Card>

                    <Box>
                      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
                        {t.submittedFile}
                      </Typography>
                      <Card sx={{ borderRadius: 3 }}>
                        <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.75 }}>
                          <Box sx={{
                    width: 38,
                    height: 38,
                    borderRadius: 1.5,
                    bgcolor: 'rgba(239, 68, 68, 0.14)',
                    color: 'error.main',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: 800,
                    fontSize: '0.68rem',
                    flexShrink: 0,
                }}>
                            PDF
                          </Box>
                          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={700} noWrap>
                              {submission?.fileName || `submission_${id}.pdf`}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" noWrap>
                              {[submission?.fileSize, submission?.submittedAt]
                    .filter(Boolean)
                    .join(' • ')}
                            </Typography>
                          </Box>
                          <IconButton color="primary" aria-label={submission?.fileName || 'Download submission'} onClick={() => {
                    openExternalUrl(submission?.fileUrl);
                    setSnackMsg(t.openingMaterial(submission?.fileName || 'file'));
                }}>
                            <DownloadOutlinedIcon />
                          </IconButton>
                        </Box>
                      </Card>
                    </Box>

                    {submission?.notes && (<Card sx={{ borderRadius: 3.5 }}>
                        <CardContent sx={{ p: 2.25 }}>
                          <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                            {t.assignmentScopeTitle}
                          </Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                            {submission.notes}
                          </Typography>
                        </CardContent>
                      </Card>)}
                  </Stack>
                </Grid>

                {/* Grading & Feedback Form Column */}
                <Grid size={{ xs: 12, lg: 7 }}>
                  <Card sx={{ borderRadius: 3.5 }}>
                    <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                        {t.gradeLabel}
                      </Typography>
                      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 3 }}>
                        <TextField type="number" value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="--" inputProps={{
                    min: 0,
                    max: Number(submission?.maxScore || 100),
                    style: { textAlign: 'center', fontWeight: 700, fontSize: '1.25rem' },
                }} sx={{ width: 100 }}/>
                        <Typography variant="body2" color="text.secondary">
                          {t.maxPointsLabel(submission?.maxScore || '100')}
                        </Typography>
                      </Stack>

                      <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                        {t.feedbackLabel}
                      </Typography>
                      <TextField fullWidth multiline rows={5} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder={t.feedbackHint} sx={{ mb: 3 }}/>

                      <Button fullWidth variant="contained" size="large" disabled={saving} onClick={() => void handleSaveGrade()}>
                        {saving ? (<CircularProgress size={22} sx={{ color: '#fff' }}/>) : (t.submitGrade)}
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            </Stack>)}

          {/* Student Profile Dialog */}
          <Dialog open={profileOpen} fullScreen={isMobile} onClose={() => setProfileOpen(false)} maxWidth="xs" fullWidth>
            <DialogContent sx={{ p: 3 }}>
              <Stack direction="row" alignItems="center" spacing={2} sx={{ mb: 2 }}>
                <Avatar sx={{
                width: 54,
                height: 54,
                bgcolor: 'primary.light',
                color: 'primary.dark',
                fontWeight: 700,
            }}>
                  {submission?.studentName?.[0]?.toUpperCase() || 'S'}
                </Avatar>
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="subtitle1" fontWeight={700} noWrap>
                    {submission?.studentName}
                  </Typography>
                  <Typography variant="caption" color="primary.dark" fontWeight={700}>
                    {t.studentIdTitle}: {submission?.studentId || '—'}
                  </Typography>
                </Box>
                <Chip label={t.active} size="small" sx={{ bgcolor: 'primary.light', color: 'primary.dark', fontWeight: 700 }}/>
              </Stack>

              <Divider sx={{ mb: 2 }}/>

              <Stack spacing={1.25}>
                {[
                {
                    icon: <DomainRoundedIcon fontSize="small" color="action"/>,
                    label: t.facultyLabel,
                    value: submission?.college || t.facultyNameDefault,
                },
                {
                    icon: <SchoolRoundedIcon fontSize="small" color="action"/>,
                    label: t.majorLabel,
                    value: submission?.major || t.departmentNameDefault,
                },
                {
                    icon: <LayersRoundedIcon fontSize="small" color="action"/>,
                    label: t.levelLabel,
                    value: submission?.level || '—',
                },
                {
                    icon: <EmailOutlinedIcon fontSize="small" color="action"/>,
                    label: t.contactEmail,
                    value: submission?.email || '—',
                },
                {
                    icon: <PhoneOutlinedIcon fontSize="small" color="action"/>,
                    label: t.phoneLabel,
                    value: submission?.phone || '—',
                },
            ].map((row) => (<Stack key={row.label} direction="row" alignItems="center" spacing={1}>
                    {row.icon}
                    <Typography variant="caption" color="text.secondary">
                      {row.label}:
                    </Typography>
                    <Typography variant="body2" fontWeight={600} noWrap>
                      {row.value}
                    </Typography>
                  </Stack>))}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button variant="contained" fullWidth onClick={() => setProfileOpen(false)}>
                {t.close}
              </Button>
            </DialogActions>
          </Dialog>

          <Snackbar open={Boolean(snackMsg)} autoHideDuration={2500} onClose={() => setSnackMsg(null)} message={snackMsg ?? ''}/>
        </Container>)}
    </AppLayout>);
};
