import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Box, Button, Card, CardActionArea, CardContent, Chip, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, Grid2 as Grid, IconButton, LinearProgress, Snackbar, Stack, Tooltip, Typography, useMediaQuery, useTheme, } from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import FileUploadOutlinedIcon from '@mui/icons-material/FileUploadOutlined';
import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import UploadFileOutlinedIcon from '@mui/icons-material/UploadFileOutlined';
import { useParams } from 'react-router-dom';
import { AppLayout } from '../../components/layout/AppLayout';
import { useSettings } from '../../context/SettingsContext';
import { api, extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';
import { selectedPillBg } from '../../theme/theme';
import { openExternalUrl } from '../../utils/url';
const CATEGORIES = ['All', 'Lectures', 'Labs', 'References'];
const UPLOAD_CATEGORIES = ['Lectures', 'Labs', 'References'];
export const ProfessorMaterialsPage = () => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const { id } = useParams();
    const activeCode = id || 'Course';
    const { t, isArabic, themeMode } = useSettings();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [classInfo, setClassInfo] = useState(null);
    const [materials, setMaterials] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('All');
    // Upload dialog state
    const [uploadOpen, setUploadOpen] = useState(false);
    const [uploadCategory, setUploadCategory] = useState('Lectures');
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState(null);
    const [snackMsg, setSnackMsg] = useState(null);
    const fileInputRef = useRef(null);
    const loadData = useCallback(async (signal) => {
        setLoading(true);
        setError(null);
        try {
            const [classes, mats] = await Promise.all([
                api.getProfessorClasses({ signal }),
                api.getProfessorMaterials(activeCode, { signal }),
            ]);
            if (signal?.aborted)
                return;
            const match = classes.find((c) => c.code.toLowerCase() === activeCode.toLowerCase() ||
                c.id.toLowerCase() === activeCode.toLowerCase()) ?? null;
            setClassInfo(match);
            setMaterials(mats);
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
    }, [activeCode, t.anErrorOccurred]);
    useEffect(() => {
        const controller = new AbortController();
        void loadData(controller.signal);
        return () => controller.abort();
    }, [loadData]);
    const filteredMaterials = useMemo(() => {
        if (selectedCategory === 'All')
            return materials;
        return materials.filter((m) => m.category.toLowerCase() === selectedCategory.toLowerCase());
    }, [materials, selectedCategory]);
    const handleUpload = async () => {
        if (!selectedFile)
            return;
        const derivedTitle = selectedFile.name.replace(/\.[^/.]+$/, '').trim() || selectedFile.name;
        setUploading(true);
        setUploadError(null);
        setUploadProgress(0);
        try {
            await api.uploadCourseMaterial({
                courseId: classInfo?.id || activeCode,
                title: derivedTitle,
                category: uploadCategory,
                file: selectedFile,
                onProgress: setUploadProgress,
            });
            setUploadOpen(false);
            setSelectedFile(null);
            setUploadProgress(0);
            setSnackMsg(t.materialUploadedSuccess);
            await loadData();
        }
        catch (err) {
            setUploadError(extractErrorMessage(err, t.anErrorOccurred));
        }
        finally {
            setUploading(false);
        }
    };
    const courseTitle = (isArabic && classInfo?.titleAr ? classInfo.titleAr : classInfo?.title) ||
        `${activeCode} ${t.courseMaterials}`;
    return (<AppLayout title={courseTitle} subtitle={`${activeCode} • ${t.courseMaterials}`} showBack actions={<Tooltip title={t.uploadMaterial}>
          <IconButton color="primary" onClick={() => setUploadOpen(true)}>
            <UploadFileOutlinedIcon />
          </IconButton>
        </Tooltip>}>
      {() => (<Container maxWidth="xl" sx={{ pt: { xs: 2, sm: 3 }, px: { xs: 2, sm: 3 } }}>
          {loading ? (<Box sx={{ py: 12, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>) : (<Stack spacing={2.5}>
              {error && <Alert severity="error">{error}</Alert>}

              {/* Class Banner */}
              <Card sx={{ borderRadius: 3.5 }}>
                <CardContent sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
                  <Chip label={activeCode} size="small" sx={{
                    bgcolor: 'primary.light',
                    color: 'primary.dark',
                    fontWeight: 700,
                    borderRadius: 1.5,
                }}/>
                  <Box sx={{ flexGrow: 1, minWidth: 180 }}>
                    {(classInfo?.time || classInfo?.room) && (<Typography variant="caption" fontWeight={700} sx={{ display: 'block' }}>
                        {[classInfo.time, classInfo.room].filter(Boolean).join(' • ')}
                      </Typography>)}
                    <Typography variant="caption" color="text.secondary">
                      {t.enrolledAndFilesCount(classInfo?.students ?? 0, materials.length)}
                    </Typography>
                  </Box>
                  <Button size="small" variant="contained" startIcon={<UploadFileOutlinedIcon fontSize="small"/>} onClick={() => setUploadOpen(true)} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
                    {t.uploadMaterial}
                  </Button>
                </CardContent>
              </Card>

              {/* Category Filter Pills */}
              <Box className="no-scrollbar" sx={{
                    display: 'flex',
                    gap: 1,
                    overflowX: { xs: 'auto', sm: 'visible' },
                    flexWrap: { xs: 'nowrap', sm: 'wrap' },
                    pb: { xs: 0.5, sm: 0 },
                }}>
                {CATEGORIES.map((cat) => {
                    const selected = cat === selectedCategory;
                    return (<Chip key={cat} label={cat === 'All' ? t.all : cat} onClick={() => setSelectedCategory(cat)} sx={{
                            flexShrink: 0,
                            borderRadius: 99,
                            bgcolor: selected ? selectedPillBg(themeMode) : 'background.paper',
                            color: selected ? '#fff' : 'text.secondary',
                            border: '1px solid',
                            borderColor: selected ? selectedPillBg(themeMode) : 'divider',
                        }}/>);
                })}
              </Box>

              {/* Quick Upload Card (visible on mobile) */}
              <Card sx={{ borderRadius: 3, display: { xs: 'block', sm: 'none' } }}>
                <CardActionArea onClick={() => setUploadOpen(true)} sx={{
                    py: 1.75,
                    px: 2.5,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 1,
                }}>
                  <AddCircleOutlineIcon color="primary" fontSize="small"/>
                  <Typography variant="body2" fontWeight={700} color="primary.dark">
                    {t.uploadMaterial}
                  </Typography>
                </CardActionArea>
              </Card>

              {/* Materials List / Grid */}
              {filteredMaterials.length === 0 ? (<Card sx={{ p: 6, textAlign: 'center', borderRadius: 4 }}>
                  <FolderOpenOutlinedIcon sx={{ fontSize: 52, color: 'text.disabled', mb: 1.5 }}/>
                  <Typography variant="h6" fontWeight={700} gutterBottom>
                    {materials.length === 0 ? t.noMaterialsUploaded : t.noMaterialsInCategory}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                    {t.uploadMaterialPrompt}
                  </Typography>
                  <Button variant="contained" startIcon={<UploadFileOutlinedIcon />} onClick={() => setUploadOpen(true)}>
                    {t.uploadMaterial}
                  </Button>
                </Card>) : (<Grid container spacing={2}>
                  {filteredMaterials.map((item) => {
                        const fmt = item.format.toUpperCase();
                        const color = fmt === 'PDF'
                            ? theme.palette.error.main
                            : fmt === 'ZIP'
                                ? theme.palette.warning.main
                                : theme.palette.primary.dark;
                        return (<Grid key={item.id} size={{ xs: 12, md: 6 }}>
                        <Card sx={{ borderRadius: 3 }}>
                          <Box sx={{
                                px: 2,
                                py: 1.5,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 1.75,
                            }}>
                            <Box sx={{
                                width: 38,
                                height: 38,
                                borderRadius: 1.5,
                                bgcolor: 'background.default',
                                border: '1px solid',
                                borderColor: 'divider',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: 800,
                                fontSize: '0.68rem',
                                color,
                                flexShrink: 0,
                            }}>
                              {fmt}
                            </Box>
                            <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                              <Typography variant="body2" fontWeight={700} noWrap>
                                {item.title}
                              </Typography>
                              <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.25 }}>
                                <Chip label={item.category} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.65rem' }}/>
                                <Typography variant="caption" color="text.secondary" noWrap>
                                  {[item.size, item.date].filter(Boolean).join(' • ')}
                                </Typography>
                              </Stack>
                            </Box>
                            <IconButton color="primary" aria-label={item.title} onClick={() => {
                                openExternalUrl(item.fileUrl);
                                setSnackMsg(t.openingMaterial(item.title));
                            }}>
                              <FileDownloadOutlinedIcon />
                            </IconButton>
                          </Box>
                        </Card>
                      </Grid>);
                    })}
                </Grid>)}
            </Stack>)}

          {/* Upload Material Dialog */}
          <Dialog open={uploadOpen} fullScreen={isMobile} onClose={uploading ? undefined : () => setUploadOpen(false)} maxWidth="xs" fullWidth>
            <DialogTitle fontWeight={700}>{t.uploadMaterial}</DialogTitle>
            <DialogContent>
              <Stack spacing={2} sx={{ mt: 1 }}>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {UPLOAD_CATEGORIES.map((cat) => {
                const selected = cat === uploadCategory;
                return (<Chip key={cat} label={cat} onClick={() => !uploading && setUploadCategory(cat)} sx={{
                        borderRadius: 99,
                        bgcolor: selected ? selectedPillBg(themeMode) : 'background.default',
                        color: selected ? '#fff' : 'text.secondary',
                    }}/>);
            })}
                </Stack>

                <input ref={fileInputRef} type="file" hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.zip" onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}/>

                <Box onClick={() => !uploading && fileInputRef.current?.click()} sx={{
                p: 3,
                borderRadius: 3,
                border: '1.5px dashed',
                borderColor: selectedFile ? 'primary.main' : 'divider',
                bgcolor: 'background.default',
                textAlign: 'center',
                cursor: uploading ? 'default' : 'pointer',
            }}>
                  <FileUploadOutlinedIcon color="primary" sx={{ fontSize: 32, mb: 0.5 }}/>
                  <Typography variant="caption" fontWeight={700} sx={{ display: 'block' }}>
                    {selectedFile ? selectedFile.name : t.selectFileHint}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {t.maxFileSizeHint}
                  </Typography>
                </Box>

                {uploading && (<LinearProgress variant={uploadProgress > 0 ? 'determinate' : 'indeterminate'} value={uploadProgress} sx={{ borderRadius: 99, height: 6 }}/>)}

                {uploadError && <Alert severity="error">{uploadError}</Alert>}
              </Stack>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button onClick={() => setUploadOpen(false)} disabled={uploading}>
                {t.cancel}
              </Button>
              <Button variant="contained" onClick={() => void handleUpload()} disabled={uploading || !selectedFile}>
                {t.uploadMaterial}
              </Button>
            </DialogActions>
          </Dialog>

          <Snackbar open={Boolean(snackMsg)} autoHideDuration={2500} onClose={() => setSnackMsg(null)} message={snackMsg ?? ''}/>
        </Container>)}
    </AppLayout>);
};
