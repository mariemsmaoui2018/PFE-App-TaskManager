import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  List,
  ListItem,
  ListItemText,
  TextField,
  Button,
  IconButton,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Alert,
  Collapse,
  Checkbox,
} from '@mui/material';
import { Edit, Delete, PlayArrow, Stop, Add } from '@mui/icons-material';
import axios, { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { SelectChangeEvent } from '@mui/material/Select';
interface Task {
  _id: string;
  title: string;
  description: string;
  projectId: string | { _id: string; title: string };
  status: string;
  dueDate: string;
  isRecurring: boolean;
  priority?: 'Urgent' | 'High' | 'Normal' | 'Low';
  templateId?: string;
  timeEntries: { start: string; end: string | null; billable: boolean; duration: number | null }[];
  dependsOn?: string[];
  location?: string;
  subtasks?: { title: string; completed: boolean }[];
  assignedTo?: string; // Added assignedTo
}
interface Project {
  _id: string;
  title: string;
}
interface TaskTemplate {
  _id: string;
  title: string;
  description?: string;
  priority?: string;
  recurrence?: string;
  dueDateOffset?: number;
  projectId?: string;
}
const TaskList: React.FC = () => {
  const { token, role } = useAuth(); // Added role from useAuth
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('pending');
  const [dueDate, setDueDate] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [priority, setPriority] = useState<'Urgent' | 'High' | 'Normal' | 'Low'>('Normal');
  const [templateId, setTemplateId] = useState('');
  const [dependsOn, setDependsOn] = useState<string[]>([]);
  const [location, setLocation] = useState('');
  const [subtasks, setSubtasks] = useState<{ title: string; completed: boolean }[]>([]);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editProjectId, setEditProjectId] = useState<string | undefined>(undefined);
  const [editStatus, setEditStatus] = useState('pending');
  const [editDueDate, setEditDueDate] = useState('');
  const [editIsRecurring, setEditIsRecurring] = useState(false);
  const [editPriority, setEditPriority] = useState<'Urgent' | 'High' | 'Normal' | 'Low'>('Normal');
  const [editTemplateId, setEditTemplateId] = useState('');
  const [editDependsOn, setEditDependsOn] = useState<string[]>([]);
  const [editLocation, setEditLocation] = useState('');
  const [editSubtasks, setEditSubtasks] = useState<{ title: string; completed: boolean }[]>([]);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [duration, setDuration] = useState(1); // Duration (days) - Fix for 'setDuration' error
  // State for real-time durations
  const [realTimeDurations, setRealTimeDurations] = useState<{ [key: string]: number }>({});
  // Function to format duration in hours/minutes/seconds
  const formatDuration = (milliseconds: number) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };
  // Update real-time durations
  useEffect(() => {
    const intervals: NodeJS.Timeout[] = [];
    tasks.forEach((task) => {
      const activeEntry = task.timeEntries.find(entry => !entry.end);
      if (activeEntry && task.status === 'in-progress') {
        const interval = setInterval(() => {
          const startTime = new Date(activeEntry.start).getTime();
          const now = Date.now();
          const durationInMs = now - startTime;
          setRealTimeDurations((prev) => ({
            ...prev,
            [task._id]: durationInMs,
          }));
        }, 1000); // Update every second
        intervals.push(interval);
      }
    });
    // Clean up intervals on unmount
    return () => intervals.forEach(clearInterval);
  }, [tasks]);
  const fetchTasks = async () => {
    if (!token) return;
    try {
      const response = await axios.get('http://localhost:3000/tasks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      let tasksData = response.data;
      if (role !== 'admin') {
        // Filter only tasks assigned to the user
        const userResponse = await axios.get('http://localhost:3000/users/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        const userId = userResponse.data._id;
        tasksData = tasksData.filter((task: Task) => task.assignedTo && task.assignedTo === userId);
      }
      setTasks(tasksData);
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
      setError(`Error loading tasks: ${errorMessage}`);
      console.error('fetchTasks error:', errorMessage);
    }
  };
  const fetchProjects = async () => {
    try {
      const response = await axios.get('http://localhost:3000/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setProjects(response.data);
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
      setError(`Error loading projects: ${errorMessage}`);
      console.error('fetchProjects error:', errorMessage);
    }
  };
  const fetchTemplates = async () => {
    try {
      const response = await axios.get('http://localhost:3000/task-templates', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTemplates(response.data);
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
      setError(`Error loading templates: ${errorMessage}`);
      console.error('fetchTemplates error:', errorMessage);
    }
  };
  useEffect(() => {
    if (token) {
      Promise.all([fetchTasks(), fetchProjects(), fetchTemplates()]).finally(() => setLoading(false));
    } else {
      setError('Please log in');
      setLoading(false);
    }
  }, [token]);
  const handleTemplateChange = async (e: SelectChangeEvent<string>) => {
    const id = e.target.value;
    setTemplateId(id);
    if (id) {
      try {
        const response = await axios.get(`http://localhost:3000/task-templates/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const template = response.data;
        setTitle(template.title || '');
        setDescription(template.description || '');
        setPriority((template.priority as 'Urgent' | 'High' | 'Normal' | 'Low') || 'Normal');
        setIsRecurring(template.recurrence !== 'none');
        setDueDate(template.dueDateOffset ? new Date(Date.now() + template.dueDateOffset * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : '');
        setProjectId(template.projectId || '');
      } catch (err) {
        const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
        setError(`Error loading template: ${errorMessage}`);
        console.error('handleTemplateChange error:', errorMessage);
      }
    } else {
      setTitle('');
      setDescription('');
      setPriority('Normal');
      setIsRecurring(false);
      setDueDate('');
      setProjectId('');
    }
  };
  const handleEditTemplateChange = async (e: SelectChangeEvent<string>) => {
    const id = e.target.value;
    setEditTemplateId(id);
    if (id) {
      try {
        const response = await axios.get(`http://localhost:3000/task-templates/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const template = response.data;
        setEditTitle(template.title || '');
        setEditDescription(template.description || '');
        setEditPriority((template.priority as 'Urgent' | 'High' | 'Normal' | 'Low') || 'Normal');
        setEditIsRecurring(template.recurrence !== 'none');
        setEditDueDate(template.dueDateOffset ? new Date(Date.now() + template.dueDateOffset * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : '');
        setEditProjectId(template.projectId || '');
      } catch (err) {
        const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
        setError(`Error loading template: ${errorMessage}`);
        console.error('handleEditTemplateChange error:', errorMessage);
      }
    }
  };
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const newTask = {
        title,
        description,
        projectId,
        status,
        dueDate,
        isRecurring,
        priority,
        templateId: templateId || undefined,
        dependsOn,
        location,
        subtasks,
      };
      await axios.post('http://localhost:3000/tasks', newTask, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setTitle('');
      setDescription('');
      setProjectId('');
      setStatus('pending');
      setDueDate('');
      setIsRecurring(false);
      setPriority('Normal');
      setTemplateId('');
      setDependsOn([]);
      setLocation('');
      setSubtasks([]);
      fetchTasks();
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
      setError(`Error creating task: ${errorMessage}`);
      console.error('handleCreateTask error:', errorMessage);
    }
  };
  const handleEditTask = (task: Task) => {
    setEditingTaskId(task._id);
    setEditTitle(task.title);
    setEditDescription(task.description || '');
    const projectIdValue = typeof task.projectId === 'string' ? task.projectId : (task.projectId as any)?._id;
    setEditProjectId(projectIdValue || '');
    setEditStatus(task.status);
    setEditDueDate(task.dueDate ? task.dueDate.split('T')[0] : '');
    setEditIsRecurring(task.isRecurring);
    setEditPriority(task.priority || 'Normal');
    setEditTemplateId(task.templateId || '');
    setEditDependsOn(task.dependsOn || []);
    setEditLocation(task.location || '');
    setEditSubtasks(task.subtasks || []);
  };
  const handleUpdateTask = async (taskId: string) => {
    setError('');
    if (!editProjectId || !projects.some(p => p._id === editProjectId)) {
      setError('Invalid project');
      return;
    }
    try {
      const updatedTask = {
        title: editTitle,
        description: editDescription,
        projectId: editProjectId,
        status: editStatus,
        dueDate: editDueDate ? `${editDueDate}T00:00:00Z` : undefined,
        isRecurring: editIsRecurring,
        priority: editPriority,
        templateId: editTemplateId || undefined,
        dependsOn: editDependsOn,
        location: editLocation,
        subtasks: editSubtasks,
      };
      const response = await axios.put(`http://localhost:3000/tasks/${taskId}`, updatedTask, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEditingTaskId(null);
      setEditTemplateId('');
      fetchTasks();
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
      setError(`Error updating task: ${errorMessage}`);
      console.error('handleUpdateTask error:', errorMessage);
    }
  };
  const handleDeleteTask = async (taskId: string) => {
    setError('');
    try {
      await axios.delete(`http://localhost:3000/tasks/${taskId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchTasks();
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
      setError(`Error deleting task: ${errorMessage}`);
      console.error('handleDeleteTask error:', errorMessage);
    }
  };
  const startTimeTracking = async (taskId: string) => {
    try {
      await axios.post(`http://localhost:3000/tasks/${taskId}/time/start`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchTasks();
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
      setError(`Error starting time tracking: ${errorMessage}`);
      console.error('startTimeTracking error:', errorMessage);
    }
  };
  const stopTimeTracking = async (taskId: string) => {
    try {
      await axios.post(`http://localhost:3000/tasks/${taskId}/time/stop`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchTasks();
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Unknown error';
      setError(`Error stopping time tracking: ${errorMessage}`);
      console.error('stopTimeTracking error:', errorMessage);
    }
  };
  const handleExpandClick = (taskId: string) => {
    setExpandedTaskId(expandedTaskId === taskId ? null : taskId);
  };
  const addSubtask = () => {
    setSubtasks([...subtasks, { title: '', completed: false }]);
  };
  const updateSubtask = (index: number, field: keyof { title: string; completed: boolean }, value: string | boolean) => {
    const newSubtasks = [...subtasks];
    (newSubtasks[index] as any)[field] = value;
    setSubtasks(newSubtasks);
  };
  const addEditSubtask = () => {
    setEditSubtasks([...editSubtasks, { title: '', completed: false }]);
  };
  const updateEditSubtask = (index: number, field: keyof { title: string; completed: boolean }, value: string | boolean) => {
    const newSubtasks = [...editSubtasks];
    (newSubtasks[index] as any)[field] = value;
    setEditSubtasks(newSubtasks);
  };
  if (loading) return <CircularProgress />;
  if (error) return <Alert severity="error">{error}</Alert>;
  return (
    <Container
      maxWidth="sm"
      sx={{
        mt: 8,
        background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(33, 150, 243, 0.1), rgba(233, 30, 99, 0.1))',
        minHeight: '80vh',
        borderRadius: 2,
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
        padding: 3,
      }}
    >
      <Typography
        variant="h4"
        gutterBottom
        sx={{
          color: '#9c27b0',
          fontWeight: 'bold',
          textAlign: 'center',
          textTransform: 'uppercase',
          letterSpacing: 1,
        }}
      >
        Task List
      </Typography>
      <Box component="form" onSubmit={handleCreateTask} sx={{ mb: 4 }}>
        <FormControl fullWidth margin="normal">
          <InputLabel sx={{ color: '#9c27b0' }}>Template</InputLabel>
          <Select value={templateId} onChange={handleTemplateChange} sx={{ color: '#424242' }}>
            <MenuItem value="">No template</MenuItem>
            {templates.map((template) => (
              <MenuItem key={template._id} value={template._id} sx={{ color: '#424242' }}>
                {template.title}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          fullWidth
          margin="normal"
          InputLabelProps={{ style: { color: '#9c27b0' } }}
          InputProps={{ style: { color: '#424242' } }}
        />
        <TextField
          label="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          fullWidth
          margin="normal"
          InputLabelProps={{ style: { color: '#9c27b0' } }}
          InputProps={{ style: { color: '#424242' } }}
        />
        <FormControl fullWidth margin="normal">
          <InputLabel sx={{ color: '#9c27b0' }}>Project</InputLabel>
          <Select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value as string)}
            required
            sx={{ color: '#424242' }}
          >
            <MenuItem value="">Select a project</MenuItem>
            {projects.map((project) => (
              <MenuItem key={project._id} value={project._id} sx={{ color: '#424242' }}>
                {project.title}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <FormControl fullWidth margin="normal">
          <InputLabel sx={{ color: '#9c27b0' }}>Dependent Tasks</InputLabel>
          <Select
            multiple
            value={dependsOn}
            onChange={(e) => setDependsOn(e.target.value as string[])}
            sx={{ color: '#424242' }}
          >
            {tasks.map((task) => (
              <MenuItem key={task._id} value={task._id} sx={{ color: '#424242' }}>
                {task.title}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <TextField
          label="Location (e.g., France, Lyon)"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          fullWidth
          margin="normal"
          InputLabelProps={{ style: { color: '#9c27b0' } }}
          InputProps={{ style: { color: '#424242' } }}
        />
        <FormControl fullWidth margin="normal">
          <InputLabel sx={{ color: '#9c27b0' }}>Subtasks</InputLabel>
          {subtasks.map((subtask, index) => (
            <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <TextField
                value={subtask.title}
                onChange={(e) => updateSubtask(index, 'title', e.target.value)}
                fullWidth
                margin="dense"
                InputProps={{ style: { color: '#424242' } }}
              />
              <Checkbox
                checked={subtask.completed}
                onChange={(e) => updateSubtask(index, 'completed', e.target.checked)}
                color="primary"
              />
            </Box>
          ))}
          <Button
            variant="outlined"
            startIcon={<Add />}
            onClick={addSubtask}
            sx={{ mt: 1, color: '#9c27b0', borderColor: '#9c27b0' }}
          >
            Add a subtask
          </Button>
        </FormControl>
        <FormControl fullWidth margin="normal">
          <InputLabel sx={{ color: '#9c27b0' }}>Status</InputLabel>
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as string)}
            sx={{ color: '#424242' }}
          >
            <MenuItem value="pending">Pending</MenuItem>
            <MenuItem value="in-progress">In Progress</MenuItem>
            <MenuItem value="completed">Completed</MenuItem>
          </Select>
        </FormControl>
        <TextField
          label="Due Date"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          fullWidth
          margin="normal"
          InputLabelProps={{ shrink: true, style: { color: '#9c27b0' } }}
          InputProps={{ style: { color: '#424242' } }}
        />
        <FormControl fullWidth margin="normal">
          <InputLabel sx={{ color: '#9c27b0' }}>Recurring</InputLabel>
          <Select
            value={isRecurring ? 'true' : 'false'}
            onChange={(e) => setIsRecurring(e.target.value === 'true')}
            sx={{ color: '#424242' }}
          >
            <MenuItem value="true">Yes</MenuItem>
            <MenuItem value="false">No</MenuItem>
          </Select>
        </FormControl>
        <FormControl fullWidth margin="normal">
          <InputLabel sx={{ color: '#9c27b0' }}>Priority</InputLabel>
          <Select
            value={priority}
            onChange={(e) => setPriority(e.target.value as 'Urgent' | 'High' | 'Normal' | 'Low')}
            sx={{ color: '#424242' }}
          >
            <MenuItem value="Urgent">Urgent</MenuItem>
            <MenuItem value="High">High</MenuItem>
            <MenuItem value="Normal">Normal</MenuItem>
            <MenuItem value="Low">Low</MenuItem>
          </Select>
        </FormControl>
        <Button
          type="submit"
          variant="contained"
          sx={{
            mt: 2,
            background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
            color: '#fff',
            '&:hover': {
              background: 'linear-gradient(135deg, #7b1fa2, #1976d2, #c2185b)',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)',
            },
          }}
        >
          Create Task
        </Button>
      </Box>
      <List>
        {tasks.map((task) => {
          const lastEntry = task.timeEntries[task.timeEntries.length - 1];
          const stoppedDurationMs = lastEntry?.end && lastEntry.duration ? lastEntry.duration * 60000 : 0; // Convert minutes to milliseconds
          const totalDurationMs = task.timeEntries.reduce((sum, entry) => sum + (entry.duration || 0) * 60000, 0); // Total in milliseconds
          return (
            <div key={task._id}>
              <ListItem
                sx={{
                  mb: 2,
                  borderRadius: 1,
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
                  backgroundColor: '#ffffff',
                  transition: 'transform 0.3s',
                  '&:hover': { transform: 'scale(1.02)' },
                }}
                secondaryAction={
                  <Box sx={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 1 }}>
                    <IconButton
                      edge="end"
                      onClick={() => handleEditTask(task)}
                      sx={{
                        color: '#9c27b0',
                        mb: 0.5,
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'scale(1.1)',
                          boxShadow: '0 2px 4px rgba(156, 39, 176, 0.3)',
                          backgroundColor: 'rgba(156, 39, 176, 0.1)',
                          borderRadius: '50%',
                        },
                      }}
                    >
                      <Edit />
                    </IconButton>
                    <IconButton
                      edge="end"
                      onClick={() => handleDeleteTask(task._id)}
                      sx={{
                        color: '#e91e63',
                        mb: 0.5,
                        transition: 'all 0.3s ease',
                        '&:hover': {
                          transform: 'scale(1.1)',
                          boxShadow: '0 2px 4px rgba(233, 30, 99, 0.3)',
                          backgroundColor: 'rgba(233, 30, 99, 0.1)',
                          borderRadius: '50%',
                        },
                      }}
                    >
                      <Delete />
                    </IconButton>
                    {task.timeEntries.some(entry => !entry.end) ? (
                      <IconButton
                        edge="end"
                        onClick={() => stopTimeTracking(task._id)}
                        sx={{
                          color: '#e91e63',
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            transform: 'scale(1.1)',
                            boxShadow: '0 2px 4px rgba(233, 30, 99, 0.3)',
                            backgroundColor: 'rgba(233, 30, 99, 0.1)',
                            borderRadius: '50%',
                          },
                        }}
                      >
                        <Stop />
                      </IconButton>
                    ) : (
                      <IconButton
                        edge="end"
                        onClick={() => startTimeTracking(task._id)}
                        sx={{
                          color: '#2196f3',
                          transition: 'all 0.3s ease',
                          '&:hover': {
                            transform: 'scale(1.1)',
                            boxShadow: '0 2px 4px rgba(33, 150, 243, 0.3)',
                            backgroundColor: 'rgba(33, 150, 243, 0.1)',
                            borderRadius: '50%',
                          },
                        }}
                      >
                        <PlayArrow />
                      </IconButton>
                    )}
                  </Box>
                }
                onClick={() => handleExpandClick(task._id)}
                style={{ cursor: 'pointer' }}
              >
                <ListItemText
                  primary={task.title}
                  primaryTypographyProps={{ fontWeight: 'bold', color: '#2196f3' }}
                  secondary={
                    task.timeEntries.some(entry => !entry.end) && task.status === 'in-progress'
                      ? `Time in progress: ${realTimeDurations[task._id] ? formatDuration(realTimeDurations[task._id]) : '00:00:00'}`
                      : lastEntry?.end
                        ? `Stopped time: ${formatDuration(stoppedDurationMs)}`
                        : null
                  }
                />
              </ListItem>
              <Collapse in={expandedTaskId === task._id} timeout="auto" unmountOnExit>
                <Box sx={{ pl: 4, pb: 2, color: '#757575' }}>
                  {`Status: ${task.status}, Due Date: ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}, Recurring: ${task.isRecurring ? 'Yes' : 'No'}, Priority: ${task.priority || 'Normal'}`}
                  {task.templateId ? `, Template: ${templates.find(t => t._id === task.templateId)?.title || 'Unknown'}` : ''}
                  {task.dependsOn && task.dependsOn.length > 0 ? `, Depends on: ${task.dependsOn.map(id => tasks.find(t => t._id === id)?.title || 'Unknown').join(', ')}` : ''}
                  {task.location ? `, Location: ${task.location}` : ''}
                  <br />
                  {`Total Time: ${formatDuration(totalDurationMs)}`}
                  {realTimeDurations[task._id] && task.status === 'in-progress' && (
                    <Typography variant="caption" sx={{ color: '#757575' }}>
                      {`, Time in progress: ${formatDuration(realTimeDurations[task._id])}`}
                    </Typography>
                  )}
                  {lastEntry?.end && (
                    <Typography variant="caption" sx={{ color: '#757575' }}>
                      {`, Last duration: ${formatDuration(stoppedDurationMs)}`}
                    </Typography>
                  )}
                  {task.subtasks && task.subtasks.length > 0 && (
                    <div>
                      <Typography variant="caption" sx={{ color: '#757575' }}>Subtasks:</Typography>
                      {task.subtasks.map((subtask, index) => (
                        <Typography key={index} variant="caption" sx={{ color: '#757575' }}>
                          {`${subtask.title} - ${subtask.completed ? 'Completed' : 'In Progress'}`}
                        </Typography>
                      ))}
                    </div>
                  )}
                  {task.timeEntries.length > 0 && (
                    <div>
                      <Typography variant="caption" sx={{ color: '#757575' }}>History:</Typography>
                      {task.timeEntries.map((entry, index) => (
                        <Typography key={index} variant="caption" sx={{ color: '#757575' }}>
                          {`Start: ${new Date(entry.start).toLocaleString()}, End: ${entry.end ? new Date(entry.end).toLocaleString() : 'In Progress'}, Duration: ${entry.duration ? formatDuration(entry.duration * 60000) : 'N/A'}, Billable: ${entry.billable ? 'Yes' : 'No'}`}
                        </Typography>
                      ))}
                    </div>
                  )}
                </Box>
              </Collapse>
              {editingTaskId === task._id && (
                <Box sx={{ width: '100%', pl: 4, pt: 2 }}>
                  <FormControl fullWidth margin="normal">
                    <InputLabel sx={{ color: '#9c27b0' }}>Template</InputLabel>
                    <Select value={editTemplateId} onChange={handleEditTemplateChange} sx={{ color: '#424242' }}>
                      <MenuItem value="">No template</MenuItem>
                      {templates.map((template) => (
                        <MenuItem key={template._id} value={template._id} sx={{ color: '#424242' }}>
                          {template.title}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    label="Title"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                    fullWidth
                    margin="normal"
                    InputLabelProps={{ style: { color: '#9c27b0' } }}
                    InputProps={{ style: { color: '#424242' } }}
                  />
                  <TextField
                    label="Description"
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    fullWidth
                    margin="normal"
                    InputLabelProps={{ style: { color: '#9c27b0' } }}
                    InputProps={{ style: { color: '#424242' } }}
                  />
                  <FormControl fullWidth margin="normal">
                    <InputLabel sx={{ color: '#9c27b0' }}>Project</InputLabel>
                    <Select
                      value={editProjectId || ''}
                      onChange={(e) => setEditProjectId(e.target.value as string)}
                      required
                      sx={{ color: '#424242' }}
                    >
                      <MenuItem value="">Select a project</MenuItem>
                      {projects.map((project) => (
                        <MenuItem key={project._id} value={project._id} sx={{ color: '#424242' }}>
                          {project.title}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <FormControl fullWidth margin="normal">
                    <InputLabel sx={{ color: '#9c27b0' }}>Dependent Tasks</InputLabel>
                    <Select
                      multiple
                      value={editDependsOn}
                      onChange={(e) => setEditDependsOn(e.target.value as string[])}
                      sx={{ color: '#424242' }}
                    >
                      {tasks.map((task) => (
                        <MenuItem key={task._id} value={task._id} sx={{ color: '#424242' }}>
                          {task.title}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    label="Location (e.g., France, Lyon)"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    fullWidth
                    margin="normal"
                    InputLabelProps={{ style: { color: '#9c27b0' } }}
                    InputProps={{ style: { color: '#424242' } }}
                  />
                  <FormControl fullWidth margin="normal">
                    <InputLabel sx={{ color: '#9c27b0' }}>Subtasks</InputLabel>
                    {editSubtasks.map((subtask, index) => (
                      <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
                        <TextField
                          value={subtask.title}
                          onChange={(e) => updateEditSubtask(index, 'title', e.target.value)}
                          fullWidth
                          margin="dense"
                          InputProps={{ style: { color: '#424242' } }}
                        />
                        <Checkbox
                          checked={subtask.completed}
                          onChange={(e) => updateEditSubtask(index, 'completed', e.target.checked)}
                          color="primary"
                        />
                      </Box>
                    ))}
                    <Button
                      variant="outlined"
                      startIcon={<Add />}
                      onClick={addEditSubtask}
                      sx={{ mt: 1, color: '#9c27b0', borderColor: '#9c27b0' }}
                    >
                      Add a subtask
                    </Button>
                  </FormControl>
                  <FormControl fullWidth margin="normal">
                    <InputLabel sx={{ color: '#9c27b0' }}>Status</InputLabel>
                    <Select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as string)}
                      sx={{ color: '#424242' }}
                    >
                      <MenuItem value="pending">Pending</MenuItem>
                      <MenuItem value="in-progress">In Progress</MenuItem>
                      <MenuItem value="completed">Completed</MenuItem>
                    </Select>
                  </FormControl>
                  <TextField
                    label="Due Date"
                    type="date"
                    value={editDueDate}
                    onChange={(e) => setEditDueDate(e.target.value)}
                    fullWidth
                    margin="normal"
                    InputLabelProps={{ shrink: true, style: { color: '#9c27b0' } }}
                    InputProps={{ style: { color: '#424242' } }}
                  />
                  <FormControl fullWidth margin="normal">
                    <InputLabel sx={{ color: '#9c27b0' }}>Recurring</InputLabel>
                    <Select
                      value={editIsRecurring ? 'true' : 'false'}
                      onChange={(e) => setEditIsRecurring(e.target.value === 'true')}
                      sx={{ color: '#424242' }}
                    >
                      <MenuItem value="true">Yes</MenuItem>
                      <MenuItem value="false">No</MenuItem>
                    </Select>
                  </FormControl>
                  <FormControl fullWidth margin="normal">
                    <InputLabel sx={{ color: '#9c27b0' }}>Priority</InputLabel>
                    <Select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as 'Urgent' | 'High' | 'Normal' | 'Low')}
                      sx={{ color: '#424242' }}
                    >
                      <MenuItem value="Urgent">Urgent</MenuItem>
                      <MenuItem value="High">High</MenuItem>
                      <MenuItem value="Normal">Normal</MenuItem>
                      <MenuItem value="Low">Low</MenuItem>
                    </Select>
                  </FormControl>
                  <Box sx={{ mt: 2 }}>
                    <Button
                      variant="contained"
                      color="primary"
                      onClick={() => handleUpdateTask(task._id)}
                      sx={{
                        mr: 1,
                        background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
                        color: '#fff',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #7b1fa2, #1976d2, #c2185b)',
                          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)',
                        },
                      }}
                    >
                      Save
                    </Button>
                    <Button
                      variant="outlined"
                      onClick={() => setEditingTaskId(null)}
                      sx={{ color: '#9c27b0', borderColor: '#9c27b0' }}
                    >
                      Cancel
                    </Button>
                  </Box>
                </Box>
              )}
            </div>
          );
        })}
      </List>
    </Container>
  );
};
export default TaskList;