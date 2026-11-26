import React, { useMemo, useState } from 'react';
import { Avatar, BottomNavigation, BottomNavigationAction, Box, Chip, Divider, Drawer, IconButton, List, ListItemButton, ListItemIcon, ListItemText, Paper, Stack, Tooltip, Typography, useMediaQuery, useTheme, } from '@mui/material';
import AssignmentTurnedInOutlinedIcon from '@mui/icons-material/AssignmentTurnedInOutlined';
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LanguageIcon from '@mui/icons-material/Language';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import MenuBookOutlinedIcon from '@mui/icons-material/MenuBookOutlined';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFeatureT } from '../../i18n/features';
import LocalLibraryOutlinedIcon from '@mui/icons-material/LocalLibraryOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import { useSettings } from '../../context/SettingsContext';
import { AppTopBar } from '../common/AppTopBar';
import { LogoutDialog } from '../common/LogoutDialog';
import { ProfessorScheduleModal } from '../professor/ProfessorScheduleModal';
import { WeekScheduleModal } from '../student/WeekScheduleModal';
const DRAWER_WIDTH = 272;
export const AppLayout = ({ title, subtitle, showBack = false, showLogo = false, actions, hideBottomNav = false, children, }) => {
    const theme = useTheme();
    const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const { user, role, logout } = useAuth();
    const f = useFeatureT();
    const { t, isArabic, themeMode, toggleLocale, toggleThemeMode } = useSettings();
    const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);
    const [scheduleOpen, setScheduleOpen] = useState(false);
    const [logoutOpen, setLogoutOpen] = useState(false);
    React.useEffect(() => {
        document.title = title ? `${title} | ${t.universityName}` : t.universityName;
    }, [title, t.universityName]);
    const initials = useMemo(() => {
        const name = user?.fullName || (role === 'professor' ? 'P' : 'S');
        return name
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((p) => p[0].toUpperCase())
            .join('');
    }, [user?.fullName, role]);
    const navItems = useMemo(() => {
        if (role === 'admin') {
            return [
                { key: 'admin-announcements', label: f.admin.navAnnouncements, icon: <CampaignOutlinedIcon />, active: pathname.startsWith('/admin/announcements'), onClick: () => navigate('/admin/announcements') },
                { key: 'admin-students', label: f.admin.navStudents, icon: <SchoolOutlinedIcon />, active: pathname.startsWith('/admin/students'), onClick: () => navigate('/admin/students') },
                { key: 'admin-professors', label: f.admin.navProfessors, icon: <PersonOutlineIcon />, active: pathname.startsWith('/admin/professors'), onClick: () => navigate('/admin/professors') },
                { key: 'admin-library', label: f.admin.navLibrary, icon: <LocalLibraryOutlinedIcon />, active: pathname.startsWith('/admin/library'), onClick: () => navigate('/admin/library') },
                { key: 'settings', label: t.settings, icon: <SettingsOutlinedIcon />, active: pathname.startsWith('/settings'), onClick: () => navigate('/settings') },
            ];
        }
        if (role === 'professor') {
            return [
                {
                    key: 'classes',
                    label: t.navClasses,
                    icon: <SchoolOutlinedIcon />,
                    active: pathname.startsWith('/prof/home') || pathname.startsWith('/prof/class'),
                    onClick: () => navigate('/prof/home'),
                },
                {
                    key: 'reviews',
                    label: t.navAssignmentsReview,
                    icon: <AssignmentTurnedInOutlinedIcon />,
                    active: pathname.startsWith('/prof/assignments') ||
                        pathname.startsWith('/prof/assignment-review'),
                    onClick: () => navigate('/prof/assignments'),
                },
                {
                    key: 'schedule',
                    label: t.navSchedule,
                    icon: <CalendarMonthOutlinedIcon />,
                    active: scheduleOpen,
                    onClick: () => setScheduleOpen(true),
                },
                {
                    key: 'profile',
                    label: t.navProfile,
                    icon: <PersonOutlineIcon />,
                    active: pathname.startsWith('/prof/profile'),
                    onClick: () => navigate('/prof/profile'),
                },
                {
                    key: 'settings',
                    label: t.settings,
                    icon: <SettingsOutlinedIcon />,
                    active: pathname.startsWith('/settings'),
                    onClick: () => navigate('/settings'),
                },
            ];
        }
        return [
            {
                key: 'courses',
                label: t.navCourses,
                icon: <MenuBookOutlinedIcon />,
                active: pathname.startsWith('/courses') ||
                    pathname.startsWith('/course/') ||
                    pathname.startsWith('/assignment/') ||
                    pathname.startsWith('/task/'),
                onClick: () => navigate('/courses'),
            },
            {
                key: 'announcements',
                label: f.navAnnouncements,
                icon: <CampaignOutlinedIcon />,
                active: pathname.startsWith('/announcements'),
                onClick: () => navigate('/announcements'),
            },
            {
                key: 'library',
                label: f.navLibrary,
                icon: <LocalLibraryOutlinedIcon />,
                active: pathname.startsWith('/library'),
                onClick: () => navigate('/library'),
            },
            {
                key: 'schedule',
                label: t.navSchedule,
                icon: <CalendarMonthOutlinedIcon />,
                active: scheduleOpen,
                onClick: () => setScheduleOpen(true),
            },
            {
                key: 'settings',
                label: t.settings,
                icon: <SettingsOutlinedIcon />,
                active: pathname.startsWith('/settings'),
                onClick: () => navigate('/settings'),
            },
        ];
    }, [role, pathname, scheduleOpen, navigate, t, f]);
    const bottomNavItems = useMemo(() => navItems.slice(0, 4), [navItems]);
    const activeBottomKey = useMemo(() => {
        const match = bottomNavItems.find((item) => item.active);
        return match?.key ?? bottomNavItems[0]?.key;
    }, [bottomNavItems]);
    const handleLogout = async () => {
        await logout();
        navigate('/login', { replace: true });
    };
    const drawerContent = (<Box sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            bgcolor: 'background.paper',
        }}>
      {/* Brand Header */}
      <Box sx={{ px: 2.5, py: 2.25, display: 'flex', alignItems: 'center', gap: 1.5 }}>
        <Box component="img" src="/assets/karary_logo_color.png" alt={t.universityName} sx={{ width: 40, height: 40, objectFit: 'contain' }}/>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={800} noWrap>
            {t.universityName}
          </Typography>
          <Chip size="small" label={role === 'professor' ? t.roleProfessor : role === 'admin' ? f.admin.roleAdmin : t.roleStudent} sx={{
            height: 20,
            fontSize: '0.68rem',
            fontWeight: 700,
            bgcolor: 'primary.light',
            color: 'primary.dark',
        }}/>
        </Box>
      </Box>

      <Divider />

      {/* User Card Strip */}
      <Box sx={{ px: 2.5, py: 2 }}>
        <Box sx={{
            p: 1.5,
            borderRadius: 3,
            bgcolor: 'background.default',
            border: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
        }}>
          <Avatar sx={{
            width: 38,
            height: 38,
            bgcolor: 'primary.light',
            color: 'primary.dark',
            fontWeight: 700,
            fontSize: '0.9rem',
        }}>
            {initials}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="body2" fontWeight={700} noWrap>
              {user?.fullName || ''}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap>
              {user?.id ? `ID: ${user.id}` : t.portalSubtitle}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Primary Nav Items */}
      <List component="nav" aria-label={t.menu} sx={{ px: 1.5, flexGrow: 1 }}>
        {navItems.map((item) => (<ListItemButton key={item.key} selected={item.active} onClick={() => {
                item.onClick();
                setTabletDrawerOpen(false);
            }} sx={{
                borderRadius: 2.5,
                mb: 0.5,
                py: 1.1,
                '&.Mui-selected': {
                    bgcolor: 'primary.light',
                    color: 'primary.dark',
                    '& .MuiListItemIcon-root': { color: 'primary.dark' },
                    '&:hover': { bgcolor: 'primary.light' },
                },
            }}>
            <ListItemIcon sx={{ minWidth: 38, color: 'text.secondary' }}>
              {item.icon}
            </ListItemIcon>
            <ListItemText primary={item.label} primaryTypographyProps={{
                fontWeight: item.active ? 700 : 600,
                fontSize: '0.9rem',
            }}/>
          </ListItemButton>))}
      </List>

      <Divider />

      {/* Footer Quick Actions */}
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ px: 2, py: 1.5 }}>
        <Stack direction="row" spacing={0.5}>
          <Tooltip title={isArabic ? 'English' : 'العربية'}>
            <IconButton onClick={toggleLocale} size="small">
              <LanguageIcon fontSize="small"/>
            </IconButton>
          </Tooltip>
          <Tooltip title={t.darkMode}>
            <IconButton onClick={toggleThemeMode} size="small">
              {themeMode === 'dark' ? (<LightModeOutlinedIcon fontSize="small"/>) : (<DarkModeOutlinedIcon fontSize="small"/>)}
            </IconButton>
          </Tooltip>
        </Stack>

        <Tooltip title={t.logout}>
          <IconButton color="error" size="small" onClick={() => setLogoutOpen(true)}>
            <LogoutRoundedIcon fontSize="small"/>
          </IconButton>
        </Tooltip>
      </Stack>
    </Box>);
    const showMobileBottomBar = isMobile && !hideBottomNav && !showBack;
    return (<Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: 'background.default' }}>
      <a href="#main-content" className="skip-to-content">
        {isArabic ? 'تخطي إلى المحتوى الرئيسي' : 'Skip to main content'}
      </a>
      {/* Desktop Permanent Sidebar (lg+) */}
      {isDesktop && (<Drawer variant="permanent" anchor="left" className="no-print" sx={{
                width: DRAWER_WIDTH,
                flexShrink: 0,
                '& .MuiDrawer-paper': {
                    width: DRAWER_WIDTH,
                    boxSizing: 'border-box',
                    borderInlineEnd: '1px solid',
                    borderColor: 'divider',
                },
            }}>
          {drawerContent}
        </Drawer>)}

      {/* Tablet Slide-in Drawer (sm-md) */}
      {!isDesktop && (<Drawer variant="temporary" anchor="left" open={tabletDrawerOpen} onClose={() => setTabletDrawerOpen(false)} ModalProps={{ keepMounted: true }} sx={{
                '& .MuiDrawer-paper': {
                    width: DRAWER_WIDTH,
                    boxSizing: 'border-box',
                },
            }}>
          {drawerContent}
        </Drawer>)}

      {/* Main Content Area */}
      <Box sx={{
            flexGrow: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            pb: showMobileBottomBar ? 'calc(76px + env(safe-area-inset-bottom, 0px))' : 5,
        }}>
        <AppTopBar title={title} subtitle={subtitle} showBack={showBack} showLogo={showLogo && !isDesktop} onOpenDrawer={!isDesktop ? () => setTabletDrawerOpen(true) : undefined} actions={<>
              {!isDesktop && !showBack && isMobile && (<IconButton onClick={() => setTabletDrawerOpen(true)} aria-label={t.menu} sx={{ display: { xs: 'inline-flex', sm: 'none' } }}>
                  <MenuRoundedIcon />
                </IconButton>)}
              {actions}
            </>}/>

        <Box component="main" id="main-content" sx={{ flexGrow: 1, minWidth: 0 }}>
          {typeof children === 'function' ? children({ openSchedule: () => setScheduleOpen(true) }) : children}
        </Box>
      </Box>

      {/* Mobile Fixed Bottom Navigation */}
      {showMobileBottomBar && (<Paper elevation={0} className="no-print safe-bottom-nav" sx={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                zIndex: (th) => th.zIndex.appBar,
                borderTop: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
            }}>
          <BottomNavigation showLabels value={activeBottomKey} onChange={(_, newKey) => {
                const target = bottomNavItems.find((i) => i.key === newKey);
                target?.onClick();
            }} sx={{
                height: 62,
                bgcolor: 'transparent',
                '& .MuiBottomNavigationAction-root': {
                    minWidth: 0,
                    px: 0.5,
                    color: 'text.secondary',
                },
                '& .Mui-selected': {
                    color: (th) => `${th.palette.primary.dark} !important`,
                },
                '& .MuiBottomNavigationAction-label': {
                    fontSize: '0.7rem',
                    fontWeight: 600,
                },
            }}>
            {bottomNavItems.map((item) => (<BottomNavigationAction key={item.key} value={item.key} label={item.label} icon={item.icon}/>))}
          </BottomNavigation>
        </Paper>)}

      {/* Adaptive Schedule Modals */}
      {role === 'professor' ? (<ProfessorScheduleModal open={scheduleOpen} onClose={() => setScheduleOpen(false)}/>) : (<WeekScheduleModal open={scheduleOpen} onClose={() => setScheduleOpen(false)}/>)}

      <LogoutDialog open={logoutOpen} onClose={() => setLogoutOpen(false)} onConfirm={handleLogout}/>
    </Box>);
};
