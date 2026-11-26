import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Checkbox, Chip, CircularProgress, Container, Divider, FormControlLabel, Grid2 as Grid, LinearProgress, Snackbar, Stack, TextField, Typography, useTheme, } from '@mui/material';
import AssignmentRoundedIcon from '@mui/icons-material/AssignmentRounded';
import AttachFileRoundedIcon from '@mui/icons-material/AttachFileRounded';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import { useParams } from 'react-router-dom';
import { AppLayout } from '../../components/layout/AppLayout';
import { useSettings } from '../../context/SettingsContext';
import { api, extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';
import { KColors } from '../../theme/theme';
import { openExternalUrl } from '../../utils/url';
export const AssignmentDetailPage = () => {
    const theme = useTheme();
    const { id } = useParams();
    const { t } = useSettings();
    const [assignment, setAssignment] = useState(null);
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedFile, setSelectedFile] = useState(null);
    const [notes, setNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [submitError, setSubmitError] = useState(null);
    const [snackMsg, setSnackMsg] = useState(null);
    const fileInputRef = useRef(null);
    const loadData = useCallback(async (signal) => {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const task = await api.getAssignmentDetails(id, { signal });
            if (signal?.aborted)
                return;
            setAssignment(task);
            if (task?.course) {
                try {
                    const allCourses = await api.getCourses({ signal });
                    if (signal?.aborted)
                        return;
                    const found = allCourses.find((c) => c.code.toLowerCase() === task.course.toLowerCase() ||
                        c.id.toLowerCase() === task.course.toLowerCase());
                    setCourse(found ?? null);
                }
                catch {
                    // ignore
                }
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
        void loadData(controller.signal);
        return () => controller.abort();
    }, [loadData]);
    const toggleChecklist = (itemId) => {
        setAssignment((prev) => {
            if (!prev)
                return prev;
            return {
                ...prev,
                checklist: prev.checklist.map((item) => item.id === itemId ? { ...item, completed: !item.completed } : item),
            };
        });
    };
    const handleSubmitAssignment = async () => {
        if (!selectedFile || !assignment)
            return;
        setSubmitting(true);
        setSubmitError(null);
        setUploadProgress(0);
        try {
            const res = await api.submitAssignment(assignment.id, {
                file: selectedFile,
                notes,
                onProgress: setUploadProgress,
            });
            setSelectedFile(null);
            setNotes('');
            setUploadProgress(0);
            if (fileInputRef.current)
                fileInputRef.current.value = '';
            if (res?.submission) {
                setAssignment((prev) => (prev ? { ...prev, mySubmission: res.submission } : prev));
            }
            setSnackMsg(t.assignmentSubmittedSuccess);
        }
        catch (err) {
            setSubmitError(extractErrorMessage(err, t.anErrorOccurred));
        }
        finally {
            setSubmitting(false);
        }
    };
    const priorityColor = assignment?.priority === 'high'
        ? theme.palette.error.main
        : assignment?.priority === 'medium'
            ? theme.palette.warning.main
            : theme.palette.primary.dark;
    const priorityLabel = assignment?.priority === 'high'
        ? t.priorityHigh
        : assignment?.priority === 'medium'
            ? t.priorityMed
            : t.priorityLow;
    return (<AppLayout title={t.assignmentDetails} subtitle={course?.code || assignment?.course} showBack>
      {() => (<Container maxWidth="xl" sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 } }}>
          {loading ? (<Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>) : error ? (<Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void loadData()}>
                  {t.retry}
                </Button>}>
              {error}
            </Alert>) : !assignment ? (<Card sx={{ p: 6, textAlign: 'center', borderRadius: 4 }}>
              <ErrorOutlineRoundedIcon sx={{ fontSize: 52, color: 'text.disabled', mb: 1.5 }}/>
              <Typography variant="h6" color="text.secondary">
                {t.assignmentNotFound}
              </Typography>
            </Card>) : (<Grid container spacing={3} alignItems="flex-start">
              {/* Main Post Body */}
              <Grid size={{ xs: 12, lg: 8 }}>
                <Card data-aos="fade-up" sx={{ borderRadius: 4 }}>
                  <CardContent sx={{ p: { xs: 2.25, sm: 3.5 } }}>
                    <Stack direction="row" alignItems="center" spacing={2}>
                      <Box sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 2.5,
                    bgcolor: 'primary.light',
                    color: 'primary.dark',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                }}>
                        <AssignmentRoundedIcon />
                      </Box>
                      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                        <Typography variant="subtitle1" fontWeight={700} noWrap>
                          {course?.title || assignment.course}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" noWrap>
                          {[course?.code || assignment.course, course?.professor]
                    .filter(Boolean)
                    .join(' • ')}
                        </Typography>
                      </Box>
                      <Chip label={priorityLabel} size="small" sx={{
                    bgcolor: `${priorityColor}1A`,
                    color: priorityColor,
                    border: `1px solid ${priorityColor}4D`,
                    fontWeight: 700,
                    borderRadius: 99,
                }}/>
                    </Stack>

                    <Divider sx={{ my: 2.25 }}/>

                    <Typography variant="h5" fontWeight={700} sx={{ mb: 2, lineHeight: 1.4 }}>
                      {assignment.title}
                    </Typography>

                    <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                      {t.assignmentScopeTitle}
                    </Typography>
                    <Typography variant="body1" sx={{ whiteSpace: 'pre-line', lineHeight: 1.8, userSelect: 'text' }}>
                      {assignment.description || t.noAdditionalDetails}
                    </Typography>
                  </CardContent>
                </Card>

                {/* Student Submission Card */}
                <Card data-aos="fade-up" data-aos-delay="60" sx={{ borderRadius: 4, mt: 2.5 }}>
                  <CardContent sx={{ p: { xs: 2.25, sm: 3.5 } }}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1} sx={{ mb: 2 }}>
                      <Typography variant="h6" fontWeight={700}>
                        {t.yourSubmission}
                      </Typography>
                      {assignment.mySubmission && (<Chip size="small" icon={<CheckCircleOutlineRoundedIcon />} label={assignment.mySubmission.isGraded
                    ? `${t.gradedLabel}: ${assignment.mySubmission.grade || '—'} / ${assignment.mySubmission.maxScore || '100'}`
                    : t.pendingReviewLabel} color={assignment.mySubmission.isGraded ? 'success' : 'primary'} variant="outlined" sx={{ fontWeight: 700, borderRadius: 99 }}/>)}
                    </Stack>

                    {assignment.mySubmission && (<Box sx={{
                    p: 2,
                    mb: assignment.mySubmission.isGraded ? 0 : 2.5,
                    borderRadius: 3,
                    bgcolor: 'background.default',
                    border: '1px solid',
                    borderColor: 'divider',
                }}>
                        <Stack direction="row" alignItems="center" spacing={1.5}>
                          <AttachFileRoundedIcon color="primary" fontSize="small"/>
                          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={700} noWrap>
                              {assignment.mySubmission.fileName}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {[assignment.mySubmission.fileSize, `${t.submittedAtLabel}: ${assignment.mySubmission.submittedAt}`]
                    .filter(Boolean)
                    .join(' • ')}
                            </Typography>
                          </Box>
                          {assignment.mySubmission.fileUrl && (<Button size="small" variant="outlined" startIcon={<DownloadRoundedIcon />} onClick={() => openExternalUrl(`${assignment.mySubmission.fileUrl}?download=1`)}>
                              {t.download}
                            </Button>)}
                        </Stack>
                        {assignment.mySubmission.notes && (<Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, whiteSpace: 'pre-line' }}>
                            {assignment.mySubmission.notes}
                          </Typography>)}
                        {assignment.mySubmission.isGraded && assignment.mySubmission.feedback && (<Alert severity="info" sx={{ mt: 1.5, borderRadius: 2 }}>
                            <Typography variant="caption" fontWeight={700} sx={{ display: 'block' }}>
                              {t.feedbackLabel}
                            </Typography>
                            {assignment.mySubmission.feedback}
                          </Alert>)}
                      </Box>)}

                    {!assignment.mySubmission?.isGraded && (<Stack spacing={2}>
                        <input ref={fileInputRef} type="file" hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.zip,.rar,.txt" onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}/>

                        <Box onClick={() => !submitting && fileInputRef.current?.click()} sx={{
                    p: 3,
                    borderRadius: 3,
                    border: '1.5px dashed',
                    borderColor: selectedFile ? 'primary.main' : 'divider',
                    bgcolor: 'background.default',
                    textAlign: 'center',
                    cursor: submitting ? 'default' : 'pointer',
                    '&:hover': submitting ? undefined : { borderColor: 'primary.main' },
                }}>
                          <FileUploadOutlinedIcon color="primary" sx={{ fontSize: 32, mb: 0.5 }}/>
                          <Typography variant="body2" fontWeight={700} sx={{ display: 'block' }}>
                            {selectedFile ? selectedFile.name : t.selectFileHint}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {t.maxFileSizeHint}
                          </Typography>
                        </Box>

                        <TextField fullWidth multiline minRows={2} size="small" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t.submissionNotesHint} disabled={submitting}/>

                        {submitting && (<LinearProgress variant={uploadProgress > 0 ? 'determinate' : 'indeterminate'} value={uploadProgress} sx={{ borderRadius: 99, height: 6 }}/>)}

                        {submitError && <Alert severity="error">{submitError}</Alert>}

                        <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                          <Button variant="contained" size="large" startIcon={submitting ? <CircularProgress size={18} sx={{ color: '#fff' }}/> : <SendRoundedIcon />} disabled={submitting || !selectedFile} onClick={() => void handleSubmitAssignment()}>
                            {assignment.mySubmission ? t.resubmitAssignment : t.submitAssignment}
                          </Button>
                        </Box>
                      </Stack>)}
                  </CardContent>
                </Card>
              </Grid>

              {/* Sidebar: Meta, Checklist, Attachments */}
              <Grid size={{ xs: 12, lg: 4 }} sx={{ position: { lg: 'sticky' }, top: { lg: 84 } }}>
                <Stack spacing={2.5}>
                  {/* Meta Highlights */}
                  <Card sx={{ borderRadius: 4 }}>
                    <CardContent sx={{ p: 2.5 }}>
                      <Stack spacing={1.25}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <EventOutlinedIcon fontSize="small" color="primary"/>
                          <Typography variant="body2" fontWeight={700}>
                            {t.dueLabel}: {assignment.deadline || '—'}
                          </Typography>
                        </Stack>
                        {assignment.daysLeft && (<Stack direction="row" alignItems="center" spacing={1}>
                            <ScheduleRoundedIcon fontSize="small" color="action"/>
                            <Typography variant="caption" color="text.secondary" fontWeight={600}>
                              {assignment.daysLeft}
                            </Typography>
                          </Stack>)}
                      </Stack>
                    </CardContent>
                  </Card>

                  {/* Interactive Checklist */}
                  {assignment.checklist.length > 0 && (<Card sx={{ borderRadius: 4 }}>
                      <CardContent sx={{ p: 2.5 }}>
                        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1 }}>
                          {t.checklist}
                        </Typography>
                        <Stack spacing={0.5}>
                          {assignment.checklist.map((item) => (<FormControlLabel key={item.id} control={<Checkbox checked={item.completed} onChange={() => toggleChecklist(item.id)}/>} label={<Typography variant="body2" sx={{
                                textDecoration: item.completed ? 'line-through' : 'none',
                                color: item.completed ? 'text.secondary' : 'text.primary',
                            }}>
                                  {item.text}
                                </Typography>}/>))}
                        </Stack>
                      </CardContent>
                    </Card>)}

                  {/* Attachments */}
                  {assignment.attachments.length > 0 && (<Card sx={{ borderRadius: 4 }}>
                      <CardContent sx={{ p: 2.5 }}>
                        <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 1.25 }}>
                          {t.attachments}
                        </Typography>
                        <Stack spacing={1}>
                          {assignment.attachments.map((att, idx) => (<Box key={idx} onClick={() => openExternalUrl(att.url)} sx={{
                            p: 1.5,
                            borderRadius: 2.5,
                            bgcolor: 'background.default',
                            border: '1px solid',
                            borderColor: 'divider',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            cursor: att.url ? 'pointer' : 'default',
                            '&:hover': att.url ? { borderColor: KColors.primary } : undefined,
                        }}>
                              <Box sx={{
                            p: 1,
                            borderRadius: 1.5,
                            bgcolor: 'primary.light',
                            color: 'primary.dark',
                            display: 'flex',
                        }}>
                                <AttachFileRoundedIcon fontSize="small"/>
                              </Box>
                              <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                <Typography variant="body2" fontWeight={600} noWrap>
                                  {att.name}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {att.size}
                                </Typography>
                              </Box>
                              <DownloadRoundedIcon fontSize="small" color="primary"/>
                            </Box>))}
                        </Stack>
                      </CardContent>
                    </Card>)}
                </Stack>
              </Grid>
            </Grid>)}
          <Snackbar open={Boolean(snackMsg)} autoHideDuration={3000} onClose={() => setSnackMsg(null)} message={snackMsg ?? ''}/>
        </Container>)}
    </AppLayout>);
};
