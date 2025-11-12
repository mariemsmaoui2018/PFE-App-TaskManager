import React, { useState, useEffect } from 'react';
import {
  Container,
  Typography,
  Box,
  TextField,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  CircularProgress,
  Alert,
  DialogContentText,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface User {
  _id: string;
  email: string;
  name: string;
  role: 'user' | 'admin';
}

const UsersManagement: React.FC = () => {
  const { token, role } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // Form states
  const [formData, setFormData] = useState({ email: '', password: '', name: '', role: 'user' as 'user' | 'admin' });

  useEffect(() => {
    if (role !== 'admin') {
      setError('Accès refusé. Admins seulement.');
      setLoading(false);
      return;
    }
    fetchUsers();
  }, [role]);

  const fetchUsers = async () => {
    try {
      const response = await axios.get('http://localhost:3000/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(response.data);
    } catch (err) {
      setError('Erreur lors du chargement des users.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    try {
      await axios.post('http://localhost:3000/users', formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCreateDialogOpen(false);
      setFormData({ email: '', password: '', name: '', role: 'user' });
      fetchUsers();
    } catch (err) {
      setError('Erreur lors de la création du user.');
    }
  };

  const handleEdit = (user: User) => {
    setFormData({ ...user, password: '' });
    setSelectedUserId(user._id);
    setEditDialogOpen(true);
  };

  const handleUpdate = async () => {
    try {
      await axios.put(`http://localhost:3000/users/${selectedUserId}`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setEditDialogOpen(false);
      setFormData({ email: '', password: '', name: '', role: 'user' });
      setSelectedUserId(null);
      fetchUsers();
    } catch (err) {
      setError('Erreur lors de la mise à jour du user.');
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`http://localhost:3000/users/${selectedUserId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDeleteDialogOpen(false);
      setSelectedUserId(null);
      fetchUsers();
    } catch (err) {
      setError('Erreur lors de la suppression du user.');
    }
  };

  if (loading) return <CircularProgress />;
  if (error) return <Alert severity="error">{error}</Alert>;

  return (
    <Container
      maxWidth="lg"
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
        Gestion des Users
      </Typography>
      <Button
        variant="contained"
        onClick={() => setCreateDialogOpen(true)}
        sx={{
          mb: 2,
          background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
          color: '#fff',
          '&:hover': {
            background: 'linear-gradient(135deg, #7b1fa2, #1976d2, #c2185b)',
            boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)',
          },
        }}
      >
        Créer un User
      </Button>
      <Table
        sx={{
          minWidth: 650,
          backgroundColor: '#ffffff',
          borderRadius: 1,
          overflow: 'hidden',
          boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
        }}
      >
        <TableHead>
          <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
            <TableCell sx={{ fontWeight: 'bold', color: '#2196f3' }}>Email</TableCell>
            <TableCell sx={{ fontWeight: 'bold', color: '#2196f3' }}>Nom</TableCell>
            <TableCell sx={{ fontWeight: 'bold', color: '#2196f3' }}>Rôle</TableCell>
            <TableCell sx={{ fontWeight: 'bold', color: '#2196f3' }}>Actions</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.map((user) => (
            <TableRow
              key={user._id}
              sx={{
                '&:hover': {
                  backgroundColor: 'rgba(33, 150, 243, 0.05)',
                  transform: 'scale(1.01)',
                  transition: 'all 0.3s ease',
                },
              }}
            >
              <TableCell sx={{ color: '#424242' }}>{user.email}</TableCell>
              <TableCell sx={{ color: '#424242' }}>{user.name}</TableCell>
              <TableCell sx={{ color: user.role === 'admin' ? '#ff9800' : '#4caf50', fontWeight: 'bold' }}>{user.role}</TableCell>
              <TableCell>
                <IconButton
                  onClick={() => handleEdit(user)}
                  sx={{
                    color: '#9c27b0',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'scale(1.1)',
                      boxShadow: '0 2px 4px rgba(156, 39, 176, 0.3)',
                      backgroundColor: 'rgba(156, 39, 176, 0.1)',
                      borderRadius: '50%',
                    },
                  }}
                >
                  <EditIcon />
                </IconButton>
                <IconButton
                  onClick={() => { setSelectedUserId(user._id); setDeleteDialogOpen(true); }}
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
                  <DeleteIcon />
                </IconButton>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Dialog Création */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)}>
        <DialogTitle sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', color: '#fff', fontWeight: 'bold' }}>Créer un User</DialogTitle>
        <DialogContent sx={{ padding: 3 }}>
          <TextField
            label="Email"
            fullWidth
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            sx={{
              mb: 2,
              '& .MuiInputLabel-root': { color: '#9c27b0' },
              '& .MuiInputBase-input': { color: '#424242' },
              '& .MuiOutlinedInput-root': {
                '& fieldset': { borderColor: '#9c27b0' },
                '&:hover fieldset': { borderColor: '#2196f3' },
                '&.Mui-focused fieldset': { borderColor: '#e91e63' },
              },
            }}
          />
          <TextField
            label="Password"
            type="password"
            fullWidth
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            sx={{
              mb: 2,
              '& .MuiInputLabel-root': { color: '#9c27b0' },
              '& .MuiInputBase-input': { color: '#424242' },
              '& .MuiOutlinedInput-root': {
                '& fieldset': { borderColor: '#9c27b0' },
                '&:hover fieldset': { borderColor: '#2196f3' },
                '&.Mui-focused fieldset': { borderColor: '#e91e63' },
              },
            }}
          />
          <TextField
            label="Nom"
            fullWidth
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            sx={{
              mb: 2,
              '& .MuiInputLabel-root': { color: '#9c27b0' },
              '& .MuiInputBase-input': { color: '#424242' },
              '& .MuiOutlinedInput-root': {
                '& fieldset': { borderColor: '#9c27b0' },
                '&:hover fieldset': { borderColor: '#2196f3' },
                '&.Mui-focused fieldset': { borderColor: '#e91e63' },
              },
            }}
          />
          <FormControl fullWidth>
            <InputLabel sx={{ color: '#9c27b0' }}>Rôle</InputLabel>
            <Select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value as 'user' | 'admin' })}
              sx={{
                color: '#424242',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#9c27b0' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#2196f3' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#e91e63' },
              }}
            >
              <MenuItem value="user">User</MenuItem>
              <MenuItem value="admin">Admin</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', padding: 2 }}>
          <Button onClick={() => setCreateDialogOpen(false)} sx={{ color: '#fff' }}>
            Annuler
          </Button>
          <Button onClick={handleCreate} variant="contained" sx={{ color: '#fff' }}>
            Créer
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Édition */}
      <Dialog open={editDialogOpen} onClose={() => setEditDialogOpen(false)}>
        <DialogTitle sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', color: '#fff', fontWeight: 'bold' }}>Éditer User</DialogTitle>
        <DialogContent sx={{ padding: 3 }}>
          <TextField
            label="Email"
            fullWidth
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            sx={{
              mb: 2,
              '& .MuiInputLabel-root': { color: '#9c27b0' },
              '& .MuiInputBase-input': { color: '#424242' },
              '& .MuiOutlinedInput-root': {
                '& fieldset': { borderColor: '#9c27b0' },
                '&:hover fieldset': { borderColor: '#2196f3' },
                '&.Mui-focused fieldset': { borderColor: '#e91e63' },
              },
            }}
          />
          <TextField
            label="Password (optionnel)"
            type="password"
            fullWidth
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
            sx={{
              mb: 2,
              '& .MuiInputLabel-root': { color: '#9c27b0' },
              '& .MuiInputBase-input': { color: '#424242' },
              '& .MuiOutlinedInput-root': {
                '& fieldset': { borderColor: '#9c27b0' },
                '&:hover fieldset': { borderColor: '#2196f3' },
                '&.Mui-focused fieldset': { borderColor: '#e91e63' },
              },
            }}
          />
          <TextField
            label="Nom"
            fullWidth
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            sx={{
              mb: 2,
              '& .MuiInputLabel-root': { color: '#9c27b0' },
              '& .MuiInputBase-input': { color: '#424242' },
              '& .MuiOutlinedInput-root': {
                '& fieldset': { borderColor: '#9c27b0' },
                '&:hover fieldset': { borderColor: '#2196f3' },
                '&.Mui-focused fieldset': { borderColor: '#e91e63' },
              },
            }}
          />
          <FormControl fullWidth>
            <InputLabel sx={{ color: '#9c27b0' }}>Rôle</InputLabel>
            <Select
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value as 'user' | 'admin' })}
              sx={{
                color: '#424242',
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#9c27b0' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#2196f3' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#e91e63' },
              }}
            >
              <MenuItem value="user">User</MenuItem>
              <MenuItem value="admin">Admin</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', padding: 2 }}>
          <Button onClick={() => setEditDialogOpen(false)} sx={{ color: '#fff' }}>
            Annuler
          </Button>
          <Button onClick={handleUpdate} variant="contained" sx={{ color: '#fff' }}>
            Sauvegarder
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Suppression */}
      <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
        <DialogTitle sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', color: '#fff', fontWeight: 'bold' }}>Confirmer Suppression</DialogTitle>
        <DialogContent sx={{ padding: 3 }}>
          <DialogContentText sx={{ color: '#424242' }}>
            Êtes-vous sûr de vouloir supprimer cet utilisateur ? Cette action ne peut pas être annulée.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', padding: 2 }}>
          <Button onClick={() => setDeleteDialogOpen(false)} sx={{ color: '#fff' }}>
            Annuler
          </Button>
          <Button onClick={handleDelete} variant="contained" color="error" sx={{ color: '#fff' }}>
            Supprimer
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default UsersManagement;