import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Avatar, Box, Button, Card, CardActionArea, CardContent, Chip, CircularProgress, Container, Divider, Grid2 as Grid, IconButton, Snackbar, Stack, Typography, } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import AttachFileRoundedIcon from '@mui/icons-material/AttachFileRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import FileOpenRoundedIcon from '@mui/icons-material/FileOpenRounded';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import InfoOutlineRoundedIcon from '@mui/icons-material/InfoOutlined';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import PersonIcon from '@mui/icons-material/Person';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import SmartDisplayOutlinedIcon from '@mui/icons-material/SmartDisplayOutlined';
import SmartDisplayRoundedIcon from '@mui/icons-material/SmartDisplayRounded';
import AOS from 'aos';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../../components/layout/AppLayout';
import { useSettings } from '../../context/SettingsContext';
import { api, extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';
import { KColors, selectedPillBg } from '../../theme/theme';
import { openExternalUrl } from '../../utils/url';
export const CourseDetailPage = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { t, isArabic, themeMode } = useSettings();
    const isDark = themeMode === 'dark';
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedTab, setSelectedTab] = useState(0);
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [downloadedIds, setDownloadedIds] = useState(() => new Set());
    const [downloadingIds, setDownloadingIds] = useState(() => new Set());
    const [snackMsg, setSnackMsg] = useState(null);
    const loadCourse = useCallback(async (signal) => {
        if (!id)
            return;
        setLoading(true);
        setError(null);
        try {
            const data = await api.getCourseDetails(id, { signal });
            if (signal?.aborted)
                return;
            setCourse(data);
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
        void loadCourse(controller.signal);
        return () => controller.abort();
    }, [loadCourse]);
    useEffect(() => {
        AOS.refresh();
    }, [selectedTab, selectedCategory, course]);
    const categories = useMemo(() => {
        if (!course)
            return ['All'];
        return ['All', ...Array.from(new Set(course.materials.map((m) => m.type).filter(Boolean)))];
    }, [course]);
    const filteredMaterials = useMemo(() => {
        if (!course)
            return [];
        if (selectedCategory === 'All')
            return course.materials;
        return course.materials.filter((m) => m.type === selectedCategory);
    }, [course, selectedCategory]);
    const handleMaterialAction = async (mat) => {
        if (downloadingIds.has(mat.id))
            return;
        setDownloadingIds((prev) => new Set(prev).add(mat.id));
        try {
            await api.downloadCourseMaterial(course?.id || id, mat);
            const already = downloadedIds.has(mat.id);
            if (already) {
                setSnackMsg(t.openingMaterial(mat.title));
            }
            else {
                setDownloadedIds((prev) => new Set(prev).add(mat.id));
                setSnackMsg(t.downloadedMaterial(mat.title, mat.size));
            }
        }
        catch (err) {
            setSnackMsg(extractErrorMessage(err, t.anErrorOccurred));
        }
        finally {
            setDownloadingIds((prev) => {
                const next = new Set(prev);
                next.delete(mat.id);
                return next;
            });
        }
    };
    const handleOpenResource = (res) => {
        openExternalUrl(res.url);
    };
    const getFormatBadgeStyle = (format) => {
        const f = format.toUpperCase();
        if (f === 'PDF') {
            return isDark
                ? { color: '#FCA5A5', bgcolor: 'rgba(239, 68, 68, 0.18)' }
                : { color: '#DC2626', bgcolor: '#FEE2E2' };
        }
        if (f === 'ZIP' || f === 'RAR') {
            return isDark
                ? { color: '#FCD34D', bgcolor: 'rgba(245, 158, 11, 0.18)' }
                : { color: '#D97706', bgcolor: '#FEF3C7' };
        }
        return isDark
            ? { color: '#4ADE80', bgcolor: 'rgba(34, 197, 94, 0.18)' }
            : { color: KColors.primaryDark, bgcolor: KColors.primaryLight };
    };
    return (<AppLayout title={t.courseDetails} subtitle={course?.code} showBack>
      {() => (<Container maxWidth="xl" sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 } }}>
          {loading ? (<Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>) : error ? (<Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void loadCourse()}>
                  {t.retry}
                </Button>}>
              {error}
            </Alert>) : !course ? (<Card sx={{ p: 6, textAlign: 'center', borderRadius: 4 }}>
              <ErrorOutlineRoundedIcon sx={{ fontSize: 52, color: 'text.disabled', mb: 1.5 }}/>
              <Typography variant="h6" color="text.secondary">
                {t.courseNotFound}
              </Typography>
            </Card>) : (<Grid container spacing={3} alignItems="flex-start">
              {/* Left/Start Info Column (sticky on lg+) */}
              <Grid size={{ xs: 12, lg: 4 }} sx={{ position: { lg: 'sticky' }, top: { lg: 84 } }}>
                <Stack spacing={2.5}>
                  <Card data-aos="fade-up" sx={{ borderRadius: 4 }}>
                    <CardContent sx={{ p: { xs: 2.25, sm: 3 } }}>
                      <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.75 }}>
                        <Chip label={course.code} size="small" sx={{
                    bgcolor: 'primary.light',
                    color: 'primary.dark',
                    fontWeight: 700,
                    borderRadius: 1.5,
                }}/>
                        {course.type && (<Chip label={course.type} size="small" variant="outlined" sx={{ borderRadius: 1.5, color: 'text.secondary' }}/>)}
                        <Box sx={{ flexGrow: 1 }}/>
                        <Chip icon={<SchoolOutlinedIcon sx={{ fontSize: '14px !important', color: 'primary.dark' }}/>} label={`${course.credits} ${t.credits}`} size="small" variant="outlined" sx={{ borderRadius: 1.5, color: 'text.secondary' }}/>
                      </Stack>

                      <Typography variant="h5" fontWeight={700} sx={{ mb: 1.25 }}>
                        {course.title}
                      </Typography>

                      {course.professor && (<Stack direction="row" alignItems="center" spacing={1}>
                          <Avatar sx={{
                        width: 24,
                        height: 24,
                        bgcolor: 'primary.light',
                        color: 'primary.dark',
                    }}>
                            <PersonIcon sx={{ fontSize: 14 }}/>
                          </Avatar>
                          <Typography variant="body2" fontWeight={600} color="text.secondary">
                            {course.professor}
                          </Typography>
                        </Stack>)}
                    </CardContent>
                  </Card>

                  {course.description && (<Card data-aos="fade-up" data-aos-delay="50" sx={{ borderRadius: 4 }}>
                      <CardContent sx={{ p: { xs: 2.25, sm: 2.75 } }}>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
                          <InfoOutlineRoundedIcon fontSize="small" color="primary"/>
                          <Typography variant="subtitle1" fontWeight={700}>
                            {t.aboutThisCourse}
                          </Typography>
                        </Stack>
                        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                          {course.description}
                        </Typography>
                      </CardContent>
                    </Card>)}
                </Stack>
              </Grid>

              {/* Right/End Main Content Column */}
              <Grid size={{ xs: 12, lg: 8 }}>
                <Stack spacing={2.5}>
                  {/* Segmented Content Tab Chips */}
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1 }}>
                    {[
                    { idx: 0, label: t.documentsTab, count: course.materials.length },
                    { idx: 1, label: t.tabAssignments, count: course.assignments.length },
                    { idx: 2, label: t.helpingTab, count: course.helpingResources.length },
                ].map((tab) => {
                    const selected = selectedTab === tab.idx;
                    return (<Box key={tab.idx} onClick={() => setSelectedTab(tab.idx)} sx={{
                            py: { xs: 1, sm: 1.25 },
                            px: { xs: 0.75, sm: 1.5 },
                            borderRadius: 3,
                            cursor: 'pointer',
                            bgcolor: selected ? selectedPillBg(themeMode) : 'background.paper',
                            color: selected ? '#fff' : 'text.secondary',
                            border: '1px solid',
                            borderColor: selected ? selectedPillBg(themeMode) : 'divider',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: { xs: 0.5, sm: 1 },
                            transition: 'all 0.18s ease',
                        }}>
                          <Typography variant="caption" fontWeight={selected ? 700 : 600} noWrap sx={{ fontSize: { xs: '0.7rem', sm: '0.78rem' } }}>
                            {tab.label}
                          </Typography>
                          {tab.count > 0 && (<Box sx={{
                                px: 0.8,
                                py: 0.1,
                                borderRadius: 99,
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                bgcolor: selected ? 'rgba(255,255,255,0.25)' : 'background.default',
                                color: selected ? '#fff' : 'text.secondary',
                            }}>
                              {tab.count}
                            </Box>)}
                        </Box>);
                })}
                  </Box>

                  {/* Documents Tab */}
                  {selectedTab === 0 && (<Stack spacing={1.5}>
                      {categories.length > 2 && (<Box className="no-scrollbar" sx={{
                            display: 'flex',
                            gap: 1,
                            overflowX: { xs: 'auto', sm: 'visible' },
                            flexWrap: { xs: 'nowrap', sm: 'wrap' },
                            pb: { xs: 0.5, sm: 0 },
                        }}>
                          {categories.map((cat) => {
                            const selected = cat === selectedCategory;
                            return (<Chip key={cat} size="small" label={cat === 'All' ? t.all : cat} onClick={() => setSelectedCategory(cat)} sx={{
                                    flexShrink: 0,
                                    borderRadius: 99,
                                    bgcolor: selected ? selectedPillBg(themeMode) : 'background.paper',
                                    color: selected ? '#fff' : 'text.secondary',
                                    border: '1px solid',
                                    borderColor: selected ? selectedPillBg(themeMode) : 'divider',
                                }}/>);
                        })}
                        </Box>)}

                      {filteredMaterials.length === 0 ? (<Card sx={{ p: 5, textAlign: 'center', borderRadius: 3 }}>
                          <FolderOpenOutlinedIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }}/>
                          <Typography variant="body2" color="text.secondary">
                            {t.noMaterialsInCategory}
                          </Typography>
                        </Card>) : (filteredMaterials.map((mat, idx) => {
                        const badge = getFormatBadgeStyle(mat.format);
                        const isDownloaded = downloadedIds.has(mat.id);
                        return (<Card key={mat.id} data-aos="fade-up" data-aos-delay={Math.min(idx * 40, 200)} sx={{ borderRadius: 3 }}>
                              <Box sx={{
                                px: 2,
                                py: 1.5,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1.5,
                            }}>
                                <Box sx={{
                                width: 40,
                                height: 40,
                                borderRadius: 1.5,
                                bgcolor: badge.bgcolor,
                                color: badge.color,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                fontSize: '0.68rem',
                                flexShrink: 0,
                            }}>
                                  {mat.format}
                                </Box>
                                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                  <Typography variant="body2" fontWeight={700} noWrap>
                                    {mat.title}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary" noWrap>
                                    {[mat.type, mat.size, mat.date].filter(Boolean).join(' • ')}
                                  </Typography>
                                </Box>
                                <IconButton onClick={() => void handleMaterialAction(mat)} disabled={downloadingIds.has(mat.id)} color={isDownloaded ? 'primary' : 'default'} aria-label={mat.title}>
                                  {downloadingIds.has(mat.id) ? <CircularProgress size={20}/> : isDownloaded ? <FileOpenRoundedIcon /> : <DownloadRoundedIcon />}
                                </IconButton>
                              </Box>
                            </Card>);
                    }))}
                    </Stack>)}

                  {/* Assignments Tab */}
                  {selectedTab === 1 && (<Stack spacing={2}>
                      {course.assignments.length === 0 ? (<Card sx={{ p: 5, textAlign: 'center', borderRadius: 3 }}>
                          <AssignmentOutlinedIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }}/>
                          <Typography variant="body2" color="text.secondary">
                            {t.noPendingAssignmentsForCourse}
                          </Typography>
                        </Card>) : (course.assignments.map((asg, idx) => (<Card key={asg.id} data-aos="fade-up" data-aos-delay={Math.min(idx * 50, 200)} sx={{ borderRadius: 3.5 }}>
                            <CardActionArea onClick={() => navigate(`/assignment/${encodeURIComponent(asg.id)}`)} sx={{ p: 2.25 }}>
                              <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.25 }}>
                                <Chip size="small" label={asg.isProject ? t.itemTypeProject : t.itemTypeAssignment} sx={{
                            borderRadius: 1.5,
                            bgcolor: asg.isProject
                                ? isDark
                                    ? 'rgba(192, 132, 252, 0.16)'
                                    : 'rgba(147, 51, 234, 0.12)'
                                : 'primary.light',
                            color: asg.isProject
                                ? isDark
                                    ? '#D8B4FE'
                                    : '#7E22CE'
                                : 'primary.dark',
                            fontWeight: 700,
                            fontSize: '0.68rem',
                        }}/>
                                {asg.priority === 'high' && (<Chip size="small" label={t.priorityHigh} sx={{
                                borderRadius: 1.5,
                                bgcolor: 'rgba(239, 68, 68, 0.16)',
                                color: 'error.main',
                                fontWeight: 700,
                                fontSize: '0.68rem',
                            }}/>)}
                                <Box sx={{ flexGrow: 1 }}/>
                                {asg.deadline && (<Stack direction="row" alignItems="center" spacing={0.5}>
                                    <EventOutlinedIcon sx={{ fontSize: 15, color: 'text.secondary' }}/>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                      {asg.deadline}
                                    </Typography>
                                  </Stack>)}
                              </Stack>

                              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.75 }}>
                                {asg.title}
                              </Typography>

                              {asg.description && (<Typography variant="body2" color="text.secondary" sx={{
                                display: '-webkit-box',
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: 'vertical',
                                overflow: 'hidden',
                                lineHeight: 1.6,
                            }}>
                                  {asg.description}
                                </Typography>)}

                              <Divider sx={{ my: 1.5 }}/>

                              <Stack direction="row" alignItems="center">
                                {asg.attachments.length > 0 && (<Stack direction="row" alignItems="center" spacing={0.5}>
                                    <AttachFileRoundedIcon sx={{ fontSize: 15, color: 'text.secondary' }}/>
                                    <Typography variant="caption" color="text.secondary">
                                      {asg.attachments.length} {t.attachments}
                                    </Typography>
                                  </Stack>)}
                                <Box sx={{ flexGrow: 1 }}/>
                                <Stack direction="row" alignItems="center" spacing={0.5}>
                                  <Typography variant="caption" fontWeight={700} color="primary.dark">
                                    {t.viewAssignment}
                                  </Typography>
                                  {isArabic ? (<ArrowBackRoundedIcon sx={{ fontSize: 14, color: 'primary.dark' }}/>) : (<ArrowForwardRoundedIcon sx={{ fontSize: 14, color: 'primary.dark' }}/>)}
                                </Stack>
                              </Stack>
                            </CardActionArea>
                          </Card>)))}
                    </Stack>)}

                  {/* Helping Materials Tab */}
                  {selectedTab === 2 && (<Stack spacing={1.5}>
                      {course.helpingResources.length === 0 ? (<Card sx={{ p: 5, textAlign: 'center', borderRadius: 3 }}>
                          <SmartDisplayOutlinedIcon sx={{ fontSize: 48, color: 'text.disabled', mb: 1 }}/>
                          <Typography variant="body2" color="text.secondary">
                            {t.noHelpingMaterials}
                          </Typography>
                        </Card>) : (course.helpingResources.map((res) => {
                        const isYouTube = res.type.toLowerCase() === 'youtube';
                        const title = isArabic && res.titleAr ? res.titleAr : res.title;
                        const provider = isArabic && res.providerAr ? res.providerAr : res.provider;
                        const helps = isArabic && res.helpsWithAr ? res.helpsWithAr : res.helpsWith;
                        return (<Card key={res.id} sx={{ borderRadius: 3 }}>
                              <Box sx={{
                                p: 2,
                                display: 'flex',
                                flexDirection: { xs: 'column', sm: 'row' },
                                alignItems: { xs: 'stretch', sm: 'center' },
                                gap: 1.5,
                            }}>
                                <Stack direction="row" alignItems="center" spacing={1.5} sx={{ flexGrow: 1, minWidth: 0 }}>
                                  <Box sx={{
                                width: 42,
                                height: 42,
                                borderRadius: 2,
                                bgcolor: isYouTube
                                    ? isDark
                                        ? 'rgba(239, 68, 68, 0.18)'
                                        : '#FEE2E2'
                                    : 'background.default',
                                border: '1px solid',
                                borderColor: 'divider',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                color: isYouTube ? (isDark ? '#F87171' : '#DC2626') : 'primary.dark',
                                flexShrink: 0,
                            }}>
                                    {isYouTube ? <SmartDisplayRoundedIcon /> : <OpenInNewRoundedIcon />}
                                  </Box>
                                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                                    <Typography variant="body2" fontWeight={700}>
                                      {title}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary" noWrap>
                                      {provider}
                                    </Typography>
                                    {helps && (<Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.25 }}>
                                        {helps}
                                      </Typography>)}
                                  </Box>
                                </Stack>

                                <Button size="small" variant="outlined" onClick={() => handleOpenResource(res)} sx={{
                                flexShrink: 0,
                                color: isYouTube ? (isDark ? '#F87171' : '#DC2626') : 'primary.dark',
                                borderColor: 'divider',
                            }}>
                                  {isYouTube ? t.watch : t.open}
                                </Button>
                              </Box>
                            </Card>);
                    }))}
                    </Stack>)}
                </Stack>
              </Grid>
            </Grid>)}

          <Snackbar open={Boolean(snackMsg)} autoHideDuration={2500} onClose={() => setSnackMsg(null)} message={snackMsg ?? ''}/>
        </Container>)}
    </AppLayout>);
};
