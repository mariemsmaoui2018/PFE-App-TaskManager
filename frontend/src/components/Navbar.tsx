import React, { useState } from 'react';
import { Box, Tooltip, IconButton, Divider } from '@mui/material';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home as HomeIcon,
  Dashboard as DashboardIcon,
  Folder as FolderIcon,
  Workspaces as WorkspacesIcon,
  Task as TaskIcon,
  ViewAgenda as ViewKanbanIcon,
  CalendarToday as CalendarTodayIcon,
  Timeline as TimelineIcon,
  PriorityHigh as PriorityHighIcon,
  ViewList as ViewListIcon,
  Assignment as AssignmentIcon,
  Work as WorkIcon,
  Map as MapIcon,
  Star as StarIcon,
  Logout as LogoutIcon,
  ArrowUpward as ArrowUpIcon,
  ArrowDownward as ArrowDownIcon,
  People as PeopleIcon,
} from '@mui/icons-material';

const Navbar: React.FC = () => {
  const { logout, role } = useAuth();
  const navigate = useNavigate();
  const [scrollPosition, setScrollPosition] = useState(0);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleScrollUp = () => {
    const navbar = document.querySelector('.navbar-content');
    if (navbar) {
      navbar.scrollTop = Math.max(0, navbar.scrollTop - 100);
      setScrollPosition(navbar.scrollTop);
    }
  };

  const handleScrollDown = () => {
    const navbar = document.querySelector('.navbar-content');
    if (navbar) {
      navbar.scrollTop = Math.min(navbar.scrollHeight - navbar.clientHeight, navbar.scrollTop + 100);
      setScrollPosition(navbar.scrollTop);
    }
  };

  // Icons for all users
  let icons = [
    { title: 'Accueil', to: '/', icon: <HomeIcon /> },
    { title: 'Tableau de bord', to: '/dashboard', icon: <DashboardIcon /> },
    { title: 'Calendrier', to: '/calendar', icon: <CalendarTodayIcon /> },
    { title: 'Objectifs', to: '/goalsview', icon: <StarIcon /> },
    { title: 'Kanban', to: '/kanban', icon: <ViewKanbanIcon /> },
    {title:'Projects', to :'/projects', icon:<FolderIcon />},
  ];

  // Icons for non-admins (users)
  if (role !== 'admin') {
    icons = [
      ...icons,
      { title: 'Mes Tâches', to: '/usertaskview', icon: <ViewListIcon /> }, // Added for non-admins
    ];
  }

  // Additional icons for admins only
  if (role === 'admin') {
    icons = [
      ...icons,
      { title: 'Tâches', to: '/tasks', icon: <TaskIcon /> },
      { title: 'Gestion Users', to: '/users-management', icon: <PeopleIcon /> },
      { title: 'Liste', to: '/listview', icon: <ViewListIcon /> },
      { title: 'Projets', to: '/projects', icon: <FolderIcon /> },
      { title: 'Workspaces', to: '/workspaces', icon: <WorkspacesIcon /> },
      { title: 'Gantt', to: '/gantt', icon: <TimelineIcon /> },
      { title: 'Priorité', to: '/priority', icon: <PriorityHighIcon /> },
      { title: 'Modèles de tâches', to: '/task-templates', icon: <AssignmentIcon /> },
      { title: 'Charge de travail', to: '/workloadview', icon: <WorkIcon /> },
      { title: 'Carte', to: '/mapview', icon: <MapIcon /> },
    ];
  }

  return (
    <Box sx={{ display: 'flex' }}>
      <Box
        sx={{
          width: 80,
          bgcolor: '#1E1E2F',
          color: '#fff',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          py: 2,
          position: 'fixed',
          left: 0,
          top: 0,
          zIndex: 1000,
          maxHeight: '100vh',
          overflowY: 'hidden',
        }}
      >
        <Tooltip title="Monter" placement="right">
          <IconButton onClick={handleScrollUp} sx={{ color: 'white', mb: 1 }} disabled={scrollPosition === 0}>
            <ArrowUpIcon />
          </IconButton>
        </Tooltip>
        <Box
          className="navbar-content"
          sx={{
            width: '100%',
            overflowY: 'auto',
            '&::-webkit-scrollbar': { display: 'none' },
            scrollbarWidth: 'none',
            maxHeight: 'calc(100vh - 100px)',
          }}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
            {icons.map((item, index) => (
              <React.Fragment key={item.to}>
                <Tooltip title={item.title} placement="right">
                  <IconButton component={Link} to={item.to} sx={{ color: 'white', mb: 2 }}>
                    {item.icon}
                  </IconButton>
                </Tooltip>
                {index === 0 && <Divider sx={{ width: '60%', bgcolor: '#555', my: 1 }} />}
              </React.Fragment>
            ))}
          </Box>
        </Box>
        <Tooltip title="Descendre" placement="right">
          <IconButton
            onClick={handleScrollDown}
            sx={{ color: 'white', mt: 1 }}
            disabled={scrollPosition >= (document.querySelector('.navbar-content')?.scrollHeight || 0) - (document.querySelector('.navbar-content')?.clientHeight || 0)}
          >
            <ArrowDownIcon />
          </IconButton>
        </Tooltip>
        <Box sx={{ mt: 2 }} />
        <Tooltip title="Déconnexion" placement="right">
          <IconButton onClick={handleLogout} sx={{ color: 'white', mb: 2 }}>
            <LogoutIcon />
          </IconButton>
        </Tooltip>
      </Box>
      <Box sx={{ ml: 80, width: '100%', paddingTop: 0 }} />
    </Box>
  );
};

export default Navbar;