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
  IconButton,
} from '@mui/material';
import { Edit, Save } from '@mui/icons-material';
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
  isRecurring?: boolean;
  templateId?: string;
  assignedTo?: string;
}

interface TaskTemplate {
  _id: string;
  title: string;
}

const ListView: React.FC = () => {
  const { token } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDueDate, setFilterDueDate] = useState<string>('all');
  const [filterAssignedTo, setFilterAssignedTo] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'table'>('list');
  const [editMode, setEditMode] = useState<string | null>(null);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: keyof Task; direction: 'asc' | 'desc' } | null>(null);

  const fetchTasks = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.get('http://localhost:3000/tasks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const tasksData: Task[] = response.data.map((task: any) => ({
        _id: task._id,
        title: task.title,
        priority: task.priority || 'Normal',
        status: task.status,
        dueDate: task.dueDate,
        isRecurring: task.isRecurring || false,
        templateId: task.templateId,
        assignedTo: task.assignedTo,
      }));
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

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.get('http://localhost:3000/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(response.data);
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
      setError(`Échec du chargement des utilisateurs : ${errorMessage}`);
      console.error('Error fetching users:', err);
    }
  }, [token]);

  useEffect(() => {
    setLoading(true);
    Promise.all([fetchTasks(), fetchTemplates(), fetchUsers()])
      .finally(() => setLoading(false));
  }, [fetchTasks, fetchTemplates, fetchUsers]);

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

    if (filterAssignedTo !== 'all') {
      result = result.filter(task => task.assignedTo === filterAssignedTo);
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
  }, [searchTerm, filterPriority, filterStatus, filterDueDate, filterAssignedTo, tasks, sortConfig]);

  const handleSort = (key: keyof Task) => {
    setSortConfig(prev => ({
      key,
      direction: prev?.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handleEdit = (task: Task) => {
    setEditMode(task._id);
    setEditTask({ ...task });
  };

  const handleSave = async () => {
    if (!editTask || !editMode) return;
    try {
      await axios.put(`http://localhost:3000/tasks/${editMode}`, editTask, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTasks(tasks.map(t => t._id === editMode ? editTask : t));
      setEditMode(null);
      setEditTask(null);
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
      setError(`Échec de la mise à jour : ${errorMessage}`);
      console.error('Error saving task:', err);
    }
  };

  const handleChange = (field: keyof Task, value: any) => {
    if (editTask) {
      setEditTask(prev => ({ ...prev!, [field]: value === 'true' ? true : value === 'false' ? false : value }));
    }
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
          {error || 'Aucune tâche à afficher. Ajoutez des tâches pour voir la liste.'}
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
          Task List
        </Typography>
        <Box sx={{ mb: 4 }}>
          <TextField
            label="Search Tasks"
            variant="outlined"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            fullWidth
            sx={{ mb: 2, '& .MuiOutlinedInput-root': { background: 'rgba(255, 255, 255, 0.8)' } }}
          />
          <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel sx={{ color: '#9c27b0' }}>Filter by Priority</InputLabel>
              <Select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value as string)}
                sx={{
                  '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.8)', borderRadius: 1 },
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#9c27b0' },
                }}
              >
                <MenuItem value="all">All</MenuItem>
                <MenuItem value="Urgent">Urgent</MenuItem>
                <MenuItem value="High">High</MenuItem>
                <MenuItem value="Normal">Normal</MenuItem>
                <MenuItem value="Low">Low</MenuItem>
              </Select>
            </FormControl>
            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel sx={{ color: '#2196f3' }}>Filter by Status</InputLabel>
              <Select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as string)}
                sx={{
                  '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.8)', borderRadius: 1 },
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2196f3' },
                }}
              >
                <MenuItem value="all">All</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="in-progress">In Progress</MenuItem>
                <MenuItem value="completed">Completed</MenuItem>
              </Select>
            </FormControl>
            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel sx={{ color: '#e91e63' }}>Filter by Due Date</InputLabel>
              <Select
                value={filterDueDate}
                onChange={(e) => setFilterDueDate(e.target.value as string)}
                sx={{
                  '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.8)', borderRadius: 1 },
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#e91e63' },
                }}
              >
                <MenuItem value="all">All</MenuItem>
                <MenuItem value="today">Today</MenuItem>
                <MenuItem value="past">Past</MenuItem>
                <MenuItem value="future">Future</MenuItem>
              </Select>
            </FormControl>
            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel sx={{ color: '#9c27b0' }}>Filter by User</InputLabel>
              <Select
                value={filterAssignedTo}
                onChange={(e) => setFilterAssignedTo(e.target.value as string)}
                sx={{
                  '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.8)', borderRadius: 1 },
                  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#9c27b0' },
                }}
              >
                <MenuItem value="all">All</MenuItem>
                {users.map((user) => (
                  <MenuItem key={user._id} value={user._id}>
                    {user.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <ToggleButtonGroup
              value={viewMode}
              exclusive
              onChange={(_, newView) => setViewMode(newView)}
              sx={{ mb: 2 }}
            >
              <ToggleButton value="list" sx={{ background: '#9c27b0', color: '#fff', '&.Mui-selected': { background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)' }, '&:hover': { background: '#ab47bc' } }}>
                List View
              </ToggleButton>
              <ToggleButton value="table" sx={{ background: '#2196f3', color: '#fff', '&.Mui-selected': { background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)' }, '&:hover': { background: '#42a5f5' } }}>
                Table View
              </ToggleButton>
            </ToggleButtonGroup>
          </Box>
        </Box>
        {viewMode === 'table' && (
          <Table>
            <TableHead>
              <TableRow>
                {['title', 'status', 'priority', 'dueDate', 'isRecurring', 'templateId', 'assignedTo'].map((key) => (
                  <TableCell
                    key={key}
                    onClick={() => handleSort(key as keyof Task)}
                    style={{ cursor: 'pointer' }}
                  >
                    {key.charAt(0).toUpperCase() + key.slice(1)}
                    {sortConfig?.key === key && (sortConfig.direction === 'asc' ? ' ↑' : ' ↓')}
                  </TableCell>
                ))}
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredTasks.map((task) => (
                <TableRow key={task._id}>
                  <TableCell>
                    {editMode === task._id ? (
                      <TextField
                        value={editTask?.title || ''}
                        onChange={(e) => handleChange('title', e.target.value)}
                        fullWidth
                      />
                    ) : (
                      task.title
                    )}
                  </TableCell>
                  <TableCell>
                    {editMode === task._id ? (
                      <Select
                        value={editTask?.status || 'pending'}
                        onChange={(e) => handleChange('status', e.target.value)}
                        fullWidth
                      >
                        <MenuItem value="pending">Pending</MenuItem>
                        <MenuItem value="in-progress">In Progress</MenuItem>
                        <MenuItem value="completed">Completed</MenuItem>
                      </Select>
                    ) : (
                      task.status
                    )}
                  </TableCell>
                  <TableCell>
                    {editMode === task._id ? (
                      <Select
                        value={editTask?.priority || 'Normal'}
                        onChange={(e) => handleChange('priority', e.target.value)}
                        fullWidth
                      >
                        <MenuItem value="Urgent">Urgent</MenuItem>
                        <MenuItem value="High">High</MenuItem>
                        <MenuItem value="Normal">Normal</MenuItem>
                        <MenuItem value="Low">Low</MenuItem>
                      </Select>
                    ) : (
                      task.priority
                    )}
                  </TableCell>
                  <TableCell>
                    {editMode === task._id ? (
                      <TextField
                        type="date"
                        value={editTask?.dueDate || ''}
                        onChange={(e) => handleChange('dueDate', e.target.value)}
                        fullWidth
                      />
                    ) : (
                      task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'
                    )}
                  </TableCell>
                  <TableCell>
                    {editMode === task._id ? (
                      <Select
                        value={editTask?.isRecurring ? 'true' : 'false'}
                        onChange={(e) => handleChange('isRecurring', e.target.value)}
                        fullWidth
                      >
                        <MenuItem value="true">Yes</MenuItem>
                        <MenuItem value="false">No</MenuItem>
                      </Select>
                    ) : (
                      task.isRecurring ? 'Yes' : 'No'
                    )}
                  </TableCell>
                  <TableCell>
                    {templates.find(t => t._id === task.templateId)?.title || 'Aucun'}
                  </TableCell>
                  <TableCell>
                    {editMode === task._id ? (
                      <Select
                        value={editTask?.assignedTo || ''}
                        onChange={(e) => handleChange('assignedTo', e.target.value)}
                        fullWidth
                      >
                        <MenuItem value="">Aucun</MenuItem>
                        {users.map((user) => (
                          <MenuItem key={user._id} value={user._id}>
                            {user.name}
                          </MenuItem>
                        ))}
                      </Select>
                    ) : (
                      users.find(u => u._id === task.assignedTo)?.name || 'Aucun'
                    )}
                  </TableCell>
                  <TableCell>
                    {editMode === task._id ? (
                      <IconButton onClick={handleSave} color="primary" sx={{ color: '#9c27b0' }}>
                        <Save />
                      </IconButton>
                    ) : (
                      <IconButton onClick={() => handleEdit(task)} color="primary" sx={{ color: '#e91e63' }}>
                        <Edit />
                      </IconButton>
                    )}
                  </TableCell>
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
                  Status: {task.status}
                </Typography>
                {task.dueDate && (
                  <Typography variant="body2" color="textSecondary">
                    Due: {new Date(task.dueDate).toLocaleDateString()}
                  </Typography>
                )}
                <Typography variant="body2" color="textSecondary">
                  Priority: {task.priority || 'Normal'}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Modèle: {templates.find(t => t._id === task.templateId)?.title || 'Aucun'}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  User: {users.find(u => u._id === task.assignedTo)?.name || 'Aucun'}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </Box>
    </Container>
  );
};

export default ListView;