// src/components/TaskForm.tsx
import React, { useState, useEffect } from 'react';
import axios, { AxiosError } from 'axios';
import {
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Box,
  Typography,
  IconButton,
  Checkbox,
  CircularProgress,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { useNavigate } from 'react-router-dom';
import { SelectChangeEvent } from '@mui/material/Select';

interface TaskTemplate {
  _id: string;
  title: string;
  description?: string;
  priority?: string;
  recurrence?: string;
  subtasks?: { title: string; completed: boolean }[];
  dueDateOffset?: number;
  projectId?: string;
}

interface Project {
  _id: string;
  title: string;
}

interface User {
  _id: string;
  username: string;
}

interface Task {
  _id: string;
  title: string;
}

interface Subtask {
  title: string;
  completed: boolean;
}

interface TaskFormProps {
  onTaskCreated: () => void; // Callback pour rafraîchir la liste des tâches
}

const TaskForm: React.FC<TaskFormProps> = ({ onTaskCreated }) => {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [templateId, setTemplateId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [projectId, setProjectId] = useState('');
  const [status, setStatus] = useState('pending');
  const [dueDate, setDueDate] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [subtasks, setSubtasks] = useState<Subtask[]>([{ title: '', completed: false }]);
  const [priority, setPriority] = useState<'Urgent' | 'High' | 'Normal' | 'Low'>('Normal');
  const [assignedTo, setAssignedTo] = useState<string | null>(null);
  const [dependsOn, setDependsOn] = useState<string[]>([]);
  const [timeSpent, setTimeSpent] = useState<number>(0);
  const [duration, setDuration] = useState<number>(1);
  const [error, setError] = useState('');
  const [prompt, setPrompt] = useState(''); // Nouveau : Prompt pour AI
  const [aiLoading, setAiLoading] = useState(false);

  // Charger les données nécessaires
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      setError('Veuillez vous connecter');
      navigate('/login');
      return;
    }

    const fetchTemplates = async () => {
      try {
        const response = await axios.get('http://localhost:3000/task-templates', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTemplates(response.data);
      } catch (err) {
        const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
        setError(`Erreur lors du chargement des modèles: ${errorMessage}`);
        console.error('Erreur fetchTemplates:', errorMessage);
      }
    };

    const fetchProjects = async () => {
      try {
        const response = await axios.get('http://localhost:3000/projects', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setProjects(response.data);
      } catch (err) {
        const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
        setError(`Erreur lors du chargement des projets: ${errorMessage}`);
        console.error('Erreur fetchProjects:', errorMessage);
      }
    };

    const fetchUsers = async () => {
      try {
        const response = await axios.get('http://localhost:3000/users', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUsers(response.data);
      } catch (err) {
        const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
        setError(`Erreur lors du chargement des utilisateurs: ${errorMessage}`);
        console.error('Erreur fetchUsers:', errorMessage);
      }
    };

    const fetchTasks = async () => {
      try {
        const response = await axios.get('http://localhost:3000/tasks', {
          headers: { Authorization: `Bearer ${token}` },
        });
        setTasks(response.data);
      } catch (err) {
        const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
        setError(`Erreur lors du chargement des tâches: ${errorMessage}`);
        console.error('Erreur fetchTasks:', errorMessage);
      }
    };

    Promise.all([fetchTemplates(), fetchProjects(), fetchUsers(), fetchTasks()]);
  }, [navigate]);

  // Gérer la sélection d'un modèle
  const handleTemplateChange = async (e: SelectChangeEvent<string>) => {
    const id = e.target.value;
    setTemplateId(id);
    if (id) {
      try {
        const response = await axios.get(`http://localhost:3000/task-templates/${id}`, {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        const template = response.data;
        setTitle(template.title || '');
        setDescription(template.description || '');
        setPriority((template.priority as 'Urgent' | 'High' | 'Normal' | 'Low') || 'Normal');
        setIsRecurring(template.recurrence !== 'aucun');
        setDueDate(template.dueDateOffset ? new Date(Date.now() + template.dueDateOffset * 24 * 60 * 60 * 1000).toISOString().split('T')[0] : '');
        setProjectId(template.projectId || '');
        setSubtasks(template.subtasks?.length ? template.subtasks : [{ title: '', completed: false }]);
      } catch (err) {
        const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
        setError(`Erreur lors du chargement du modèle: ${errorMessage}`);
        console.error('Erreur handleTemplateChange:', errorMessage);
      }
    } else {
      setTitle('');
      setDescription('');
      setPriority('Normal');
      setIsRecurring(false);
      setDueDate('');
      setProjectId('');
      setSubtasks([{ title: '', completed: false }]);
      setAssignedTo(null);
      setDependsOn([]);
      setTimeSpent(0);
      setDuration(1);
    }
  };

  // Ajouter une sous-tâche
  const addSubtask = () => {
    setSubtasks([...subtasks, { title: '', completed: false }]);
  };

  // Mettre à jour une sous-tâche
  const updateSubtask = (index: number, field: keyof Subtask, value: string | boolean) => {
    const newSubtasks = [...subtasks];
    newSubtasks[index][field] = value as never;
    setSubtasks(newSubtasks);
  };

  // Supprimer une sous-tâche
  const removeSubtask = (index: number) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
  };

  // Créer une tâche
  const handleSubmit = async () => {
    try {
      const createTaskDto = {
        title,
        description,
        projectId,
        status,
        dueDate: dueDate || undefined,
        isRecurring,
        subtasks: subtasks.filter((s) => s.title),
        priority,
        templateId: templateId || undefined,
        assignedTo: assignedTo || undefined,
        dependsOn: dependsOn.length ? dependsOn : undefined,
        timeSpent,
        duration,
      };
      await axios.post('http://localhost:3000/tasks', createTaskDto, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      onTaskCreated();
      setTemplateId('');
      setTitle('');
      setDescription('');
      setProjectId('');
      setStatus('pending');
      setDueDate('');
      setIsRecurring(false);
      setSubtasks([{ title: '', completed: false }]);
      setPriority('Normal');
      setAssignedTo(null);
      setDependsOn([]);
      setTimeSpent(0);
      setDuration(1);
      setError('');
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
      setError(`Erreur lors de la création de la tâche: ${errorMessage}`);
      console.error('Erreur handleSubmit:', errorMessage);
    }
  };
  const handleAiSuggest = async () => {
    if (!prompt.trim()) return;
    try {
      setAiLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.post('http://localhost:3000/tasks/ai-suggest', { prompt }, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const suggestion = response.data;
      setTitle(suggestion.title || title);
      setDescription(suggestion.description || description);
      setPriority(suggestion.priority || priority);
      setSubtasks(suggestion.subtasks || subtasks);
      setDuration(suggestion.duration || duration);
      setPrompt(''); // Clear prompt
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? err.response?.data?.message || err.message : 'Erreur AI';
      setError(errorMessage);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', mt: 4, p: 2 }}>
      <Typography variant="h5" gutterBottom>Créer une tâche</Typography>
      {error && <Typography color="error">{error}</Typography>}
      <Box sx={{ mb: 2, p: 2, backgroundColor: 'rgba(33, 150, 243, 0.1)', borderRadius: 1 }}>
        <Typography variant="subtitle1" sx={{ mb: 1, color: '#2196f3' }}>Générer avec AI</Typography>
        <TextField
          label="Décrivez votre tâche (ex. 'Tâche urgente pour marketing, deadline demain')"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          fullWidth
          multiline
          rows={2}
          sx={{ mb: 1 }}
        />
        <Button
          variant="contained"
          onClick={handleAiSuggest}
          disabled={!prompt || aiLoading}
          sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3)', '&:hover': { background: 'linear-gradient(135deg, #7b1fa2, #1976d2)' } }}
        >
          {aiLoading ? <CircularProgress size={20} color="inherit" /> : 'Générer Suggestion'}
        </Button>
        </Box>
      <FormControl fullWidth margin="normal">
        <InputLabel>Modèle</InputLabel>
        <Select value={templateId} onChange={handleTemplateChange}>
          <MenuItem value="">Aucun modèle</MenuItem>
          {templates.map((template) => (
            <MenuItem key={template._id} value={template._id}>
              {template.title}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Titre"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        fullWidth
        margin="normal"
        required
      />
      <TextField
        label="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        fullWidth
        margin="normal"
        multiline
        rows={3}
      />
      <FormControl fullWidth margin="normal">
        <InputLabel>Projet</InputLabel>
        <Select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value as string)}
          required
        >
          <MenuItem value="">Sélectionner un projet</MenuItem>
          {projects.map((project) => (
            <MenuItem key={project._id} value={project._id}>
              {project.title}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl fullWidth margin="normal">
        <InputLabel>Assigné à</InputLabel>
        <Select
          value={assignedTo || ''}
          onChange={(e) => setAssignedTo(e.target.value as string || null)}
        >
          <MenuItem value="">Non assigné</MenuItem>
          {users.map((user) => (
            <MenuItem key={user._id} value={user._id}>
              {user.username}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <FormControl fullWidth margin="normal">
        <InputLabel>Dépend de</InputLabel>
        <Select
          multiple
          value={dependsOn}
          onChange={(e) => setDependsOn(e.target.value as string[])}
          renderValue={(selected) => (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              {selected.map((value) => (
                <span key={value}>{tasks.find(t => t._id === value)?.title || value}</span>
              ))}
            </Box>
          )}
        >
          {tasks.map((task) => (
            <MenuItem key={task._id} value={task._id}>
              {task.title}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <TextField
        label="Temps passé (heures)"
        type="number"
        value={timeSpent}
        onChange={(e) => setTimeSpent(Number(e.target.value))}
        fullWidth
        margin="normal"
        inputProps={{ min: 0 }}
      />
      <TextField
        label="Durée (jours)"
        type="number"
        value={duration}
        onChange={(e) => setDuration(Number(e.target.value))}
        fullWidth
        margin="normal"
        inputProps={{ min: 1 }}
      />
      <FormControl fullWidth margin="normal">
        <InputLabel>Statut</InputLabel>
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value as string)}
        >
          <MenuItem value="pending">En attente</MenuItem>
          <MenuItem value="in-progress">En cours</MenuItem>
          <MenuItem value="completed">Terminé</MenuItem>
        </Select>
      </FormControl>
      <TextField
        label="Date d'échéance"
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        fullWidth
        margin="normal"
        InputLabelProps={{ shrink: true }}
      />
      <FormControl fullWidth margin="normal">
        <InputLabel>Récurrence</InputLabel>
        <Select
          value={isRecurring ? 'true' : 'false'}
          onChange={(e) => setIsRecurring(e.target.value === 'true')}
        >
          <MenuItem value="true">Oui</MenuItem>
          <MenuItem value="false">Non</MenuItem>
        </Select>
      </FormControl>
      <Typography variant="subtitle1" sx={{ mt: 2 }}>
        Sous-tâches
      </Typography>
      {subtasks.map((subtask, index) => (
        <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <Checkbox
            checked={subtask.completed}
            onChange={(e) => updateSubtask(index, 'completed', e.target.checked)}
          />
          <TextField
            label={`Sous-tâche ${index + 1}`}
            value={subtask.title}
            onChange={(e) => updateSubtask(index, 'title', e.target.value)}
            fullWidth
            margin="normal"
          />
          <IconButton onClick={() => removeSubtask(index)} color="error">
            <DeleteIcon />
          </IconButton>
        </Box>
      ))}
      <Button onClick={addSubtask} variant="outlined" sx={{ mb: 2 }}>
        Ajouter une sous-tâche
      </Button>
      <FormControl fullWidth margin="normal">
        <InputLabel>Priorité</InputLabel>
        <Select
          value={priority}
          onChange={(e) => setPriority(e.target.value as 'Urgent' | 'High' | 'Normal' | 'Low')}
        >
          <MenuItem value="Urgent">Urgent</MenuItem>
          <MenuItem value="High">Haut</MenuItem>
          <MenuItem value="Normal">Normal</MenuItem>
          <MenuItem value="Low">Faible</MenuItem>
        </Select>
      </FormControl>
      <Button
        variant="contained"
        onClick={handleSubmit}
        disabled={!title || !projectId}
        fullWidth
        sx={{ mt: 2 }}
      >
        Créer la tâche
      </Button>
    </Box>
  );
};

export default TaskForm;