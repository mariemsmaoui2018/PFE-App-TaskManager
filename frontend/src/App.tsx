import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import TaskList from './pages/TaskList';
import KanbanBoard from './pages/KanbanBoard';
import CalendarView from './pages/Calendar';
import Projects from './pages/Projects';
import Workspaces from './pages/Workspaces';
import ProtectedRoute from './components/ProtectedRoute';
import GanttView from './pages/GanttView';
import ListView from './pages/ListView';
import PriorityView from './pages/PriorityView';
import TaskTemplates from './pages/TaskTemplates';
import { TableView } from '@mui/icons-material';
import WorkloadView from './pages/WorkloadView';
import MapView from './pages/MapView';
import GoalsView from './pages/GoalsView';
import UserTaskView from './pages/UserTaskView';
import ProjectsCircleView from './pages/ProjectsCircleView';
import UsersManagement from './pages/UsersManagement';
const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/tasks"
            element={
              <ProtectedRoute>
                <TaskList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/kanban"
            element={
              <ProtectedRoute>
                <KanbanBoard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/calendar"
            element={
              <ProtectedRoute>
                <CalendarView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects"
            element={
              <ProtectedRoute>
                <Projects />
              </ProtectedRoute>
            }
          />
           <Route
            path="/gantt"
            element={
              <ProtectedRoute>
                <GanttView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workspaces"
            element={
              <ProtectedRoute>
                <Workspaces />
              </ProtectedRoute>
            }
          />
          <Route
            path="/listview"
            element={
              <ProtectedRoute>
                <ListView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/priority"
            element={
              <ProtectedRoute>
                <PriorityView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/task-templates"
            element={
              <ProtectedRoute>
                <TaskTemplates />
              </ProtectedRoute>
            }
          />
           <Route
            path="/tasks/table"
            element={
              <ProtectedRoute>
                <TableView />
              </ProtectedRoute>
            }
          />
           <Route
            path="/workloadview"
            element={
              <ProtectedRoute>
                <WorkloadView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/mapview"
            element={
              <ProtectedRoute>
                <MapView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/goalsview"
            element={
              <ProtectedRoute>
                <GoalsView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/usertaskview"
            element={
              <ProtectedRoute>
                <UserTaskView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/projects-circle"
            element={
              <ProtectedRoute>
                <ProjectsCircleView />
              </ProtectedRoute>
            }
          />
          <Route path="/users-management" 
          element={<ProtectedRoute>
            <UsersManagement />
            </ProtectedRoute>} />
        </Routes>
        

      </Router>
    </AuthProvider>
  );
};

export default App;