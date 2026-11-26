import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Card, CardActions, CardContent, Chip, CircularProgress, Container, InputAdornment, Stack, TextField, Typography, Grid2 as Grid } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import AOS from 'aos';
import { AppLayout } from '../../components/layout/AppLayout';
import { useSettings } from '../../context/SettingsContext';
import { useFeatureT } from '../../i18n/features';
import { featureApi, pickLocalized } from '../../services/featureApi';
import { libraryCategories } from '../../services/featureMockData';
import { extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';
import { isSafeUrl } from '../../utils/url';

export const LibraryPage = () => {
  const { t, locale } = useSettings();
  const f = useFeatureT();
  const [category, setCategory] = useState('all');
  const [query, setQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await featureApi.getLibraryItems({ category, query, signal: controller.signal });
        if (!controller.signal.aborted) setItems(data);
      } catch (err) {
        if (!isAbortError(err) && !controller.signal.aborted) {
          setError(extractErrorMessage(err, t.anErrorOccurred));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 250);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [category, query, reloadKey, t.anErrorOccurred]);

  useEffect(() => {
    if (!loading) AOS.refresh();
  }, [items, loading]);

  return (
    <AppLayout showLogo title={f.libraryTitle} subtitle={f.librarySubtitle}>
      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
        <Stack spacing={2.5}>
          <TextField
            fullWidth
            size="small"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={f.librarySearch}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />

          <Stack direction="row" spacing={1} sx={{ overflowX: 'auto', pb: 0.5 }}>
            {libraryCategories.map((c) => (
              <Chip
                key={c.key}
                label={locale === 'ar' ? c.ar : c.en}
                clickable
                onClick={() => setCategory(c.key)}
                color={category === c.key ? 'primary' : 'default'}
                variant={category === c.key ? 'filled' : 'outlined'}
                sx={{ flexShrink: 0 }}
              />
            ))}
          </Stack>

          {error && (
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => setReloadKey((k) => k + 1)}>{t.retry}</Button>}>
              {error}
            </Alert>
          )}

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
              <CircularProgress />
            </Box>
          ) : items.length === 0 ? (
            <Typography color="text.secondary" textAlign="center" sx={{ py: 6 }}>
              {f.libraryEmpty}
            </Typography>
          ) : (
            <Grid container spacing={2}>
              {items.map((item, idx) => (
                <Grid
                  key={item.id}
                  size={{ xs: 12, sm: 6, md: 4 }}
                  data-aos="fade-up"
                  data-aos-delay={Math.min(idx, 8) * 60}
                >
                  <Card variant="outlined" sx={{ height: '100%', borderRadius: 3, display: 'flex', flexDirection: 'column' }}>
                    <CardContent sx={{ flexGrow: 1 }}>
                      <Stack direction="row" spacing={1} sx={{ mb: 1, flexWrap: 'wrap', gap: 0.5 }}>
                        <Chip size="small" label={item.format} />
                        <Chip size="small" variant="outlined" label={`${f.libraryYear} ${item.year}`} />
                      </Stack>
                      <Typography variant="subtitle1" fontWeight={700} sx={{ lineHeight: 1.4 }}>
                        {pickLocalized(item, 'title', locale)}
                      </Typography>
                      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                        {item.author}
                      </Typography>
                    </CardContent>
                    <CardActions sx={{ px: 2, pb: 2 }}>
                      <Button
                        fullWidth
                        variant="contained"
                        endIcon={<OpenInNewRoundedIcon />}
                        href={isSafeUrl(item.url) ? item.url : undefined}
                        disabled={!isSafeUrl(item.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {f.libraryOpen}
                      </Button>
                    </CardActions>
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
