import React, { useState, useEffect } from 'react';
import axios, { AxiosError } from 'axios';
import {
  TextField,
  Button,
  List,
  ListItem,
  ListItemText,
  IconButton,
  Box,
  Typography,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';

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

interface Subtask {
  title: string;
  completed: boolean;
}

const TaskTemplates: React.FC = () => {
  const [templates, setTemplates] = useState<TaskTemplate[]>([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('Normal');
  const [recurrence, setRecurrence] = useState('aucun');
  const [subtasks, setSubtasks] = useState<Subtask[]>([{ title: '', completed: false }]);
  const [dueDateOffset, setDueDateOffset] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const response = await axios.get('http://localhost:3000/task-templates', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        setTemplates(response.data);
      } catch (err) {
        const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
        setError('Erreur lors du chargement des modèles');
        console.error('Erreur fetchTemplates:', errorMessage);
      }
    };
    fetchTemplates();
  }, []);

  const addSubtask = () => {
    setSubtasks([...subtasks, { title: '', completed: false }]);
  };

  const updateSubtask = (index: number, title: string) => {
    const newSubtasks = [...subtasks];
    newSubtasks[index].title = title;
    setSubtasks(newSubtasks);
  };

  const removeSubtask = (index: number) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
  };

  const handleCreate = async () => {
    try {
      const createTaskTemplateDto = {
        title,
        description,
        priority,
        recurrence,
        subtasks: subtasks.filter((s) => s.title),
        dueDateOffset: dueDateOffset ? parseInt(dueDateOffset) : undefined,
      };
      const response = await axios.post('http://localhost:3000/task-templates', createTaskTemplateDto, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setTemplates([...templates, response.data]);
      setTitle('');
      setDescription('');
      setPriority('Normal');
      setRecurrence('aucun');
      setSubtasks([{ title: '', completed: false }]);
      setDueDateOffset('');
      setError('');
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
      setError('Erreur lors de la création du modèle');
      console.error('Erreur handleCreate:', errorMessage);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await axios.delete(`http://localhost:3000/task-templates/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      });
      setTemplates(templates.filter((template) => template._id !== id));
      setError('');
    } catch (err) {
      const errorMessage = err instanceof AxiosError ? (err.response?.data?.message || err.message) : 'Erreur inconnue';
      setError('Erreur lors de la suppression du modèle');
      console.error('Erreur handleDelete:', errorMessage);
    }
  };

  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', mt: 4, p: 2, background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(33, 150, 243, 0.1), rgba(233, 30, 99, 0.1))', minHeight: '100vh' }}>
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
        Gérer les modèles de tâches
      </Typography>
      {error && <Typography color="error" sx={{ mb: 2 }}>{error}</Typography>}
      <TextField
        label="Titre"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        fullWidth
        margin="normal"
        required
        sx={{ '& .MuiOutlinedInput-root': { background: 'rgba(255, 255, 255, 0.8)' } }}
      />
      <TextField
        label="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        fullWidth
        margin="normal"
        multiline
        rows={3}
        sx={{ '& .MuiOutlinedInput-root': { background: 'rgba(255, 255, 255, 0.8)' } }}
      />
      <FormControl fullWidth margin="normal">
        <InputLabel sx={{ color: '#9c27b0' }}>Priorité</InputLabel>
        <Select
          value={priority}
          onChange={(e) => setPriority(e.target.value as string)}
          sx={{ '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.8)', borderRadius: 1 }, '& .MuiOutlinedInput-notchedOutline': { borderColor: '#9c27b0' } }}
        >
          <MenuItem value="Urgent">Urgent</MenuItem>
          <MenuItem value="Haut">Haut</MenuItem>
          <MenuItem value="Normal">Normal</MenuItem>
          <MenuItem value="Faible">Faible</MenuItem>
        </Select>
      </FormControl>
      <FormControl fullWidth margin="normal">
        <InputLabel sx={{ color: '#2196f3' }}>Récurrence</InputLabel>
        <Select
          value={recurrence}
          onChange={(e) => setRecurrence(e.target.value as string)}
          sx={{ '& .MuiSelect-select': { background: 'rgba(255, 255, 255, 0.8)', borderRadius: 1 }, '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2196f3' } }}
        >
          <MenuItem value="aucun">Aucun</MenuItem>
          <MenuItem value="quotidien">Quotidien</MenuItem>
          <MenuItem value="hebdomadaire">Hebdomadaire</MenuItem>
          <MenuItem value="mensuel">Mensuel</MenuItem>
        </Select>
      </FormControl>
      <Typography variant="subtitle1" sx={{ mt: 2, color: '#333' }}>
        Sous-tâches
      </Typography>
      {subtasks.map((subtask, index) => (
        <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          <TextField
            label={`Sous-tâche ${index + 1}`}
            value={subtask.title}
            onChange={(e) => updateSubtask(index, e.target.value)}
            fullWidth
            margin="normal"
            sx={{ '& .MuiOutlinedInput-root': { background: 'rgba(255, 255, 255, 0.8)' } }}
          />
          <IconButton onClick={() => removeSubtask(index)} color="error" sx={{ color: '#e91e63' }}>
            <DeleteIcon />
          </IconButton>
        </Box>
      ))}
      <Button
        onClick={addSubtask}
        variant="outlined"
        sx={{ mb: 2, borderColor: '#9c27b0', color: '#9c27b0', '&:hover': { borderColor: '#7b1fa2', color: '#7b1fa2' } }}
      >
        Ajouter une sous-tâche
      </Button>
      <TextField
        label="Échéance (jours)"
        value={dueDateOffset}
        onChange={(e) => setDueDateOffset(e.target.value)}
        fullWidth
        margin="normal"
        type="number"
        inputProps={{ min: 0 }}
        sx={{ '& .MuiOutlinedInput-root': { background: 'rgba(255, 255, 255, 0.8)' } }}
      />
      <Button
        variant="contained"
        onClick={handleCreate}
        disabled={!title}
        fullWidth
        sx={{ mt: 2, background: '#2196f3', '&:hover': { background: '#1976d2' } }}
      >
        Créer le modèle
      </Button>
      <Typography
        variant="h6"
        sx={{ mt: 4, background: 'linear-gradient(135deg, #9c27b0, #2196f3)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', display: 'inline-block' }}
      >
        Modèles existants
      </Typography>
      <List>
        {templates.map((template) => (
          <ListItem
            key={template._id}
            secondaryAction={
              <IconButton edge="end" onClick={() => handleDelete(template._id)} color="error" sx={{ color: '#e91e63' }}>
                <DeleteIcon />
              </IconButton>
            }
          >
            <ListItemText
              primary={template.title}
              secondary={template.description || 'Aucune description'}
            />
          </ListItem>
        ))}
      </List>
    </Box>
  );
}; 

export default TaskTemplates;