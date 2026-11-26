import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Card, CardContent, CircularProgress, Container, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, Grid2 as Grid, IconButton, InputAdornment, MenuItem, Snackbar, Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography, useMediaQuery } from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import SearchIcon from '@mui/icons-material/Search';
import AOS from 'aos';
import { AppLayout } from '../layout/AppLayout';
import { useSettings } from '../../context/SettingsContext';
import { useFeatureT } from '../../i18n/features';
import { extractErrorMessage } from '../../services/api';
import { isAbortError } from '../../services/http';

const defaultsFor = (fields) =>
  fields.reduce((acc, fd) => {
    acc[fd.key] = fd.default ?? (fd.type === 'boolean' ? false : '');
    return acc;
  }, {});

const valuesFromItem = (fields, item) =>
  fields.reduce((acc, fd) => {
    acc[fd.key] = item[fd.key] ?? fd.default ?? (fd.type === 'boolean' ? false : '');
    return acc;
  }, {});

export const AdminCrudPage = ({ config }) => {
  const { t, locale } = useSettings();
  const f = useFeatureT();
  const a = f.admin;
  const isSmall = useMediaQuery((th) => th.breakpoints.down('sm'));

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [dialog, setDialog] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);

  const load = useCallback(async (signal) => {
    setLoading(true);
    setError(null);
    try {
      const data = await config.resource.list({ signal });
      if (!signal?.aborted) setItems(data);
    } catch (err) {
      if (!isAbortError(err) && !signal?.aborted) {
        setError(extractErrorMessage(err, t.anErrorOccurred));
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [config, t.anErrorOccurred]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  useEffect(() => {
    if (!loading) AOS.refresh();
  }, [loading, items]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((it) => config.searchKeys.some((k) => String(it[k] ?? '').toLowerCase().includes(q)));
  }, [items, search, config]);

  const openCreate = () =>
    setDialog({ mode: 'create', values: defaultsFor(config.fields), errors: {}, saving: false, formError: null });

  const openEdit = (item) =>
    setDialog({ mode: 'edit', id: item.id, values: valuesFromItem(config.fields, item), errors: {}, saving: false, formError: null });

  const setField = (key, value) =>
    setDialog((d) => ({ ...d, values: { ...d.values, [key]: value }, errors: { ...d.errors, [key]: undefined } }));

  const visibleFields = (values) => config.fields.filter((fd) => !fd.showIf || fd.showIf(values));

  const validate = (values) => {
    const errors = {};
    visibleFields(values).forEach((fd) => {
      const v = values[fd.key];
      if (fd.required && (v === '' || v === undefined || v === null)) {
        errors[fd.key] = a.required;
      } else if (fd.validate && v) {
        const msg = fd.validate(v);
        if (msg) errors[fd.key] = msg;
      }
    });
    return errors;
  };

  const handleSave = async () => {
    if (!dialog) return;
    const errors = validate(dialog.values);
    if (Object.keys(errors).length) {
      setDialog((d) => ({ ...d, errors }));
      return;
    }
    const shown = visibleFields(dialog.values);
    const payload = {};
    config.fields.forEach((fd) => {
      if (dialog.mode === 'edit' && fd.createOnly) return;
      if (!shown.includes(fd)) {
        payload[fd.key] = null;
        return;
      }
      const raw = dialog.values[fd.key];
      payload[fd.key] = fd.type === 'number' ? Number(raw) || 0 : raw;
    });

    setDialog((d) => ({ ...d, saving: true, formError: null }));
    try {
      if (dialog.mode === 'create') await config.resource.create(payload);
      else await config.resource.update(dialog.id, payload);
      setDialog(null);
      setToast({ severity: 'success', text: a.savedOk });
      await load();
    } catch (err) {
      const code = err?.response?.data?.code ?? err?.code;
      setDialog((d) => (d ? { ...d, saving: false, formError: a.errors[code] ?? extractErrorMessage(err, a.saveFailed) } : d));
    }
  };

  const handleDelete = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;
    try {
      await config.resource.remove(target.id);
      setToast({ severity: 'success', text: a.deletedOk });
      await load();
    } catch {
      setToast({ severity: 'error', text: a.deleteFailed });
    }
  };

  const cellValue = (col, item) => (col.render ? col.render(item, f, locale) : String(item[col.key] ?? '—'));

  const renderField = (fd) => {
    const value = dialog.values[fd.key];
    const error = dialog.errors[fd.key];
    const disabled = dialog.saving || (dialog.mode === 'edit' && !!fd.createOnly);
    if (fd.type === 'boolean') {
      return (
        <FormControlLabel
          key={fd.key}
          control={<Switch checked={!!value} disabled={disabled} onChange={(e) => setField(fd.key, e.target.checked)} />}
          label={fd.label}
        />
      );
    }
    const common = {
      fullWidth: true,
      size: 'small',
      label: fd.label,
      error: !!error,
      helperText: error ?? fd.hint ?? ' ',
      disabled,
    };
    if (fd.type === 'select') {
      return (
        <TextField key={fd.key} select {...common} value={value} onChange={(e) => setField(fd.key, e.target.value)}>
          {fd.options(locale).map((o) => (
            <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
          ))}
        </TextField>
      );
    }
    return (
      <TextField
        key={fd.key}
        {...common}
        value={value}
        multiline={fd.type === 'textarea'}
        minRows={fd.type === 'textarea' ? 3 : undefined}
        type={fd.type === 'number' ? 'number' : 'text'}
        onChange={(e) => setField(fd.key, e.target.value)}
      />
    );
  };

  const actionButtons = (item) => (
    <>
      <IconButton onClick={() => openEdit(item)} aria-label={a.edit}>
        <EditOutlinedIcon />
      </IconButton>
      <IconButton color="error" onClick={() => setDeleteTarget(item)} aria-label={a.delete}>
        <DeleteOutlineIcon />
      </IconButton>
    </>
  );

  return (
    <AppLayout showLogo title={config.title} subtitle={config.subtitle}>
      <Container maxWidth="lg" sx={{ py: { xs: 2, md: 3 } }}>
        <Stack spacing={2.5}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="space-between">
            <TextField
              size="small"
              placeholder={a.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ width: { xs: '100%', sm: 340 } }}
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
            <Button variant="contained" startIcon={<AddRoundedIcon />} onClick={openCreate}>
              {config.addLabel}
            </Button>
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
            <Typography color="text.secondary" textAlign="center" sx={{ py: 6 }}>{a.empty}</Typography>
          ) : (
            <>
              {/* Desktop / tablet: table */}
              <Card variant="outlined" sx={{ borderRadius: 3, overflowX: 'auto', display: { xs: 'none', md: 'block' } }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      {config.columns.map((c) => (
                        <TableCell key={c.key} sx={{ fontWeight: 700 }}>{c.label}</TableCell>
                      ))}
                      <TableCell align="right" sx={{ fontWeight: 700 }}>{a.actions}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {visible.map((item) => (
                      <TableRow key={item.id} hover>
                        {config.columns.map((c) => (
                          <TableCell key={c.key}>{cellValue(c, item)}</TableCell>
                        ))}
                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>{actionButtons(item)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              {/* Mobile: cards */}
              <Grid container spacing={2} sx={{ display: { xs: 'flex', md: 'none' } }}>
                {visible.map((item, idx) => (
                  <Grid key={item.id} size={{ xs: 12, sm: 6 }} data-aos="fade-up" data-aos-delay={Math.min(idx, 6) * 50}>
                    <Card variant="outlined" sx={{ borderRadius: 3 }}>
                      <CardContent>
                        <Stack spacing={1}>
                          {config.columns.map((c) => (
                            <Stack key={c.key} direction="row" justifyContent="space-between" spacing={1}>
                              <Typography variant="caption" color="text.secondary">{c.label}</Typography>
                              <Typography variant="body2" fontWeight={600} textAlign="end" sx={{ minWidth: 0, wordBreak: 'break-word' }}>
                                {cellValue(c, item)}
                              </Typography>
                            </Stack>
                          ))}
                        </Stack>
                        <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1 }}>
                          {actionButtons(item)}
                        </Stack>
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </>
          )}
        </Stack>
      </Container>

      {/* Create / edit dialog */}
      <Dialog open={!!dialog} onClose={() => !dialog?.saving && setDialog(null)} fullWidth maxWidth="sm" fullScreen={isSmall}>
        {dialog && (
          <>
            <DialogTitle>{dialog.mode === 'create' ? config.createTitle : config.editTitle}</DialogTitle>
            <DialogContent>
              {dialog.formError && <Alert severity="error" sx={{ mb: 2 }}>{dialog.formError}</Alert>}
              <Grid container spacing={2} sx={{ pt: 1 }}>
                {visibleFields(dialog.values).map((fd) => (
                  <Grid key={fd.key} size={{ xs: 12, sm: fd.half ? 6 : 12 }}>
                    {renderField(fd)}
                  </Grid>
                ))}
              </Grid>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
              <Button onClick={() => setDialog(null)} disabled={dialog.saving}>{a.cancel}</Button>
              <Button variant="contained" onClick={() => void handleSave()} disabled={dialog.saving}>
                {dialog.saving ? <CircularProgress size={20} color="inherit" /> : a.save}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>

      {/* Delete confirmation */}
      <Dialog open={!!deleteTarget} onClose={() => setDeleteTarget(null)} maxWidth="xs" fullWidth>
        <DialogTitle>{a.confirmDeleteTitle}</DialogTitle>
        <DialogContent>
          <Typography variant="body2">{a.confirmDelete}</Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDeleteTarget(null)}>{a.cancel}</Button>
          <Button color="error" variant="contained" onClick={() => void handleDelete()}>{a.delete}</Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={!!toast} autoHideDuration={3000} onClose={() => setToast(null)} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={toast?.severity ?? 'success'} variant="filled" onClose={() => setToast(null)}>
          {toast?.text}
        </Alert>
      </Snackbar>
    </AppLayout>
  );
};
