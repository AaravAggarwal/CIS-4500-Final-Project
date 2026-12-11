import { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { NavLink, useLocation, useNavigate, useParams } from 'react-router-dom';

import { API_BASE, formatNumber, unwrapRows } from '../helpers/formatter';

export default function SchoolPage() {
  const { nces_sch_id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [idInput, setIdInput] = useState(nces_sch_id || '');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const schoolName = location.state?.name || (nces_sch_id ? `School ${nces_sch_id}` : 'School Lookup');
  const zipCode = location.state?.zip_code || null;

  useEffect(() => {
    setIdInput(nces_sch_id || '');
  }, [nces_sch_id]);

  useEffect(() => {
    if (!nces_sch_id) return;

    let cancelled = false;
    async function loadSchool() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`${API_BASE}/api/schools/${encodeURIComponent(nces_sch_id)}/history`);
        if (!res.ok) throw new Error(`School history failed (${res.status})`);
        const json = await res.json();
        if (cancelled) return;

        setHistory(
          unwrapRows(json).map((row) => ({
            school_year: row.school_year,
            rating: row.rating !== null ? Number(row.rating) : null,
            math_proficiency: row.math_proficiency !== null ? Number(row.math_proficiency) : null,
            reading_proficiency:
              (row.reading_proficiency ?? row.read_proficiency) !== null
                ? Number(row.reading_proficiency ?? row.read_proficiency)
                : null,
            rank_in_zip: row.rank_in_zip !== null ? Number(row.rank_in_zip) : null,
          }))
        );
      } catch (err) {
        if (!cancelled) setError(err.message || 'Failed to load school history.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSchool();
    return () => {
      cancelled = true;
    };
  }, [nces_sch_id]);

  const handleLookup = (e) => {
    e.preventDefault();
    if (!idInput.trim()) return;
    navigate(`/school/${encodeURIComponent(idInput.trim())}`);
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom fontWeight={700}>
        {schoolName}
      </Typography>

      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 3 }}>
        {nces_sch_id && (
          <Typography variant="body2" color="text.secondary">
            NCES ID: <strong>{nces_sch_id}</strong>
          </Typography>
        )}
        {zipCode && (
          <Typography variant="body2">
            ZIP: <NavLink to={`/zip/${zipCode}`}>{zipCode}</NavLink>
          </Typography>
        )}
      </Stack>

      <Stack component="form" onSubmit={handleLookup} direction="row" spacing={2} sx={{ mb: 3 }}>
        <TextField
          size="small"
          label="NCES School ID"
          value={idInput}
          onChange={(e) => setIdInput(e.target.value)}
        />
        <Button type="submit" variant="contained">
          Look Up
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading && <CircularProgress sx={{ my: 4 }} />}

      {nces_sch_id && !loading && !error && (
        history.length > 0 ? (
          <>
            <Typography variant="h6" gutterBottom>
              Ratings &amp; Proficiency Over Time
            </Typography>
            <Box sx={{ width: '100%', height: 300, mb: 4 }}>
              <ResponsiveContainer>
                <LineChart data={history}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="school_year" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="rating" name="Rating" stroke="#3f51b5" strokeWidth={2.5} connectNulls />
                  <Line type="monotone" dataKey="math_proficiency" name="Math %" stroke="#009688" strokeWidth={2} connectNulls />
                  <Line type="monotone" dataKey="reading_proficiency" name="Reading %" stroke="#ff9800" strokeWidth={2} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </Box>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell><strong>School Year</strong></TableCell>
                    <TableCell><strong>Rating</strong></TableCell>
                    <TableCell><strong>Math Proficiency</strong></TableCell>
                    <TableCell><strong>Reading Proficiency</strong></TableCell>
                    <TableCell><strong>Rank in ZIP</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {history.map((row) => (
                    <TableRow key={row.school_year}>
                      <TableCell>{row.school_year}</TableCell>
                      <TableCell>{formatNumber(row.rating)}</TableCell>
                      <TableCell>{formatNumber(row.math_proficiency)}</TableCell>
                      <TableCell>{formatNumber(row.reading_proficiency)}</TableCell>
                      <TableCell>{row.rank_in_zip !== null ? `#${row.rank_in_zip}` : 'N/A'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        ) : (
          <Typography color="text.secondary">
            No rating history found for this school.
          </Typography>
        )
      )}
    </Container>
  );
}
