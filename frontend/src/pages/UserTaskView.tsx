import React, { useState, useEffect, useCallback } from 'react';
import {
  Container,
  Typography,
  Box,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  CircularProgress,
  Alert,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import axios, { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';

interface User {
  _id: string;
  name: string;
}

interface Task {
  _id: string;
  title: string;
  priority?: 'Urgent' | 'High' | 'Normal' | 'Low';
  status: string;
  dueDate?: string;
  startTime?: string;
  endTime?: string;
  isRecurring?: boolean;
  templateId?: string;
  assignedTo?: string;
}

interface TaskTemplate {
  _id: string;
  title: string;
}

const UserTaskView: React.FC = () => {
  const { token } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDueDate, setFilterDueDate] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'table'>('list');
  const [sortConfig, setSortConfig] = useState<{ key: keyof Task; direction: 'asc' | 'desc' } | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!token) {
      console.error('Aucun token disponible');
      setError('Aucun token disponible');
      return;
    }
    try {
      console.log('Récupération des tâches pour l\'utilisateur');
      const userResponse = await axios.get('http://localhost:3000/users/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log('Réponse complète de /users/me :', userResponse.data);
      const userId = userResponse.data._id || userResponse.data._doc?._id;
      if (!userId) {
        console.error('ID utilisateur non trouvé dans la réponse de /users/me');
        setError('Impossible de récupérer l\'ID utilisateur');
        return;
      }
      console.log('ID utilisateur depuis /users/me :', userId);

      const response = await axios.get('http://localhost:3000/tasks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      let tasksData: Task[] = response.data.map((task: any) => ({
        _id: task._id,
        title: task.title,
        priority: task.priority || 'Normal',
        status: task.status,
        dueDate: task.dueDate,
        startTime: task.startTime,
        endTime: task.endTime,
        isRecurring: task.isRecurring || false,
        templateId: task.templateId,
        assignedTo: task.assignedTo,
      }));

      console.log('Tâches brutes depuis l\'API :', tasksData.map(t => ({
        _id: t._id,
        title: t.title,
        assignedTo: t.assignedTo,
        status: t.status,
        startTime: t.startTime,
        endTime: t.endTime,
      })));

      tasksData = tasksData.filter((task) => {
        if (!task.assignedTo) {
          console.log(`Tâche ${task._id} (${task.title}) n'a pas d'assignedTo`);
          return false;
        }
        const isMatch = task.assignedTo.toString() === userId.toString();
        console.log(`Tâche ${task._id} (${task.title}) assignedTo: ${task.assignedTo}, userId: ${userId}, correspondance : ${isMatch}`);
        return isMatch;
      });

      console.log('Tâches après filtrage :', tasksData.map(t => ({
        _id: t._id,
        title: t.title,
        assignedTo: t.assignedTo,
        status: t.status,
        startTime: t.startTime,
        endTime: t.endTime,
      })));

      setTasks(tasksData);
      setFilteredTasks(tasksData);
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
      setError(`Échec du chargement des tâches : ${errorMessage}`);
      console.error('Error fetching tasks:', err);
    }
  }, [token]);

  const fetchTemplates = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.get('http://localhost:3000/task-templates', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTemplates(response.data);
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
      setError(`Échec du chargement des modèles : ${errorMessage}`);
      console.error('Error fetching templates:', err);
    }
  }, [token]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchTasks(), fetchTemplates()])
      .finally(() => setLoading(false));
  }, [fetchTasks, fetchTemplates]);

  useEffect(() => {
    let result = [...tasks];

    if (searchTerm) {
      result = result.filter(task =>
        task.title.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterPriority !== 'all') {
      result = result.filter(task => task.priority === filterPriority);
    }

    if (filterStatus !== 'all') {
      result = result.filter(task => task.status === filterStatus);
    }

    if (filterDueDate !== 'all') {
      result = result.filter(task => {
        if (filterDueDate === 'today') return task.dueDate && new Date(task.dueDate).toDateString() === new Date().toDateString();
        if (filterDueDate === 'past') return task.dueDate && new Date(task.dueDate) < new Date();
        if (filterDueDate === 'future') return task.dueDate && new Date(task.dueDate) > new Date();
        return true;
      });
    }

    if (sortConfig) {
      result.sort((a, b) => {
        if (a[sortConfig.key] === b[sortConfig.key]) return 0;
        if (!a[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
        if (!b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
        return sortConfig.direction === 'asc'
          ? String(a[sortConfig.key]).localeCompare(String(b[sortConfig.key]))
          : String(b[sortConfig.key]).localeCompare(String(a[sortConfig.key]));
      });
    }

    setFilteredTasks(result);
  }, [searchTerm, filterPriority, filterStatus, filterDueDate, tasks, sortConfig]);

  const handleSort = (key: keyof Task) => {
    setSortConfig(prev => ({
      key,
      direction: prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 4 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (error || filteredTasks.length === 0) {
    return (
      <Container maxWidth="lg">
        <Alert severity={error ? 'error' : 'info'} sx={{ mt: 8 }}>
          {error || 'Aucune tâche assignée à afficher.'}
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="lg" sx={{ background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(33, 150, 243, 0.1), rgba(233, 30, 99, 0.1))', minHeight: '100vh' }}>
      <Box sx={{ mt: 8 }}>
        <Typography
          variant="h4"
          gutterBottom
          sx={{
            background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
            WebkitBackgroundClip: 'text',
            backgroundClip: 'text',
            color: 'transparent',
            textAlign: 'center',
            fontWeight: 'bold',
            textTransform: 'uppercase',
            letterSpacing: 1,
            padding: '10px',
            borderRadius: '4px',
            display: 'inline-block',
          }}
        >
          Mes Tâches Assignées
        </Typography>
        <Box sx={{ mb: 4 }}>
          <TextField
            label="Rechercher des tâches"
            variant="outlined"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            fullWidth
            sx={{ mb: 2, '& .MuiOutlinedInput-root': { background: 'rgba(255, 255, 255, 0.8)' } }}
          />
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel sx={{ color: '#9c27b0' }}>Filtrer par Priorité</InputLabel>
              <Select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value as string)}
                sx={{
                  '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.8)', borderRadius: 1 },
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#9c27b0' },
                }}
              >
                <MenuItem value="all">Tous</MenuItem>
                <MenuItem value="Urgent">Urgent</MenuItem>
                <MenuItem value="High">Haut</MenuItem>
                <MenuItem value="Normal">Normal</MenuItem>
                <MenuItem value="Low">Bas</MenuItem>
              </Select>
            </FormControl>
            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel sx={{ color: '#2196f3' }}>Filtrer par Statut</InputLabel>
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as string)}
                sx={{
                  '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.8)', borderRadius: 1 },
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2196f3' },
                }}
              >
                <MenuItem value="all">Tous</MenuItem>
                <MenuItem value="pending">En attente</MenuItem>
                <MenuItem value="in-progress">En cours</MenuItem>
                <MenuItem value="completed">Terminé</MenuItem>
              </Select>
            </FormControl>
            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel sx={{ color: '#e91e63' }}>Filtrer par Date d'échéance</InputLabel>
              <Select
                value={filterDueDate}
                onChange={(e) => setFilterDueDate(e.target.value as string)}
                sx={{
                  '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.8)', borderRadius: 1 },
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e91e63' },
                }}
              >
                <MenuItem value="all">Tous</MenuItem>
                <MenuItem value="today">Aujourd'hui</MenuItem>
                <MenuItem value="past">Passé</MenuItem>
                <MenuItem value="future">Futur</MenuItem>
              </Select>
            </FormControl>
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_, newView) => setViewMode(newView)}
              sx={{ mb: 2 }}
            >
              <ToggleButton value="list" sx={{ background: '#9c27b0', color: '#fff', '&.Mui-selected': { background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)' }, '&:hover': { background: '#ab47bc' } }}>
                Vue Liste
              </ToggleButton>
              <ToggleButton value="table" sx={{ background: '#2196f3', color: '#fff', '&.Mui-selected': { background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)' }, '&:hover': { background: '#42a5f5' } }}>
                Vue Tableau
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>
        </Box>
        {viewMode === 'table' && (
          <Table>
            <TableHead>
              <TableRow>
                {['title', 'status', 'priority', 'dueDate', 'startTime', 'endTime', 'isRecurring', 'templateId'].map((key) => (
                  <TableCell
                    key={key}
                    onClick={() => handleSort(key as keyof Task)}
                    style={{ cursor: 'pointer' }}
                  >
                    {key === 'startTime' ? 'Début' :
                     key === 'endTime' ? 'Fin' :
                     key === 'templateId' ? 'Formation' :
                     key.charAt(0).toUpperCase() + key.slice(1)}
                    {sortConfig?.key === key && (sortConfig.direction === 'asc' ? ' ↑' : ' ↓')}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredTasks.map((task) => (
                <TableRow key={task._id}>
                  <TableCell>{task.title}</TableCell>
                  <TableCell>{task.status}</TableCell>
                  <TableCell>{task.priority}</TableCell>
                  <TableCell>{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}</TableCell>
                  <TableCell>{task.startTime ? new Date(task.startTime).toLocaleString() : 'N/A'}</TableCell>
                  <TableCell>{task.endTime ? new Date(task.endTime).toLocaleString() : 'N/A'}</TableCell>
                  <TableCell>{task.isRecurring ? 'Oui' : 'Non'}</TableCell>
                  <TableCell>{templates.find(t => t._id === task.templateId)?.title || 'Aucun'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        {viewMode === 'list' && (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 2,
            }}
          >
            {filteredTasks.map((task) => (
              <Box
                key={task._id}
                sx={{
                  p: 2,
                  borderLeft: '6px solid',
                  borderColor: task.priority === 'Urgent' ? '#ff4444' :
                    task.priority === 'High' ? '#ffbb33' :
                    task.priority === 'Normal' ? '#00C851' : '#33b5e5',
                  backgroundColor: '#f5f5f5',
                  borderRadius: 4,
                  transition: 'all 0.3s',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                }}
              >
                <Typography variant="h6">{task.title}</Typography>
                <Typography variant="body2" color="textSecondary">
                  Statut: {task.status}
                </Typography>
                {task.dueDate && (
                  <Typography variant="body2" color="textSecondary">
                    Échéance: {new Date(task.dueDate).toLocaleDateString()}
                  </Typography>
                )}
                {task.startTime && (
                  <Typography variant="body2" color="textSecondary">
                    Début: {new Date(task.startTime).toLocaleString()}
                  </Typography>
                )}
                {task.endTime && (
                  <Typography variant="body2" color="textSecondary">
                    Fin: {new Date(task.endTime).toLocaleString()}
                  </Typography>
                )}
                <Typography variant="body2" color="textSecondary">
                  Priorité: {task.priority || 'Normal'}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Formation: {templates.find(t => t._id === task.templateId)?.title || 'Aucun'}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Container>
  );
};

export default UserTaskView;