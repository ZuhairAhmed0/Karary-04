import React from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography, } from '@mui/material';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import { useSettings } from '../../context/SettingsContext';
import { KColors } from '../../theme/theme';
export const LogoutDialog = ({ open, onClose, onConfirm, loading = false, }) => {
    const { t } = useSettings();
    return (<Dialog open={open} onClose={loading ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
        <Box sx={{
            p: 1,
            borderRadius: 2,
            bgcolor: 'rgba(239, 68, 68, 0.1)',
            color: KColors.error,
            display: 'flex',
        }}>
          <LogoutRoundedIcon />
        </Box>
        <Typography variant="h6" fontWeight={700}>
          {t.logoutConfirmTitle}
        </Typography>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
          {t.logoutConfirmMsg}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button variant="outlined" color="inherit" onClick={onClose} disabled={loading} fullWidth sx={{ borderColor: 'divider' }}>
          {t.cancel}
        </Button>
        <Button variant="contained" color="error" onClick={onConfirm} disabled={loading} fullWidth>
          {t.logout}
        </Button>
      </DialogActions>
    </Dialog>);
};
