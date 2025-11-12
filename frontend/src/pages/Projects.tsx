import React, { useState, useEffect } from 'react';
import { Container, Typography, Box, List, ListItem, ListItemText, CircularProgress, Alert, Collapse, ListItemSecondaryAction, IconButton, TextField, Button, Dialog, DialogTitle, DialogContent, DialogActions, FormControl, InputLabel, Select, MenuItem, Card, CardContent } from '@mui/material';
import ExpandLess from '@mui/icons-material/ExpandLess';
import ExpandMore from '@mui/icons-material/ExpandMore';
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import AddIcon from '@mui/icons-material/Add';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';

interface Task {
  _id: string;
  title: string;
  status: 'pending' | 'in-progress' | 'completed';
  dueDate: Date;
  priority: 'Urgent' | 'High' | 'Normal' | 'Low';
  projectId: string;
}

interface Project {
  _id: string;
  title: string;
  description: string;
  owner: string; // Owner's email
  members: string[]; // Array of member emails
  workspace: { _id: string; name: string } | null;
  tasks: Task[];
}

interface Workspace {
  _id: string;
  name: string;
}

interface User { // Interface for current user
  _id: string;
  email: string;
  name?: string;
}

const Projects: React.FC = () => {
  const { token, role } = useAuth(); // Added role
  const [projects, setProjects] = useState<Project[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [users, setUsers] = useState<User[]>([]); // Already present, used if needed
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openProjects, setOpenProjects] = useState<{ [key: string]: boolean }>({});
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editMembers, setEditMembers] = useState<string[]>([]); // New state for members in edit
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [selectedWorkspace, setSelectedWorkspace] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]); // Already present

  // Function to load users (already present)
  const fetchUsers = async () => {
    try {
      const response = await axios.get('http://localhost:3000/users', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(response.data);
    } catch (err) {
      setError('Failed to load users');
    }
  };

  const fetchProjects = async () => {
    try {
      const response = await axios.get('http://localhost:3000/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      let formattedProjects = response.data.map((project: Project) => ({
        ...project,
        tasks: project.tasks.map((task: Task) => ({
          ...task,
          dueDate: task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : null,
        })),
      }));

      // Correction: Explicit typing for the map in the log
      console.log('Raw projects from API:', formattedProjects.map((p: Project) => ({
        _id: p._id,
        title: p.title,
        owner: p.owner,
        members: p.members,
      })));

      // Filtering if non-admin: only projects assigned to the user
      if (role !== 'admin') {
        try {
          const userResponse = await axios.get('http://localhost:3000/users/me', {
            headers: { Authorization: `Bearer ${token}` },
          });
          console.log('Full response from /users/me:', userResponse.data);
          const userEmail = userResponse.data.email; // Retrieve email
          if (!userEmail) {
            console.error('User email not found in /users/me response');
            return;
          }
          console.log('User email from /users/me:', userEmail);

          // Correction: Explicit typing for the filter
          formattedProjects = formattedProjects.filter((project: Project) => {
            const isOwner = project.owner === userEmail;
            const isMember = project.members.includes(userEmail);
            const isAssigned = isOwner || isMember;
            console.log(`Project ${project._id} (${project.title}) - Owner: ${project.owner}, Members: ${project.members}, User: ${userEmail}, Assigned: ${isAssigned}`);
            return isAssigned;
          });

          // Correction: Explicit typing for the map in the log
          console.log('Projects after filtering:', formattedProjects.map((p: Project) => ({
            _id: p._id,
            title: p.title,
            owner: p.owner,
            members: p.members,
          })));
        } catch (userErr) {
          const error = userErr as any;
          console.error('Error fetching user data:', error.response?.data || error.message);
          return;
        }
      }

      setProjects(formattedProjects);
    } catch (err) {
      setError('Failed to load projects');
    }
  };

  const fetchWorkspaces = async () => {
    try {
      const response = await axios.get('http://localhost:3000/workspaces', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setWorkspaces(response.data);
    } catch (err) {
      setError('Failed to load workspaces');
    }
  };

  useEffect(() => {
    if (token) {
      Promise.all([fetchProjects(), fetchWorkspaces(), fetchUsers()]).finally(() => setLoading(false));
    }
  }, [token, role]); // Added role to reload if role changes

  const toggleProject = (projectId: string) => {
    setOpenProjects(prev => ({ ...prev, [projectId]: !prev[projectId] }));
  };

  const handleEditProject = (project: Project) => {
    setEditProject(project);
    setEditTitle(project.title);
    setEditDescription(project.description || '');
    setEditMembers(project.members || []); // Initialize members in edit
  };

  const handleUpdateProject = async () => {
    if (editProject) {
      try {
        await axios.put(
          `http://localhost:3000/projects/${editProject._id}`,
          { 
            title: editTitle, 
            description: editDescription,
            members: editMembers // Add modified members
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setEditProject(null);
        setEditMembers([]); // Reset members
        fetchProjects(); // Reload to refresh filtering
      } catch (err) {
        setError('Failed to update project');
      }
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    try {
      const tasksResponse = await axios.get('http://localhost:3000/tasks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const tasksToDelete = tasksResponse.data.filter((task: Task) => task.projectId === projectId);
      for (const task of tasksToDelete) {
        await axios.delete(`http://localhost:3000/tasks/${task._id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      await axios.delete(`http://localhost:3000/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      fetchProjects(); // Reload to refresh filtering
    } catch (err) {
      setError('Failed to delete project');
    }
  };

  const handleCreateProject = async () => {
    if (!selectedWorkspace) {
      setError('Please select a valid workspace');
      return;
    }
    if (selectedMembers.length === 0) {
      setError('No members selected (optional, but recommended)');
      // return; // Uncomment if required
    }
    try {
      await axios.post(
        'http://localhost:3000/projects',
        { 
          title: newTitle, 
          description: newDescription, 
          workspace: selectedWorkspace,
          members: selectedMembers // Add selected members (array of emails)
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCreateDialogOpen(false);
      setNewTitle('');
      setNewDescription('');
      setSelectedWorkspace('');
      setSelectedMembers([]); // Reset members
      fetchProjects(); // Reload to include new project if assigned
    } catch (err) {
      setError('Failed to create project');
    }
  };

  // Reset members when dialog opens (already present)
  useEffect(() => {
    if (createDialogOpen) {
      setSelectedMembers([]);
    }
  }, [createDialogOpen]);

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
        Projects {role !== 'admin' ? '(Assigned to you)' : ''} {/* Visual indication for users */}
      </Typography>
      {/* Hide button for non-admins */}
      {role === 'admin' && (
        <Button
          variant="contained"
          startIcon={<AddIcon />}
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
          Add a Project
        </Button>
      )}
      <List>
        {projects.map((project) => (
          <Card
            key={project._id}
            sx={{
              mb: 2,
              borderRadius: 1,
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.1)',
              backgroundColor: 'rgba(255, 255, 255, 0.9)',
              transition: 'transform 0.3s',
              '&:hover': { transform: 'scale(1.02)' },
            }}
          >
            <CardContent>
              <ListItem
                component="button"
                onClick={() => toggleProject(project._id)}
                sx={{ padding: 1 }}
              >
                <ListItemText
                  primary={project.title}
                  primaryTypographyProps={{ fontWeight: 'bold', color: '#2196f3' }}
                  secondary={`Workspace: ${project.workspace ? project.workspace.name : 'N/A'}`}
                  secondaryTypographyProps={{ color: '#757575' }}
                />
                <ListItemSecondaryAction>
                  {/* Hide Edit and Delete icons for non-admins */}
                  {role === 'admin' && (
                    <>
                      <IconButton edge="end" onClick={() => handleEditProject(project)} sx={{ color: '#9c27b0' }}>
                        <EditIcon />
                      </IconButton>
                      <IconButton edge="end" onClick={() => handleDeleteProject(project._id)} sx={{ color: '#e91e63' }}>
                        <DeleteIcon />
                      </IconButton>
                    </>
                  )}
                  <IconButton edge="end" onClick={() => toggleProject(project._id)}>
                    {openProjects[project._id] ? <ExpandLess sx={{ color: '#2196f3' }} /> : <ExpandMore sx={{ color: '#2196f3' }} />}
                  </IconButton>
                </ListItemSecondaryAction>
              </ListItem>
              <Collapse in={openProjects[project._id] || false} timeout="auto" unmountOnExit>
                <List component="div" disablePadding>
                  <ListItem sx={{ paddingLeft: 4 }}>
                    <ListItemText
                      primary="Description"
                      primaryTypographyProps={{ fontWeight: 'medium', color: '#9c27b0' }}
                      secondary={project.description || 'N/A'}
                      secondaryTypographyProps={{ color: '#757575' }}
                    />
                  </ListItem>
                  <ListItem sx={{ paddingLeft: 4 }}>
                    <ListItemText
                      primary="Members"
                      primaryTypographyProps={{ fontWeight: 'medium', color: '#9c27b0' }}
                      secondary={
                        project.members.length > 0 ? (
                          project.members.map(member => (
                            <div key={member} style={{ color: '#424242' }}>
                              {member}
                            </div>
                          ))
                        ) : (
                          <span style={{ color: '#757575' }}>No members</span>
                        )
                      }
                    />
                  </ListItem>
                  <ListItem sx={{ paddingLeft: 4 }}>
                    <ListItemText
                      primary="Tasks"
                      primaryTypographyProps={{ fontWeight: 'medium', color: '#9c27b0' }}
                      secondary={
                        project.tasks.length > 0 ? (
                          project.tasks.map(task => (
                            <div key={task._id} style={{ color: '#424242' }}>
                              {task.title} (Status: {task.status}, Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}, Priority: {task.priority})
                            </div>
                          ))
                        ) : (
                          <span style={{ color: '#757575' }}>No tasks available</span>
                        )
                      }
                    />
                  </ListItem>
                </List>
              </Collapse>
            </CardContent>
          </Card>
        ))}
      </List>
      {/* Dialog to edit a project (updated with member selection) */}
      <Dialog open={!!editProject} onClose={() => setEditProject(null)}>
        <DialogTitle sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', color: '#fff' }}>Edit Project</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Title"
            type="text"
            fullWidth
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            InputLabelProps={{ style: { color: '#9c27b0' } }}
            InputProps={{ style: { color: '#424242' } }}
          />
          <TextField
            margin="dense"
            label="Description"
            type="text"
            fullWidth
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            InputLabelProps={{ style: { color: '#9c27b0' } }}
            InputProps={{ style: { color: '#424242' } }}
          />
          {/* New field: Multiple member selection in edit */}
          <FormControl fullWidth margin="dense">
            <InputLabel sx={{ color: '#9c27b0' }}>Members (Users)</InputLabel>
            <Select
              multiple
              value={editMembers}
              onChange={(e) => setEditMembers(typeof e.target.value === 'string' ? [e.target.value] : e.target.value as string[])}
              sx={{ color: '#424242' }}
              renderValue={(selected) => (
                (selected as string[]).map((email) => {
                  const user = users.find(u => u.email === email);
                  return user?.name || email;
                }).join(', ')
              )}
            >
              {users.map((user) => (
                <MenuItem key={user._id} value={user.email} sx={{ color: '#424242' }}>
                  {user.name || user.email}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', padding: 2 }}>
          <Button onClick={() => setEditProject(null)} sx={{ color: '#fff' }}>
            Cancel
          </Button>
          <Button onClick={handleUpdateProject} sx={{ color: '#fff' }}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
      {/* Dialog to create a project (unchanged, with multiple member selection) */}
      <Dialog open={createDialogOpen} onClose={() => setCreateDialogOpen(false)}>
        <DialogTitle sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', color: '#fff' }}>Create a Project</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Title"
            type="text"
            fullWidth
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
            InputLabelProps={{ style: { color: '#9c27b0' } }}
            InputProps={{ style: { color: '#424242' } }}
          />
          <TextField
            margin="dense"
            label="Description"
            type="text"
            fullWidth
            value={newDescription}
            onChange={(e) => setNewDescription(e.target.value)}
            InputLabelProps={{ style: { color: '#9c27b0' } }}
            InputProps={{ style: { color: '#424242' } }}
          />
          <FormControl fullWidth margin="dense">
            <InputLabel sx={{ color: '#9c27b0' }}>Workspace</InputLabel>
            <Select
              value={selectedWorkspace}
              onChange={(e) => setSelectedWorkspace(e.target.value as string)}
              sx={{ color: '#424242' }}
            >
              <MenuItem value="">Select a workspace</MenuItem>
              {workspaces.map((workspace) => (
                <MenuItem key={workspace._id} value={workspace._id} sx={{ color: '#424242' }}>
                  {workspace.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          {/* New field: Multiple member selection */}
          <FormControl fullWidth margin="dense">
            <InputLabel sx={{ color: '#9c27b0' }}>Members (Users)</InputLabel>
            <Select
              multiple
              value={selectedMembers}
              onChange={(e) => setSelectedMembers(typeof e.target.value === 'string' ? [e.target.value] : e.target.value as string[])}
              sx={{ color: '#424242' }}
              renderValue={(selected) => (
                (selected as string[]).map((email) => {
                  const user = users.find(u => u.email === email);
                  return user?.name || email;
                }).join(', ')
              )}
            >
              {users.map((user) => (
                <MenuItem key={user._id} value={user.email} sx={{ color: '#424242' }}>
                  {user.name || user.email}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions sx={{ background: 'linear-gradient(135deg, #9c27b0, #2196f3, #e91e63)', padding: 2 }}>
          <Button onClick={() => setCreateDialogOpen(false)} sx={{ color: '#fff' }}>
            Cancel
          </Button>
          <Button onClick={handleCreateProject} sx={{ color: '#fff' }}>
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default Projects;