import React from 'react';
import { Alert, Box, Button, Container, Typography } from '@mui/material';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('Page render error:', error, info.componentStack);
  }

  componentDidUpdate(prevProps) {
    if (this.state.error && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ error: null });
    }
  }

  render() {
    if (!this.state.error) return this.props.children;
    const isAr = document.documentElement.lang !== 'en';
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Alert severity="error" sx={{ mb: 2 }}>
          {isAr ? 'حدث خطأ أثناء عرض هذه الصفحة' : 'Something went wrong while rendering this page'}
        </Alert>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2, wordBreak: 'break-word' }}>
          {String(this.state.error?.message ?? this.state.error)}
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <Button variant="contained" onClick={() => this.setState({ error: null })}>
            {isAr ? 'حاول مرة أخرى' : 'Try again'}
          </Button>
          <Button variant="outlined" onClick={() => window.location.assign('/')}>
            {isAr ? 'الرجوع للرئيسية' : 'Go home'}
          </Button>
          <Button variant="text" onClick={() => window.location.reload()}>
            {isAr ? 'إعادة التحميل' : 'Reload'}
          </Button>
        </Box>
      </Container>
    );
  }
}
