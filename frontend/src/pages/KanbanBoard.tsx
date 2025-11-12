import React, { useState, useEffect, useCallback } from 'react';
import { Container, Typography, Box, Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField, Checkbox, FormControl, InputLabel, Select, MenuItem, IconButton } from '@mui/material';
import { DragDropContext, Droppable, Draggable, DropResult } from 'react-beautiful-dnd';
import axios, { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import DeleteIcon from '@mui/icons-material/Delete';

interface User {
  _id: string;
  email: string;
  name: string;
}

interface Task {
  _id: string;
  title: string;
  status: string;
  dueDate: Date | null;
  subtasks: { title: string; completed: boolean }[];
  isRecurring: boolean;
  assignedTo?: string | User | null;
  priority?: 'Urgent' | 'High' | 'Normal' | 'Low';
  projectId?: {
    _id: string;
    owner: string;
    members: string[];
    title?: string; // Optionnel pour affichage futur
  } | null;
}

interface Column {
  [key: string]: Task[];
}

const KanbanBoard: React.FC = () => {
  const { token, role } = useAuth(); // Ajout de role
  const [columns, setColumns] = useState<Column>({
    pending: [],
    'in-progress': [],
    completed: [],
  });
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]); // Nouvel état pour les utilisateurs filtrés par projet
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [newSubtask, setNewSubtask] = useState<string>('');
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>('');

  const fetchTasks = useCallback(async () => {
    if (!token) {
      console.error('Aucun token disponible');
      return;
    }
    try {
      console.log('Récupération des tâches avec le rôle :', role);
      const response = await axios.get('http://localhost:3000/tasks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      let tasks: Task[] = response.data.map((task: any) => ({
        ...task,
        dueDate: task.dueDate ? new Date(task.dueDate) : null,
        subtasks: task.subtasks || [],
        assignedTo: task.assignedTo || null,
        priority: task.priority || 'Normal',
        projectId: task.projectId || null, // Assurer que projectId est inclus (populé backend)
      }));

      console.log('Tâches brutes depuis l\'API :', tasks.map(t => ({
        _id: t._id,
        title: t.title,
        assignedTo: t.assignedTo,
        status: t.status,
        projectId: t.projectId?._id,
      })));

      if (role !== 'admin') {
        try {
          const userResponse = await axios.get('http://localhost:3000/users/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          console.log('Réponse complète de /users/me :', userResponse.data);
          // Corriger la récupération de l'ID utilisateur
          const userId = userResponse.data._id || userResponse.data._doc?._id;
          if (!userId) {
            console.error('ID utilisateur non trouvé dans la réponse de /users/me');
            return;
          }
          console.log('ID utilisateur depuis /users/me :', userId);

          tasks = tasks.filter((task) => {
            if (!task.assignedTo) {
              console.log(`Tâche ${task._id} (${task.title}) n'a pas d'assignedTo`);
              return false;
            }
            const isMatch = task.assignedTo.toString() === userId.toString();
            console.log(`Tâche ${task._id} (${task.title}) assignedTo: ${task.assignedTo}, userId: ${userId}, correspondance : ${isMatch}`);
            return isMatch;
          });

          console.log('Tâches après filtrage :', tasks.map(t => ({
            _id: t._id,
            title: t.title,
            assignedTo: t.assignedTo,
            status: t.status,
          })));
        } catch (userErr) {
          const error = userErr as AxiosError;
          console.error('Erreur lors de la récupération des données utilisateur :', error.response?.data || error.message);
          return;
        }
      }

      const uniqueTasks = Array.from(new Set(tasks.map(task => task._id))).map(id =>
        tasks.find(task => task._id === id)!
      );
      console.log('Tâches uniques après traitement :', uniqueTasks.map(t => ({
        _id: t._id,
        title: t.title,
        priority: t.priority,
        assignedTo: t.assignedTo,
        status: t.status,
        projectId: t.projectId?._id,
      })));

      const newColumns: Column = {
        pending: uniqueTasks.filter(task => task.status === 'pending'),
        'in-progress': uniqueTasks.filter(task => task.status === 'in-progress'),
        completed: uniqueTasks.filter(task => task.status === 'completed'),
      };
      setColumns(newColumns);
    } catch (err) {
      const error = err as AxiosError;
      console.error('Erreur lors de la récupération des tâches :', error.response?.data || error.message);
    }
  }, [token, role]);

  const fetchUsers = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.get('http://localhost:3000/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(response.data);
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error fetching users:', error.message);
    }
  }, [token]);

  useEffect(() => {
    fetchTasks();
    fetchUsers();
  }, [fetchTasks, fetchUsers]);

  const updateTaskStatus = useCallback(async (taskId: string, newStatus: string) => {
    if (!token) throw new Error('No token available');
    try {
      console.log(`Updating task ${taskId} to status ${newStatus}`);
      const response = await axios.put(
        `http://localhost:3000/tasks/${taskId}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('Task status updated:', response.data);
      return true;
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error updating task status:', error.response?.data || error.message);
      return false;
    }
  }, [token]);

  const onDragEnd = async (result: DropResult) => {
    if (!result.destination || !token) return;

    const { source, destination } = result;
    const sourceColumn = source.droppableId;
    const destColumn = destination.droppableId;

    if (!columns[sourceColumn] || !columns[destColumn]) return;

    const sourceTasks = [...columns[sourceColumn]];
    const destTasks = [...columns[destColumn]];
    const [movedTask] = sourceTasks.splice(source.index, 1);
    movedTask.status = destColumn;
    const newMovedTask = { ...movedTask };
    destTasks.splice(destination.index, 0, newMovedTask);

    const newColumns = {
      ...columns,
      [sourceColumn]: sourceTasks,
      [destColumn]: destTasks,
    };
    setColumns(newColumns);

    const success = await updateTaskStatus(newMovedTask._id, newMovedTask.status);
    if (!success) {
      const revertedSourceTasks = [...columns[sourceColumn]];
      const revertedDestTasks = [...columns[destColumn]];
      revertedSourceTasks.splice(source.index, 0, movedTask);
      revertedDestTasks.splice(destination.index, 1);
      setColumns({
        ...columns,
        [sourceColumn]: revertedSourceTasks,
        [destColumn]: revertedDestTasks,
      });
    } else {
      await fetchTasks();
    }
  };

  const handleOpenDialog = (task: Task) => {
    console.log('Opening dialog for task ID:', task._id, 'with subtasks:', task.subtasks);
    setSelectedTask(task);
    setDueDate(task.dueDate ? new Date(task.dueDate) : null);
    setNewSubtask('');

    // Filtrer les utilisateurs en fonction des membres du projet (incluant le owner)
    if (task.projectId && users.length > 0) {
      const effectiveMembers = [task.projectId.owner, ...task.projectId.members];
      const filtered = users.filter(u => effectiveMembers.includes(u.email));
      console.log('Utilisateurs filtrés pour le projet:', filtered.map(u => u.email));
      setFilteredUsers(filtered);
    } else {
      console.warn('Projet non trouvé ou utilisateurs non chargés pour la tâche:', task._id);
      setFilteredUsers([]); // Ou tous les users si pas de projet, mais ici vide pour sécurité
    }

    if (task.assignedTo) {
      if (typeof task.assignedTo === 'string') {
        setSelectedUser(task.assignedTo);
      } else {
        setSelectedUser(task.assignedTo._id);
      }
    } else {
      setSelectedUser('');
    }
  };

  const handleSaveDueDate = async () => {
    if (selectedTask && dueDate) {
      try {
        console.log('Saving due date for task ID:', selectedTask._id, 'with dueDate:', dueDate.toISOString());
        await axios.put(
          `http://localhost:3000/tasks/${selectedTask._id}`,
          {
            dueDate: dueDate.toISOString(),
            assignedTo: selectedUser || null,
            priority: selectedTask.priority,
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        await fetchTasks();
        handleCloseDialog();
      } catch (err) {
        const error = err as AxiosError;
        console.error('Error saving due date:', error.response?.data || error.message);
      }
    }
  };

  const handleClearDueDate = async () => {
    if (selectedTask) {
      try {
        console.log('Clearing due date for task ID:', selectedTask._id);
        await axios.put(
          `http://localhost:3000/tasks/${selectedTask._id}`,
          {
            dueDate: null,
            assignedTo: selectedUser || null,
            priority: selectedTask.priority,
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        await fetchTasks();
        handleCloseDialog();
      } catch (err) {
        const error = err as AxiosError;
        console.error('Error clearing due date:', error.response?.data || error.message);
      }
    }
  };

  const handleAddSubtask = async () => {
    if (!selectedTask || !newSubtask.trim()) return;
    try {
      console.log('Adding subtask to task ID:', selectedTask._id, 'new subtask:', newSubtask.trim());
      const updatedSubtasks = [...(selectedTask.subtasks || []), { title: newSubtask.trim(), completed: false }];
      console.log('Sending subtasks payload:', { subtasks: updatedSubtasks });
      const response = await axios.put(
        `http://localhost:3000/tasks/${selectedTask._id}`,
        { subtasks: updatedSubtasks },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('API response for subtask add:', response.data);

      const updatedTask = { ...selectedTask, subtasks: updatedSubtasks };
      setSelectedTask(updatedTask);
      setColumns(prev => {
        const newColumns = { ...prev };
        Object.keys(newColumns).forEach(column => {
          newColumns[column] = newColumns[column].map(task =>
            task._id === selectedTask._id ? updatedTask : task
          ) as Task[];
        });
        return newColumns;
      });

      await fetchTasks();
      setNewSubtask('');
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error adding subtask:', error.response?.data || error.message);
    }
  };

  const handleToggleSubtask = async (index: number) => {
    if (!selectedTask) return;
    const updatedSubtasks = [...selectedTask.subtasks];
    updatedSubtasks[index].completed = !updatedSubtasks[index].completed;
    try {
      console.log('Toggling subtask for task ID:', selectedTask._id, 'index:', index);
      const response = await axios.put(
        `http://localhost:3000/tasks/${selectedTask._id}`,
        { subtasks: updatedSubtasks },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('API response for subtask toggle:', response.data);

      const updatedTask = { ...selectedTask, subtasks: updatedSubtasks };
      setSelectedTask(updatedTask);
      setColumns(prev => {
        const newColumns = { ...prev };
        Object.keys(newColumns).forEach(column => {
          newColumns[column] = newColumns[column].map(task =>
            task._id === selectedTask._id ? updatedTask : task
          ) as Task[];
        });
        return newColumns;
      });

      await fetchTasks();
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error toggling subtask:', error.response?.data || error.message);
    }
  };

  const handleDeleteSubtask = async (index: number) => {
    if (!selectedTask) return;
    const updatedSubtasks = [...selectedTask.subtasks];
    updatedSubtasks.splice(index, 1);
    try {
      console.log('Deleting subtask for task ID:', selectedTask._id, 'index:', index);
      const response = await axios.put(
        `http://localhost:3000/tasks/${selectedTask._id}`,
        { subtasks: updatedSubtasks },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      console.log('API response for subtask delete:', response.data);

      const updatedTask = { ...selectedTask, subtasks: updatedSubtasks };
      setSelectedTask(updatedTask);
      setColumns(prev => {
        const newColumns = { ...prev };
        Object.keys(newColumns).forEach(column => {
          newColumns[column] = newColumns[column].map(task =>
            task._id === selectedTask._id ? updatedTask : task
          ) as Task[];
        });
        return newColumns;
      });

      await fetchTasks();
    } catch (err) {
      const error = err as AxiosError;
      console.error('Error deleting subtask:', error.response?.data || error.message);
    }
  };

  const handleCloseDialog = () => {
    setSelectedTask(null);
    setDueDate(null);
    setNewSubtask('');
    setSelectedUser('');
    setFilteredUsers([]); // Reset des utilisateurs filtrés
  };

  return (
    <Container maxWidth="lg">
      <Box sx={{ mt: 8, background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.1), rgba(33, 150, 243, 0.1), rgba(233, 30, 99, 0.1))', borderRadius: 2, boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)', padding: 3 }}>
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
          Kanban Board
        </Typography>
        <DragDropContext onDragEnd={onDragEnd}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            {['pending', 'in-progress', 'completed'].map(columnId => (
              <Box
                key={columnId}
                sx={{
                  width: '30%',
                  backgroundColor: '#ffffff',
                  borderRadius: 2,
                  padding: 2,
                  minHeight: '400px',
                  boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
                  transition: 'transform 0.3s ease',
                  '&:hover': { transform: 'scale(1.02)' },
                }}
              >
                <Typography
                  variant="h6"
                  sx={{
                    textTransform: 'capitalize',
                    mb: 2,
                    color: '#2196f3',
                    fontWeight: 'bold',
                  }}
                >
                  {columnId.replace('-', ' ')}
                </Typography>
                <Droppable droppableId={columnId}>
                  {(provided) => (
                    <Box
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      sx={{ minHeight: '300px' }}
                    >
                      {(columns[columnId] || []).map((task, index) => (
                        <Draggable key={task._id} draggableId={task._id} index={index}>
                          {(provided) => (
                            <Box
                              ref={provided.innerRef}
                              {...provided.draggableProps}
                              {...provided.dragHandleProps}
                              sx={{
                                backgroundColor: '#f9f9f9',
                                padding: 2,
                                marginBottom: 1,
                                borderRadius: 1,
                                boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)',
                                cursor: 'pointer',
                                transition: 'all 0.3s ease',
                                '&:hover': {
                                  backgroundColor: '#e0e0e0',
                                  transform: 'scale(1.02)',
                                  boxShadow: '0 4px 8px rgba(0, 0, 0, 0.2)',
                                },
                              }}
                              onClick={() => handleOpenDialog(task)}
                            >
                              <Typography variant="body1" sx={{ fontWeight: 'bold', color: '#424242' }}>
                                {task.title}
                              </Typography>
                              {task.dueDate && (
                                <Typography variant="caption" color="textSecondary">
                                  Due: {new Date(task.dueDate).toLocaleDateString()}
                                </Typography>
                              )}
                              {task.isRecurring && (
                                <Typography variant="caption" color="textSecondary">
                                  Recurring
                                </Typography>
                              )}
                              {task.assignedTo && (
                                <Typography variant="caption" color="textSecondary">
                                  Assigned to: {(typeof task.assignedTo === 'string' ? users.find(user => user._id === task.assignedTo)?.email : task.assignedTo.email) || 'N/A'}
                                </Typography>
                              )}
                              <Typography variant="caption" color="textSecondary">
                                Priority: {task.priority || 'Normal'}
                              </Typography>
                            </Box>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </Box>
                  )}
                </Droppable>
              </Box>
            ))}
          </Box>
        </DragDropContext>
      </Box>
      <Dialog open={!!selectedTask} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
        <DialogTitle
          sx={{
            background: 'linear-gradient(135deg, #9c27b0, #2196f3)',
            color: '#fff',
            fontWeight: 'bold',
            textAlign: 'center',
          }}
        >
          {`Edit ${selectedTask?.title}`}
        </DialogTitle>
        <DialogContent
          sx={{
            padding: 3,
            background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.05), rgba(33, 150, 243, 0.05))',
          }}
        >
          <Typography
            variant="h6"
            sx={{
              color: '#2196f3',
              fontWeight: 'bold',
              mb: 1,
              textTransform: 'uppercase',
              letterSpacing: 0.5,
            }}
          >
            Due Date
          </Typography>
          <LocalizationProvider dateAdapter={AdapterDateFns}>
            <DatePicker
              label=""
              value={dueDate}
              onChange={(newValue) => setDueDate(newValue)}
              slotProps={{
                textField: {
                  variant: 'outlined',
                  sx: {
                    width: '100%',
                    mb: 2,
                    '& .MuiInputBase-input': { color: '#424242' },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: '#9c27b0' },
                      '&:hover fieldset': { borderColor: '#2196f3' },
                      '&.Mui-focused fieldset': { borderColor: '#2196f3' },
                    },
                  },
                },
              }}
            />
          </LocalizationProvider>
          <Box sx={{ mt: 2 }}>
            <FormControl fullWidth sx={{ mb: 2 }}>
              <InputLabel sx={{ color: '#9c27b0' }}>Assign To</InputLabel>
              <Select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value as string)}
                sx={{ color: '#424242' }}
              >
                <MenuItem value="">None</MenuItem>
                {filteredUsers.map(user => (
                  <MenuItem key={user._id} value={user._id} sx={{ color: '#424242' }}>
                    {user.email} ({user.name || 'No Name'})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Typography variant="h6" sx={{ color: '#2196f3', fontWeight: 'bold', mb: 1 }}>
              Subtasks
            </Typography>
            {selectedTask?.subtasks?.map((subtask, index) => (
              <Box key={index} sx={{ display: 'flex', alignItems: 'center', mb: 1, backgroundColor: '#fff', padding: 1, borderRadius: 1, boxShadow: '0 1px 3px rgba(0, 0, 0, 0.1)' }}>
                <Checkbox
                  checked={subtask.completed}
                  onChange={() => handleToggleSubtask(index)}
                  sx={{ color: '#9c27b0', '&.Mui-checked': { color: '#2196f3' } }}
                />
                <Typography variant="body2" sx={{ flexGrow: 1, color: '#424242' }}>
                  {subtask.title} - {subtask.completed ? 'Completed' : 'Pending'}
                </Typography>
                <IconButton onClick={() => handleDeleteSubtask(index)} color="error" size="small" sx={{ transition: 'all 0.3s ease', '&:hover': { transform: 'scale(1.1)', color: '#e91e63' } }}>
                  <DeleteIcon />
                </IconButton>
              </Box>
            ))}
            <TextField
              label="Add Subtask"
              value={newSubtask}
              onChange={(e) => setNewSubtask(e.target.value)}
              fullWidth
              sx={{ mt: 1, '& .MuiInputLabel-root': { color: '#9c27b0' }, '& .MuiInputBase-input': { color: '#424242' } }}
            />
            <Button
              onClick={handleAddSubtask}
              sx={{ mt: 1, background: 'linear-gradient(135deg, #9c27b0, #2196f3)', color: '#fff', '&:hover': { background: 'linear-gradient(135deg, #7b1fa2, #1976d2)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)' } }}
              variant="contained"
            >
              Add Subtask
            </Button>
            <FormControl fullWidth sx={{ mt: 2 }}>
              <InputLabel sx={{ color: '#9c27b0' }}>Priority</InputLabel>
              <Select
                value={selectedTask?.priority || 'Normal'}
                onChange={(e) => {
                  if (selectedTask) {
                    setSelectedTask({ ...selectedTask, priority: e.target.value as 'Urgent' | 'High' | 'Normal' | 'Low' });
                  }
                }}
                sx={{ color: '#424242' }}
              >
                <MenuItem value="Urgent" sx={{ color: '#424242' }}>Urgent</MenuItem>
                <MenuItem value="High" sx={{ color: '#424242' }}>High</MenuItem>
                <MenuItem value="Normal" sx={{ color: '#424242' }}>Normal</MenuItem>
                <MenuItem value="Low" sx={{ color: '#424242' }}>Low</MenuItem>
              </Select>
            </FormControl>
          </Box>
        </DialogContent>
        <DialogActions
          sx={{
            padding: 2,
            background: 'linear-gradient(135deg, rgba(156, 39, 176, 0.05), rgba(33, 150, 243, 0.05))',
          }}
        >
          <Button onClick={handleCloseDialog} sx={{ color: '#9c27b0', borderColor: '#9c27b0' }} variant="outlined">
            Cancel
          </Button>
          <Button onClick={handleClearDueDate} color="secondary" sx={{ color: '#e91e63', '&:hover': { backgroundColor: 'rgba(233, 30, 99, 0.1)' } }}>
            Clear Due Date
          </Button>
          <Button onClick={handleSaveDueDate} variant="contained" color="primary" sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3)', '&:hover': { background: 'linear-gradient(135deg, #7b1fa2, #1976d2)', boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)' } }}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default KanbanBoard;