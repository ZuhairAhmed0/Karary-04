import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, Chip, CircularProgress, Container, Stack, Typography, Grid2 as Grid } from '@mui/material';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import StarRoundedIcon from '@mui/icons-material/StarRounded';
import AOS from 'aos';
import { AppLayout } from '../../components/layout/AppLayout';
import { useSettings } from '../../context/SettingsContext';
import { useFeatureT } from '../../i18n/features';
import { featureApi, pickLocalized } from '../../services/featureApi';
import { extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';

const FILTERS = [
  { value: 'all', label: 'filterAll', match: () => true },
  { value: 'general', label: 'filterGeneral', match: (a) => a.scope === 'all' },
  { value: 'college', label: 'filterCollege', match: (a) => a.scope === 'college' },
  { value: 'batch', label: 'filterBatch', match: (a) => a.scope === 'batch' },
];

export const AnnouncementsPage = () => {
  const { t, locale } = useSettings();
  const f = useFeatureT();
  const [announcements, setAnnouncements] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await featureApi.getAnnouncements({ signal });
      if (!signal?.aborted) setAnnouncements(data);
    } catch (err) {
      if (!isAbortError(err) && !signal?.aborted) {
        setError(extractErrorMessage(err, t.anErrorOccurred));
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [t.anErrorOccurred]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!loading) AOS.refresh();
  }, [loading, filter]);

  const visible = useMemo(
    () => announcements.filter(FILTERS.find((x) => x.value === filter).match),
    [announcements, filter],
  );

  const scopeLabel = (a) => (a.scope === 'all' ? f.scopeGeneral : a.scope === 'college' ? f.scopeCollege : f.scopeBatch);
  const scopeTarget = (a) => {
    if (a.scope === 'college') return pickLocalized(a, 'collegeName', locale);
    if (a.scope === 'batch') return `${pickLocalized(a, 'collegeName', locale)} — ${locale === 'ar' ? 'الدفعة' : 'Batch'} ${a.batch}`;
    return '';
  };

  return (
    <AppLayout showLogo title={f.announcementsTitle} subtitle={f.announcementsSubtitle}>
      <Container maxWidth="md" sx={{ py: { xs: 2, md: 3 } }}>
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 0.5 }}>
            {FILTERS.map((item) => (
              <Chip
                key={item.value}
                label={f[item.label]}
                clickable
                color={filter === item.value ? 'primary' : 'default'}
                variant={filter === item.value ? 'filled' : 'outlined'}
                onClick={() => setFilter(item.value)}
                sx={{ flexShrink: 0 }}
              />
            ))}
          </Stack>

          {error && (
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => void load()}>{t.retry}</Button>}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress />
            </Box>
          ) : visible.length === 0 ? (
            <Typography color="text.secondary" textAlign="center" sx={{ py: 6 }}>{f.noAnnouncements}</Typography>
          ) : (
            <Grid container spacing={2}>
              {visible.map((a, idx) => (
                <Grid key={a.id} size={{ xs: 12 }} data-aos="fade-up" data-aos-delay={Math.min(idx, 6) * 60}>
                  <Card variant="outlined" sx={{ borderRadius: 3, borderInlineStartWidth: 4, borderInlineStartColor: a.important ? 'error.main' : 'primary.main' }}>
                    <CardContent>
                      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.75, mb: 1 }}>
                        <Chip size="small" icon={<CampaignOutlinedIcon />} label={scopeLabel(a)} variant="outlined" />
                        {a.important && <Chip size="small" color="error" icon={<StarRoundedIcon />} label={f.important} />}
                      </Stack>
                      <Typography variant="h6" fontWeight={700} sx={{ lineHeight: 1.4 }}>
                        {pickLocalized(a, 'title', locale)}
                      </Typography>
                      {scopeTarget(a) && (
                        <Typography variant="caption" color="text.secondary" display="block">{scopeTarget(a)}</Typography>
                      )}
                      <Typography variant="body1" sx={{ mt: 1, lineHeight: 1.8 }}>
                        {pickLocalized(a, 'body', locale)}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 1.5 }}>
                        {a.author} • {new Date(a.createdAt).toLocaleDateString(locale === 'ar' ? 'ar' : 'en-US')}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Stack>
      </Container>
    </AppLayout>
  );
};
