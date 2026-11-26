import { createTheme, responsiveFontSizes } from '@mui/material/styles';
export const KColors = {
    primary: '#0D8140',
    primaryDark: '#085D2D',
    primaryLight: '#E8F5EE',
    accent: '#89CAA5',
    background: '#F5F5F5',
    surface: '#FFFFFF',
    cardBg: '#F0F0F0',
    text: '#212529',
    textSecondary: '#64748B',
    textMuted: '#8C959F',
    inputBg: '#F8FAFC',
    inputBorder: '#E2E8F0',
    placeholder: '#94A3B8',
    divider: '#E2E8F0',
    border: '#E2E8F0',
    success: '#0D8140',
    error: '#EF4444',
    warning: '#F59E0B',
};
export function selectedPillBg(mode) {
    return mode === 'dark' ? '#15803D' : KColors.primaryDark;
}
export function createKararyTheme(direction, mode = 'light') {
    const isDark = mode === 'dark';
    const fontFamily = direction === 'rtl'
        ? '"Cairo", "Montserrat", sans-serif'
        : '"Montserrat", "Cairo", sans-serif';
    const bgDefault = isDark ? '#0B1220' : KColors.background;
    const bgPaper = isDark ? '#131F32' : KColors.surface;
    const textPrimary = isDark ? '#F8FAFC' : KColors.text;
    const textSecondary = isDark ? '#CBD5E1' : KColors.textSecondary;
    const textDisabled = isDark ? '#64748B' : '#94A3B8';
    const borderColor = isDark ? '#24344D' : KColors.border;
    const primaryMain = isDark ? '#22C55E' : KColors.primary;
    const primaryDark = isDark ? '#4ADE80' : KColors.primaryDark;
    const primaryLight = isDark ? 'rgba(34, 197, 94, 0.16)' : KColors.primaryLight;
    const baseTheme = createTheme({
        direction,
        palette: {
            mode,
            primary: {
                main: primaryMain,
                dark: primaryDark,
                light: primaryLight,
                contrastText: '#FFFFFF',
            },
            secondary: {
                main: isDark ? '#86EFAC' : KColors.accent,
                dark: primaryDark,
                contrastText: isDark ? '#052E16' : '#085D2D',
            },
            background: {
                default: bgDefault,
                paper: bgPaper,
            },
            text: {
                primary: textPrimary,
                secondary: textSecondary,
                disabled: textDisabled,
            },
            divider: borderColor,
            success: {
                main: isDark ? '#4ADE80' : KColors.success,
            },
            error: {
                main: isDark ? '#F87171' : KColors.error,
            },
            warning: {
                main: isDark ? '#FBBF24' : KColors.warning,
            },
        },
        typography: {
            fontFamily,
            h1: { fontWeight: 800 },
            h2: { fontWeight: 700 },
            h3: { fontWeight: 700 },
            h4: { fontWeight: 700 },
            h5: { fontWeight: 700 },
            h6: { fontWeight: 700 },
            button: {
                fontWeight: 700,
                textTransform: 'none',
            },
        },
        shape: {
            borderRadius: 12,
        },
        components: {
            MuiCssBaseline: {
                styleOverrides: {
                    body: {
                        backgroundColor: bgDefault,
                        color: textPrimary,
                        fontFamily,
                    },
                },
            },
            MuiAppBar: {
                styleOverrides: {
                    root: {
                        backgroundColor: bgPaper,
                        color: textPrimary,
                        boxShadow: 'none',
                        borderBottom: `1px solid ${borderColor}`,
                    },
                },
            },
            MuiCard: {
                styleOverrides: {
                    root: {
                        backgroundColor: bgPaper,
                        backgroundImage: 'none',
                        boxShadow: isDark
                            ? '0 4px 16px rgba(0, 0, 0, 0.35)'
                            : '0 3px 10px rgba(0, 0, 0, 0.03)',
                        border: `1px solid ${borderColor}`,
                        borderRadius: 16,
                    },
                },
            },
            MuiPaper: {
                styleOverrides: {
                    root: {
                        backgroundImage: 'none',
                    },
                },
            },
            MuiButton: {
                styleOverrides: {
                    root: {
                        borderRadius: 12,
                        boxShadow: 'none',
                        '&:hover': {
                            boxShadow: 'none',
                        },
                    },
                    containedPrimary: {
                        backgroundColor: isDark ? '#15803D' : KColors.primaryDark,
                        color: '#FFFFFF',
                        '&:hover': {
                            backgroundColor: isDark ? '#16A34A' : KColors.primary,
                        },
                    },
                    outlined: {
                        borderColor,
                    },
                },
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    root: {
                        borderRadius: 14,
                        backgroundColor: isDark ? '#0F1A2B' : KColors.inputBg,
                        color: textPrimary,
                        '& fieldset': {
                            borderColor,
                        },
                        '&:hover fieldset': {
                            borderColor: primaryMain,
                        },
                        '&.Mui-focused fieldset': {
                            borderColor: primaryDark,
                            borderWidth: '1.5px',
                        },
                    },
                    input: {
                        '&:-webkit-autofill, &:-webkit-autofill:hover, &:-webkit-autofill:focus, &:-webkit-autofill:active': {
                            WebkitBoxShadow: `0 0 0 1000px ${isDark ? '#0F1A2B' : KColors.inputBg} inset`,
                            WebkitTextFillColor: textPrimary,
                            caretColor: textPrimary,
                            borderRadius: 0,
                            transition: 'background-color 5000s ease-in-out 0s',
                        },
                    },
                },
            },
            MuiChip: {
                styleOverrides: {
                    root: {
                        fontWeight: 600,
                    },
                },
            },
            MuiDialog: {
                styleOverrides: {
                    paper: {
                        borderRadius: 20,
                        border: `1px solid ${borderColor}`,
                    },
                },
            },
            MuiToggleButton: {
                styleOverrides: {
                    root: {
                        color: textSecondary,
                        borderColor,
                        '&.Mui-selected': {
                            backgroundColor: primaryLight,
                            color: primaryDark,
                            borderColor: primaryMain,
                            '&:hover': {
                                backgroundColor: primaryLight,
                            },
                        },
                    },
                },
            },
            MuiSwitch: {
                styleOverrides: {
                    switchBase: {
                        '&.Mui-checked': {
                            color: '#FFFFFF',
                            '& + .MuiSwitch-track': {
                                backgroundColor: isDark ? '#15803D' : KColors.primary,
                                opacity: 1,
                            },
                        },
                    },
                },
            },
        },
    });
    return responsiveFontSizes(baseTheme);
}
