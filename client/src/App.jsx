import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { indigo, teal } from '@mui/material/colors';
import { createTheme } from '@mui/material/styles';

import NavBar from './components/NavBar';
import HomePage from './pages/HomePage';
import ZipPage from './pages/ZipPage';
import SchoolPage from './pages/SchoolPage';
import ComparePage from './pages/ComparePage';
import LeaderboardsPage from './pages/LeaderboardsPage';

export const theme = createTheme({
  palette: {
    primary: indigo,
    secondary: teal,
  },
});

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <NavBar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/zip" element={<ZipPage />} />
          <Route path="/zip/:zipCode" element={<ZipPage />} />
          <Route path="/school" element={<SchoolPage />} />
          <Route path="/school/:nces_sch_id" element={<SchoolPage />} />
          <Route path="/compare" element={<ComparePage />} />
          <Route path="/leaderboards" element={<LeaderboardsPage />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
