import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Dialog, DialogContent, IconButton, Snackbar, Stack, ToggleButton, ToggleButtonGroup, Tooltip, Typography, useMediaQuery, useTheme, } from '@mui/material';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ContentCopyRoundedIcon from '@mui/icons-material/ContentCopyRounded';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import GridViewRoundedIcon from '@mui/icons-material/GridViewRounded';
import MeetingRoomOutlinedIcon from '@mui/icons-material/MeetingRoomOutlined';
import PrintRoundedIcon from '@mui/icons-material/PrintRounded';
import SchoolRoundedIcon from '@mui/icons-material/SchoolRounded';
import ViewAgendaOutlinedIcon from '@mui/icons-material/ViewAgendaOutlined';
import { useSettings } from '../../context/SettingsContext';
import { api, extractErrorMessage } from '../../services/api';
import { selectedPillBg } from '../../theme/theme';
const PALETTE = ['#15803D', '#1D4ED8', '#0F766E', '#6D28D9', '#B45309'];
function getWeekStartSunday(base) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate());
    d.setDate(d.getDate() - d.getDay());
    return d;
}
export const ProfessorScheduleModal = ({ open, onClose, }) => {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const isTabletOrBelow = useMediaQuery(theme.breakpoints.down('md'));
    const { t, isArabic, themeMode } = useSettings();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [schedule, setSchedule] = useState([]);
    const [classes, setClasses] = useState([]);
    const [copiedOpen, setCopiedOpen] = useState(false);
    const [viewMode, setViewMode] = useState(isTabletOrBelow ? 'agenda' : 'grid');
    const [selectedDayOffset, setSelectedDayOffset] = useState(() => new Date().getDay());
    useEffect(() => {
        setViewMode(isTabletOrBelow ? 'agenda' : 'grid');
    }, [isTabletOrBelow]);
    const weekStart = useMemo(() => getWeekStartSunday(new Date()), []);
    useEffect(() => {
        if (!open)
            return;
        let active = true;
        setLoading(true);
        setError(null);
        Promise.all([api.getSchedule(), api.getProfessorClasses()])
            .then(([sched, cls]) => {
            if (!active)
                return;
            setSchedule(sched);
            setClasses(cls);
        })
            .catch((err) => {
            if (!active)
                return;
            setError(extractErrorMessage(err, t.anErrorOccurred));
        })
            .finally(() => {
            if (active)
                setLoading(false);
        });
        return () => {
            active = false;
        };
    }, [open, t.anErrorOccurred]);
    const weekRangeLabel = useMemo(() => {
        const end = new Date(weekStart);
        end.setDate(end.getDate() + 6);
        const sm = t.monthsShort[weekStart.getMonth()];
        const em = t.monthsShort[end.getMonth()];
        if (weekStart.getMonth() === end.getMonth()) {
            return `${weekStart.getDate()} - ${end.getDate()} ${sm} ${weekStart.getFullYear()}`;
        }
        return `${weekStart.getDate()} ${sm} - ${end.getDate()} ${em} ${end.getFullYear()}`;
    }, [weekStart, t.monthsShort]);
    const getPeriodsForDay = (dayIndex0Sun) => {
        const slots = [null, null, null];
        let idx = 0;
        if (schedule.length > 0) {
            for (const s of schedule) {
                if (s.dayOfWeek !== dayIndex0Sun)
                    continue;
                const period = s.period ??
                    (s.time.includes('08:')
                        ? 1
                        : s.time.includes('10:') || s.time.includes('11:')
                            ? 2
                            : 3);
                if (period < 1 || period > 3)
                    continue;
                slots[period - 1] = {
                    courseCode: s.courseCode || s.id,
                    title: s.title,
                    location: s.location,
                    level: s.groupName || s.groupId || '',
                    students: 0,
                    accentColor: PALETTE[idx % PALETTE.length],
                };
                idx++;
            }
            return slots;
        }
        const dayTokens = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
        const token = dayTokens[dayIndex0Sun];
        for (const c of classes) {
            const schedStr = (c.time || '').toLowerCase();
            if (!schedStr.includes(token))
                continue;
            const period = schedStr.includes('08:') || schedStr.includes('09:')
                ? 1
                : schedStr.includes('10:') || schedStr.includes('11:')
                    ? 2
                    : 3;
            slots[period - 1] = {
                courseCode: c.code,
                title: isArabic && c.titleAr ? c.titleAr : c.title,
                location: c.room,
                level: c.level,
                students: c.students,
                accentColor: PALETTE[idx % PALETTE.length],
            };
            idx++;
        }
        return slots;
    };
    const handleCopyText = async () => {
        const lines = [
            `${t.weeklyTimetableTitle} (${weekRangeLabel})`,
            t.weeklyTimetableSubtitle,
            '----------------------------------------',
        ];
        const times = [t.period1Time, t.period2Time, t.period3Time];
        for (let i = 0; i < 7; i++) {
            const d = new Date(weekStart);
            d.setDate(d.getDate() + i);
            const dayName = t.days[d.getDay()];
            if (d.getDay() === 5) {
                lines.push(`${dayName}: ${t.weekendHoliday}`);
                continue;
            }
            const periods = getPeriodsForDay(d.getDay());
            const items = periods
                .map((p, pIdx) => p ? `[${times[pIdx]}] ${p.courseCode} - ${p.title} (${p.location || '-'})` : null)
                .filter(Boolean);
            lines.push(`${dayName}: ${items.length > 0 ? items.join(' | ') : t.freeSlot}`);
        }
        try {
            await navigator.clipboard.writeText(lines.join('\n'));
            setCopiedOpen(true);
        }
        catch {
            // ignore
        }
    };
    const now = new Date();
    const periodHeaders = [
        { idx: '1', title: t.period1Header, time: t.period1Time },
        { idx: '2', title: t.period2Header, time: t.period2Time },
        { idx: '3', title: t.period3Header, time: t.period3Time },
    ];
    const selectedDate = new Date(weekStart);
    selectedDate.setDate(selectedDate.getDate() + selectedDayOffset);
    const selectedIsFriday = selectedDate.getDay() === 5;
    const selectedPeriods = getPeriodsForDay(selectedDate.getDay());
    return (<>
      <Dialog open={open} onClose={onClose} fullScreen={isMobile} maxWidth="lg" fullWidth>
        <Box sx={{
            px: { xs: 2, sm: 3 },
            py: { xs: 1.5, sm: 2 },
            borderBottom: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            flexWrap: 'wrap',
        }}>
          <Box sx={{
            width: { xs: 38, sm: 44 },
            height: { xs: 38, sm: 44 },
            borderRadius: 2,
            bgcolor: 'primary.light',
            border: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'primary.dark',
            flexShrink: 0,
        }}>
            <SchoolRoundedIcon fontSize={isMobile ? 'small' : 'medium'}/>
          </Box>
          <Box sx={{ flexGrow: 1, minWidth: 160 }}>
            <Typography variant={isMobile ? 'subtitle1' : 'h6'} fontWeight={700} noWrap>
              {t.weeklyTimetableTitle}
            </Typography>
            <Stack direction="row" alignItems="center" spacing={0.75}>
              <CalendarTodayOutlinedIcon sx={{ fontSize: 12, color: 'primary.dark' }}/>
              <Typography variant="caption" fontWeight={700} color="primary.dark" noWrap>
                {weekRangeLabel}
              </Typography>
            </Stack>
          </Box>

          <Stack direction="row" spacing={0.75} alignItems="center" className="no-print">
            {isMobile ? (<>
                <Tooltip title={t.copyTimetableAsText}>
                  <IconButton size="small" onClick={handleCopyText} disabled={loading}>
                    <ContentCopyRoundedIcon fontSize="small"/>
                  </IconButton>
                </Tooltip>
                <Tooltip title={t.printTimetable}>
                  <IconButton size="small" onClick={() => window.print()} disabled={loading}>
                    <PrintRoundedIcon fontSize="small"/>
                  </IconButton>
                </Tooltip>
              </>) : (<>
                <Button size="small" variant="outlined" startIcon={<ContentCopyRoundedIcon fontSize="small"/>} onClick={handleCopyText} disabled={loading}>
                  {t.copyTimetableAsText}
                </Button>
                <Button size="small" variant="contained" startIcon={<PrintRoundedIcon fontSize="small"/>} onClick={() => window.print()} disabled={loading}>
                  {t.printTimetable}
                </Button>
              </>)}
            <IconButton onClick={onClose} size="small" sx={{ border: '1px solid', borderColor: 'divider' }}>
              <CloseRoundedIcon fontSize="small"/>
            </IconButton>
          </Stack>
        </Box>

        <Box className="no-print" sx={{
            px: { xs: 2, sm: 3 },
            py: 1.25,
            bgcolor: 'background.default',
            borderBottom: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 1.25,
        }}>
          <ToggleButtonGroup size="small" exclusive value={viewMode} onChange={(_, val) => {
            if (val)
                setViewMode(val);
        }}>
            <ToggleButton value="agenda" sx={{ px: 1.5, py: 0.5, gap: 0.75, fontWeight: 700 }}>
              <ViewAgendaOutlinedIcon fontSize="small"/>
              <Typography variant="caption" fontWeight={700}>
                {t.scheduleAgendaView}
              </Typography>
            </ToggleButton>
            <ToggleButton value="grid" sx={{ px: 1.5, py: 0.5, gap: 0.75, fontWeight: 700 }}>
              <GridViewRoundedIcon fontSize="small"/>
              <Typography variant="caption" fontWeight={700}>
                {t.scheduleGridView}
              </Typography>
            </ToggleButton>
          </ToggleButtonGroup>

          <Typography variant="caption" color="text.secondary" sx={{ display: { xs: 'none', md: 'block' } }}>
            {t.previewTimetableScrollHint}
          </Typography>
        </Box>

        <DialogContent sx={{ bgcolor: 'background.default', p: { xs: 1.5, sm: 2.5 } }}>
          {loading ? (<Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress />
            </Box>) : error ? (<Alert severity="error">{error}</Alert>) : viewMode === 'agenda' ? (<Stack spacing={2}>
              <Box className="no-scrollbar" sx={{ display: 'flex', gap: 1, overflowX: 'auto', pb: 0.5 }}>
                {Array.from({ length: 7 }).map((_, i) => {
                const d = new Date(weekStart);
                d.setDate(d.getDate() + i);
                const isToday = d.getFullYear() === now.getFullYear() &&
                    d.getMonth() === now.getMonth() &&
                    d.getDate() === now.getDate();
                const selected = selectedDayOffset === i;
                return (<Box key={i} onClick={() => setSelectedDayOffset(i)} sx={{
                        minWidth: 74,
                        px: 1.5,
                        py: 1.1,
                        borderRadius: 3,
                        cursor: 'pointer',
                        textAlign: 'center',
                        flexShrink: 0,
                        bgcolor: selected ? selectedPillBg(themeMode) : 'background.paper',
                        color: selected ? '#fff' : 'text.primary',
                        border: '1px solid',
                        borderColor: selected ? selectedPillBg(themeMode) : 'divider',
                    }}>
                      <Typography variant="caption" fontWeight={700} sx={{ display: 'block' }}>
                        {t.days[d.getDay()]}
                      </Typography>
                      <Typography variant="caption" sx={{
                        fontSize: '0.68rem',
                        color: selected ? 'rgba(255,255,255,0.85)' : 'text.secondary',
                    }}>
                        {d.getDate()} {t.monthsShort[d.getMonth()]}
                      </Typography>
                      {isToday && (<Box sx={{
                            width: 6,
                            height: 6,
                            borderRadius: '50%',
                            bgcolor: selected ? '#fff' : 'primary.main',
                            mx: 'auto',
                            mt: 0.5,
                        }}/>)}
                    </Box>);
            })}
              </Box>

              {selectedIsFriday ? (<Box sx={{
                    p: 4,
                    borderRadius: 3,
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: 'divider',
                    textAlign: 'center',
                }}>
                  <EventBusyOutlinedIcon sx={{ fontSize: 40, color: 'text.disabled', mb: 1 }}/>
                  <Typography variant="subtitle1" fontWeight={700} color="text.secondary">
                    {t.weekendHoliday}
                  </Typography>
                </Box>) : selectedPeriods.every((p) => !p) ? (<Box sx={{
                    p: 4,
                    borderRadius: 3,
                    bgcolor: 'background.paper',
                    border: '1px solid',
                    borderColor: 'divider',
                    textAlign: 'center',
                }}>
                  <Typography variant="body2" fontWeight={600} color="text.secondary">
                    {t.noLecturesScheduled}
                  </Typography>
                </Box>) : (<Stack spacing={1.5}>
                  {selectedPeriods.map((cell, pIdx) => {
                    const hdr = periodHeaders[pIdx];
                    return (<Box key={pIdx} sx={{
                            p: 2,
                            borderRadius: 3,
                            bgcolor: 'background.paper',
                            border: '1px solid',
                            borderColor: 'divider',
                            borderInlineStart: cell ? `5px solid ${cell.accentColor}` : '1px solid',
                        }}>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: cell ? 1 : 0 }}>
                          <Typography variant="caption" fontWeight={700} color="primary.dark">
                            {hdr.title}
                          </Typography>
                          <Chip size="small" label={hdr.time} dir="ltr" sx={{ height: 22, fontSize: '0.7rem', fontWeight: 600 }}/>
                        </Stack>

                        {!cell ? (<Typography variant="body2" color="text.disabled" sx={{ mt: 0.5 }}>
                            {t.freeSlot}
                          </Typography>) : (<>
                            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 0.75 }}>
                              <Chip size="small" label={cell.courseCode} sx={{
                                height: 22,
                                bgcolor: cell.accentColor,
                                color: '#fff',
                                fontWeight: 800,
                                fontSize: '0.7rem',
                            }}/>
                              {cell.level && (<Chip size="small" label={cell.level} variant="outlined" sx={{ height: 22, fontSize: '0.68rem' }}/>)}
                            </Stack>
                            <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 0.75 }}>
                              {cell.title}
                            </Typography>
                            {cell.location && (<Stack direction="row" alignItems="center" spacing={0.5}>
                                <MeetingRoomOutlinedIcon fontSize="small" color="action"/>
                                <Typography variant="caption" color="text.secondary">
                                  {cell.location}
                                </Typography>
                              </Stack>)}
                          </>)}
                      </Box>);
                })}
                </Stack>)}
            </Stack>) : (<Box sx={{ overflowX: 'auto' }}>
              <Box sx={{
                minWidth: 780,
                bgcolor: 'background.paper',
                borderRadius: 3,
                border: '1px solid',
                borderColor: 'divider',
                overflow: 'hidden',
            }}>
                <Box sx={{
                display: 'grid',
                gridTemplateColumns: '140px 1fr 1fr 1fr',
                bgcolor: 'background.default',
                borderBottom: '1.5px solid',
                borderColor: 'divider',
                py: 1.5,
                px: 1.5,
                alignItems: 'center',
            }}>
                  <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.75}>
                    <CalendarTodayOutlinedIcon sx={{ fontSize: 15, color: 'primary.dark' }}/>
                    <Typography variant="caption" fontWeight={700}>
                      {t.dayAndDateColumn}
                    </Typography>
                  </Stack>

                  {periodHeaders.map((col) => (<Stack key={col.idx} alignItems="center" spacing={0.25}>
                      <Stack direction="row" alignItems="center" spacing={0.75}>
                        <Box sx={{
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    bgcolor: selectedPillBg(themeMode),
                    color: '#fff',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                }}>
                          {col.idx}
                        </Box>
                        <Typography variant="caption" fontWeight={700}>
                          {col.title}
                        </Typography>
                      </Stack>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }} dir="ltr">
                        {col.time}
                      </Typography>
                    </Stack>))}
                </Box>

                {Array.from({ length: 7 }).map((_, i) => {
                const d = new Date(weekStart);
                d.setDate(d.getDate() + i);
                const isToday = d.getFullYear() === now.getFullYear() &&
                    d.getMonth() === now.getMonth() &&
                    d.getDate() === now.getDate();
                const isFriday = d.getDay() === 5;
                const periods = getPeriodsForDay(d.getDay());
                return (<Box key={i} sx={{
                        display: 'grid',
                        gridTemplateColumns: '140px 1fr 1fr 1fr',
                        borderBottom: i < 6 ? '1px solid' : 'none',
                        borderColor: 'divider',
                        bgcolor: isToday
                            ? (th) => th.palette.mode === 'dark'
                                ? 'rgba(13, 129, 64, 0.15)'
                                : 'rgba(232, 245, 238, 0.5)'
                            : i % 2 === 1
                                ? 'action.hover'
                                : 'background.paper',
                        px: 1.5,
                        py: 1.25,
                        gap: 1,
                        alignItems: 'center',
                    }}>
                      <Stack alignItems="center" spacing={0.25}>
                        <Typography variant="body2" fontWeight={800} color={isToday ? 'primary.dark' : 'text.primary'}>
                          {t.days[d.getDay()]}
                        </Typography>
                        <Typography variant="caption" color={isToday ? 'primary.dark' : 'text.secondary'} fontWeight={isToday ? 700 : 500}>
                          {d.getDate()} {t.monthsShort[d.getMonth()]}
                        </Typography>
                        {isToday && (<Chip label={t.todayBadge} size="small" color="primary" sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}/>)}
                      </Stack>

                      {isFriday ? (<Box sx={{
                            gridColumn: '2 / span 3',
                            height: 60,
                            borderRadius: 2,
                            bgcolor: 'background.default',
                            border: '1px solid',
                            borderColor: 'divider',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 1,
                        }}>
                          <EventBusyOutlinedIcon fontSize="small" color="action"/>
                          <Typography variant="caption" fontWeight={700} color="text.secondary">
                            {t.weekendHoliday}
                          </Typography>
                        </Box>) : (periods.map((cell, pIdx) => (<Box key={pIdx} sx={{
                            minHeight: 74,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}>
                            {!cell ? (<Typography variant="caption" color="text.disabled">
                                {t.freeSlot}
                              </Typography>) : (<Box sx={{
                                width: '100%',
                                p: 1.1,
                                borderRadius: 2,
                                bgcolor: 'background.paper',
                                border: '1px solid',
                                borderColor: 'divider',
                                borderInlineStart: `4px solid ${cell.accentColor}`,
                            }}>
                                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ mb: 0.5 }}>
                                  <Box sx={{
                                px: 0.75,
                                py: 0.15,
                                borderRadius: 1,
                                bgcolor: cell.accentColor,
                                color: '#fff',
                                fontSize: '0.62rem',
                                fontWeight: 800,
                            }}>
                                    {cell.courseCode}
                                  </Box>
                                  {cell.level && (<Box sx={{
                                    px: 0.65,
                                    py: 0.1,
                                    borderRadius: 1,
                                    bgcolor: 'background.default',
                                    border: '1px solid',
                                    borderColor: 'divider',
                                    fontSize: '0.6rem',
                                    color: 'text.secondary',
                                    fontWeight: 600,
                                }}>
                                      {cell.level}
                                    </Box>)}
                                </Stack>
                                <Typography variant="caption" fontWeight={700} noWrap sx={{ display: 'block', mb: 0.4 }}>
                                  {cell.title}
                                </Typography>
                                {cell.location && (<Stack direction="row" alignItems="center" spacing={0.5}>
                                    <MeetingRoomOutlinedIcon sx={{ fontSize: 12, color: 'text.secondary' }}/>
                                    <Typography variant="caption" color="text.secondary" noWrap sx={{ fontSize: '0.65rem' }}>
                                      {cell.location}
                                    </Typography>
                                  </Stack>)}
                              </Box>)}
                          </Box>)))}
                    </Box>);
            })}

                <Box sx={{
                px: 2,
                py: 1,
                bgcolor: 'background.default',
                borderTop: '1px solid',
                borderColor: 'divider',
                display: 'flex',
                justifyContent: 'space-between',
            }}>
                  <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.68rem' }}>
                    {t.timetableWatermark}
                  </Typography>
                  <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.68rem' }}>
                    {t.timetableWatermarkSub}
                  </Typography>
                </Box>
              </Box>
            </Box>)}
        </DialogContent>
      </Dialog>

      <Snackbar open={copiedOpen} autoHideDuration={2500} onClose={() => setCopiedOpen(false)} message={t.timetableCopiedSuccess}/>
    </>);
};
