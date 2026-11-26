import React from 'react';
import { Avatar, Box, Card, CardActionArea, Chip, Stack, Typography, } from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import PersonIcon from '@mui/icons-material/Person';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import { useNavigate } from 'react-router-dom';
import { useSettings } from '../../context/SettingsContext';
export const CourseCard = React.memo(({ course, index = 0 }) => {
    const navigate = useNavigate();
    const { t, isArabic } = useSettings();
    return (<Card data-aos="fade-up" data-aos-delay={Math.min(index * 60, 300)} sx={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            borderRadius: 4,
            transition: 'transform 0.2s ease, border-color 0.2s ease',
            '&:hover': {
                transform: 'translateY(-3px)',
                borderColor: 'primary.main',
            },
        }}>
      <CardActionArea onClick={() => navigate(`/course/${encodeURIComponent(course.id)}`)} sx={{
            p: 2.25,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'stretch',
            justifyContent: 'space-between',
        }}>
        <Box>
          {/* Top Row: Code, Type, Credits */}
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.75 }}>
            <Chip label={course.code} size="small" sx={{
            bgcolor: 'primary.light',
            color: 'primary.dark',
            fontWeight: 700,
            fontSize: '0.75rem',
            borderRadius: 1.5,
        }}/>
            {course.type && (<Chip label={course.type} size="small" variant="outlined" sx={{
                fontSize: '0.7rem',
                borderRadius: 1.5,
                color: 'text.secondary',
            }}/>)}
            <Box sx={{ flexGrow: 1 }}/>
            <Chip icon={<SchoolOutlinedIcon sx={{ fontSize: '14px !important', color: 'primary.dark' }}/>} label={`${course.credits} ${t.credits}`} size="small" variant="outlined" sx={{
            fontSize: '0.7rem',
            borderRadius: 1.5,
            color: 'text.secondary',
        }}/>
          </Stack>

          {/* Course Title */}
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.25, lineHeight: 1.4, color: 'text.primary' }}>
            {course.title}
          </Typography>

          {/* Professor */}
          {course.professor && (<Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 2 }}>
              <Avatar sx={{
                width: 24,
                height: 24,
                bgcolor: 'primary.light',
                color: 'primary.dark',
            }}>
                <PersonIcon sx={{ fontSize: 14 }}/>
              </Avatar>
              <Typography variant="caption" fontWeight={600} color="text.secondary" noWrap>
                {course.professor}
              </Typography>
            </Stack>)}
        </Box>

        {/* Bottom Action Footer Strip */}
        <Box sx={{
            px: 1.5,
            py: 1,
            borderRadius: 2,
            bgcolor: 'primary.light',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
        }}>
          <MenuBookRoundedIcon sx={{ fontSize: 16, color: 'primary.dark' }}/>
          <Typography variant="caption" fontWeight={700} sx={{ color: 'primary.dark', flexGrow: 1 }}>
            {t.courseDetailsAndLectures}
          </Typography>
          {isArabic ? (<ArrowBackRoundedIcon sx={{ fontSize: 15, color: 'primary.dark' }}/>) : (<ArrowForwardRoundedIcon sx={{ fontSize: 15, color: 'primary.dark' }}/>)}
        </Box>
      </CardActionArea>
    </Card>);
});
