import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Toaster } from "sonner";
import Landing from "./pages/Landing";
import { LoginPage, RegisterPage } from "./pages/Auth";
import Learn from "./pages/Learn";
import Lesson from "./pages/Lesson";
import LessonDone from "./pages/LessonDone";
import Leaderboard from "./pages/Leaderboard";
import Tutor from "./pages/Tutor";
import Profile from "./pages/Profile";
import Premium from "./pages/Premium";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminLessonEdit from "./pages/AdminLessonEdit";
import AdminUserDetail from "./pages/AdminUserDetail";
import AdminPreview from "./pages/AdminPreview";
import PublicProfile from "./pages/PublicProfile";
import Friends from "./pages/Friends";
import DMThread from "./pages/DMThread";
import "./App.css";

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Yükleniyor...</div>;
  if (!user) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/learn" element={<Protected><Learn /></Protected>} />
      <Route path="/lesson/:id" element={<Protected><Lesson /></Protected>} />
      <Route path="/lesson/:id/done" element={<Protected><LessonDone /></Protected>} />
      <Route path="/leaderboard" element={<Protected><Leaderboard /></Protected>} />
      <Route path="/tutor" element={<Protected><Tutor /></Protected>} />
      <Route path="/profile" element={<Protected><Profile /></Protected>} />
      <Route path="/u/:id" element={<Protected><PublicProfile /></Protected>} />
      <Route path="/friends" element={<Protected><Friends /></Protected>} />
      <Route path="/dm/:id" element={<Protected><DMThread /></Protected>} />
      <Route path="/premium" element={<Protected><Premium /></Protected>} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route path="/admin" element={<AdminDashboard />} />
      <Route path="/admin/lesson/:id" element={<AdminLessonEdit />} />
      <Route path="/admin/user/:id" element={<AdminUserDetail />} />
      <Route path="/admin/preview/:id" element={<AdminPreview />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster richColors position="top-center" />
      </BrowserRouter>
    </AuthProvider>
  );
}
