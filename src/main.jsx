import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
import '@fontsource/mukta/700.css';
import './styles.css';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './components/AppLayout.jsx';
import { SessionProvider, useSession } from './components/Session.jsx';
import { ChangePassword } from './pages/ChangePassword.jsx';
import { Check } from './pages/Check.jsx';
import { ConfirmKey } from './pages/ConfirmKey.jsx';
import { ConfirmStudents } from './pages/ConfirmStudents.jsx';
import { Home } from './pages/Home.jsx';
import { Login } from './pages/Login.jsx';
import { NewTest } from './pages/NewTest.jsx';
import { Results } from './pages/Results.jsx';
import { Signup } from './pages/Signup.jsx';
import { StudentResult } from './pages/StudentResult.jsx';
import { Teachers } from './pages/Teachers.jsx';
import { UploadAnswers } from './pages/UploadAnswers.jsx';
import { UploadPaper } from './pages/UploadPaper.jsx';
import { Usage } from './pages/Usage.jsx';

function Screens() {
  const { user } = useSession();
  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }
  if (user.mustChangePassword) {
    return (
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="*" element={<ChangePassword forced />} />
        </Route>
      </Routes>
    );
  }
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/password" element={<ChangePassword />} />
        <Route path="/results" element={<Results />} />
        <Route path="/new" element={<NewTest />} />
        <Route path="/tests/:id/paper" element={<UploadPaper />} />
        <Route path="/tests/:id/key" element={<ConfirmKey />} />
        <Route path="/tests/:id/answers" element={<UploadAnswers />} />
        <Route path="/tests/:id/students" element={<ConfirmStudents />} />
        <Route path="/tests/:id/check" element={<Check />} />
        <Route path="/tests/:id/students/:studentId" element={<StudentResult />} />
        {user.role === 'admin' && <Route path="/teachers" element={<Teachers />} />}
        {user.role === 'admin' && <Route path="/usage" element={<Usage />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

createRoot(document.getElementById('root')).render(
  <SessionProvider>
    <BrowserRouter>
      <Screens />
    </BrowserRouter>
  </SessionProvider>,
);
