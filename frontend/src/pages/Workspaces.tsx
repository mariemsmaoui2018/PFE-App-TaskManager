import React, { useState, useEffect, useCallback } from 'react';
import { Container, Typography, Box, TextField, Button, Accordion, AccordionSummary, AccordionDetails, IconButton, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface Project {
  _id: string;
  title: string;
  description?: string;
}

interface Workspace {
  _id: string;
  name: string;
  description?: string;
  projects: Project[];
}

const Workspaces: React.FC = () => {
  const { token } = useAuth();
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [newWorkspaceName, setNewWorkspaceName] = useState('');
  const [projectNames, setProjectNames] = useState<{ [key: string]: string }>({});
  const [editWorkspace, setEditWorkspace] = useState<{ id: string; name: string; description: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const fetchWorkspaces = useCallback(async () => {
    if (!token) return;
    try {
      const response = await axios.get('http://localhost:3000/workspaces', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const workspacesData: Workspace[] = response.data.map((ws: any) => ({
        _id: ws._id,
        name: ws.name,
        description: ws.description,
        projects: ws.projects || [],
      }));
      setWorkspaces(workspacesData);
      const initialProjectNames = workspacesData.reduce((acc, ws) => {
        acc[ws._id] = '';
        return acc;
      }, {} as { [key: string]: string });
      setProjectNames(initialProjectNames);
    } catch (err) {
      console.error('Error fetching workspaces:', err);
    }
  }, [token]);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const handleAddWorkspace = async () => {
    if (!token || !newWorkspaceName.trim()) return;
    try {
      await axios.post(
        'http://localhost:3000/workspaces',
        { name: newWorkspaceName },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNewWorkspaceName('');
      fetchWorkspaces();
    } catch (err) {
      console.error('Error adding workspace:', err);
    }
  };

  const handleAddProject = async (workspaceId: string) => {
    const projectName = projectNames[workspaceId] || '';
    if (!token || !projectName.trim() || !workspaceId) return;
    try {
      let projectId: string;
      if (/^[0-9a-fA-F]{24}$/.test(projectName)) {
        projectId = projectName;
      } else {
        const response = await axios.post(
          'http://localhost:3000/projects',
          {
            title: projectName,
            description: '',
            owner: '',
            members: [],
            workspace: workspaceId,
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        projectId = response.data._id;
      }

      await axios.post(
        `http://localhost:3000/workspaces/${workspaceId}/projects`,
        { projectId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setProjectNames((prev) => ({ ...prev, [workspaceId]: '' }));
      fetchWorkspaces();
    } catch (err) {
      console.error('Error adding project:', err);
    }
  };

  const handleEditWorkspace = (workspace: Workspace) => {
    setEditWorkspace({ id: workspace._id, name: workspace.name, description: workspace.description || '' });
  };

  const handleSaveEdit = async () => {
    if (!token || !editWorkspace) return;
    try {
      await axios.put(
        `http://localhost:3000/workspaces/${editWorkspace.id}`,
        {
          name: editWorkspace.name,
          description: editWorkspace.description,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setEditWorkspace(null);
      fetchWorkspaces();
    } catch (err) {
      console.error('Error updating workspace:', err);
    }
  };

  const handleDeleteWorkspace = async (id: string) => {
    if (!token) return;
    try {
      await axios.delete(`http://localhost:3000/workspaces/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setDeleteConfirm(null);
      fetchWorkspaces();
    } catch (err) {
      console.error('Error deleting workspace:', err);
    }
  };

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
        Workspaces
      </Typography>
      <Box sx={{ mb: 4 }}>
        <TextField
          label="New Workspace Name"
          variant="outlined"
          value={newWorkspaceName}
          onChange={(e) => setNewWorkspaceName(e.target.value)}
          fullWidth
          sx={{ mb: 2, '& .MuiInputLabel-root': { color: '#9c27b0' }, '& .MuiInputBase-input': { color: '#424242' } }}
        />
        <Button
          variant="contained"
          onClick={handleAddWorkspace}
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
          Add Workspace
        </Button>
      </Box>
      <Box>
        {workspaces.length > 0 ? (
          workspaces.map((workspace) => (
            <Accordion
              key={workspace._id}
              sx={{
                mb: 2,
                borderRadius: 1,
                boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
                backgroundColor: '#ffffff',
                transition: 'transform 0.3s',
                '&:hover': { transform: 'scale(1.02)' },
              }}
            >
              <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: '#2196f3' }} />}>
                <Typography sx={{ color: '#2196f3', fontWeight: 'bold' }}>{workspace.name}</Typography>
                {workspace.description && (
                  <Typography variant="body2" color="textSecondary" sx={{ ml: 2, color: '#757575' }}>
                    {workspace.description}
                  </Typography>
                )}
                <Box sx={{ ml: 'auto' }}>
                  <IconButton onClick={() => handleEditWorkspace(workspace)} sx={{ color: '#9c27b0' }}>
                    <EditIcon />
                  </IconButton>
                  <IconButton onClick={() => setDeleteConfirm(workspace._id)} sx={{ color: '#e91e63' }}>
                    <DeleteIcon />
                  </IconButton>
                </Box>
              </AccordionSummary>
              <AccordionDetails>
                <Typography sx={{ color: '#9c27b0', fontWeight: 'medium' }}>Projects:</Typography>
                {workspace.projects.length > 0 ? (
                  <ul>
                    {workspace.projects.map((project) => (
                      <li key={project._id}>
                        <Typography sx={{ color: '#424242' }}>{project.title}</Typography>
                        {project.description && (
                          <Typography variant="body2" color="textSecondary" sx={{ color: '#757575' }}>
                            {' - ' + project.description}
                          </Typography>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Typography sx={{ color: '#757575' }}>No projects yet.</Typography>
                )}
                <Box sx={{ mt: 2 }}>
                  <TextField
                    label="New Project Name"
                    variant="outlined"
                    value={projectNames[workspace._id] || ''}
                    onChange={(e) => setProjectNames((prev) => ({ ...prev, [workspace._id]: e.target.value }))}
                    fullWidth
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') handleAddProject(workspace._id);
                    }}
                    sx={{ mb: 1, '& .MuiInputLabel-root': { color: '#9c27b0' }, '& .MuiInputBase-input': { color: '#424242' } }}
                  />
                  <Button
                    variant="contained"
                    onClick={() => handleAddProject(workspace._id)}
                    sx={{
                      background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)',
                      color: '#fff',
                      '&:hover': {
                        background: 'linear-gradient(135deg, #7b1fa2, #1976d2, #c2185b)',
                        boxShadow: '0 2px 6px rgba(0, 0, 0, 0.3)',
                      },
                    }}
                  >
                    Add Project
                  </Button>
                </Box>
              </AccordionDetails>
            </Accordion>
          ))
        ) : (
          <Typography sx={{ color: '#757575' }}>No workspaces available.</Typography>
        )}
      </Box>
      {editWorkspace && (
        <Dialog open={true} onClose={() => setEditWorkspace(null)}>
          <DialogTitle sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', color: '#fff' }}>Edit Workspace</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Name"
              value={editWorkspace.name}
              onChange={(e) => setEditWorkspace((prev) => prev ? { ...prev, name: e.target.value } : null)}
              fullWidth
              InputLabelProps={{ style: { color: '#9c27b0' } }}
              InputProps={{ style: { color: '#424242' } }}
            />
            <TextField
              margin="dense"
              label="Description"
              value={editWorkspace.description || ''}
              onChange={(e) => setEditWorkspace((prev) => prev ? { ...prev, description: e.target.value } : null)}
              fullWidth
              InputLabelProps={{ style: { color: '#9c27b0' } }}
              InputProps={{ style: { color: '#424242' } }}
            />
          </DialogContent>
          <DialogActions sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', padding: 2 }}>
            <Button onClick={() => setEditWorkspace(null)} sx={{ color: '#fff' }}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} variant="contained" sx={{ color: '#fff' }}>
              Save
            </Button>
          </DialogActions>
        </Dialog>
      )}
      {deleteConfirm && (
        <Dialog open={true} onClose={() => setDeleteConfirm(null)}>
          <DialogTitle sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', color: '#fff' }}>Confirm Deletion</DialogTitle>
          <DialogContent>
            <DialogContentText sx={{ color: '#424242' }}>
              Are you sure you want to delete this workspace? This action cannot be undone.
            </DialogContentText>
          </DialogContent>
          <DialogActions sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', padding: 2 }}>
            <Button onClick={() => setDeleteConfirm(null)} sx={{ color: '#fff' }}>
              Cancel
            </Button>
            <Button onClick={() => handleDeleteWorkspace(deleteConfirm)} variant="contained" color="error" sx={{ color: '#fff' }}>
              Delete
            </Button>
          </DialogActions>
        </Dialog>
      )}
    </Container>
  );
};

export default Workspaces;