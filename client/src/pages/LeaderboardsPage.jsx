import { useEffect, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Container,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Slider,
  Stack,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { NavLink } from "react-router-dom";

import {
  API_BASE,
  US_STATES,
  formatCurrency,
  formatNumber,
  unwrapRows,
} from "../helpers/formatter";

export default function LeaderboardsPage() {
  const [tab, setTab] = useState(0);
  const [stateCode, setStateCode] = useState("PA");
  const [maxBudget, setMaxBudget] = useState(500000);

  const [rows, setRows] = useState([]);
  const [pageSize, setPageSize] = useState(15);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadTabData = async (activeTab = tab) => {
    setLoading(true);
    setError("");
    try {
      let url = "";
      if (activeTab === 0)
        url = `${API_BASE}/api/leaderboards/best-zips-by-state`;
      else if (activeTab === 1)
        url = `${API_BASE}/api/leaderboards/top-schools-by-state?state=${stateCode}`;
      else if (activeTab === 2)
        url = `${API_BASE}/schools/best?maxHomeValue=${maxBudget}`;
      else if (activeTab === 3) url = `${API_BASE}/api/analytics/top-metros`;
      else if (activeTab === 4)
        url = `${API_BASE}/api/zips/outperforming-metro`;

      const res = await fetch(url);
      if (!res.ok) throw new Error(`Request failed (${res.status})`);
      const json = await res.json();

      const data = unwrapRows(json).map((row, idx) => ({
        id:
          row.nces_sch_id ||
          `${row.state || row.metro_area || ""}-${row.zip_code || row.name || idx}-${idx}`,
        ...row,
        rating: row.rating ?? row.school_ratings ?? null,
      }));
      setRows(data);
    } catch (err) {
      setError(err.message || "Failed to load leaderboard.");
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTabData(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, stateCode]);

  const columnsByTab = {
    0: [
      { field: "state", headerName: "State", width: 90 },
      {
        field: "zip_code",
        headerName: "Best ZIP",
        width: 120,
        renderCell: (p) => <NavLink to={`/zip/${p.value}`}>{p.value}</NavLink>,
      },
      {
        field: "avg_rating",
        headerName: "Avg Rating",
        width: 130,
        valueFormatter: ({ value }) => formatNumber(value, 2),
      },
      {
        field: "home_value",
        headerName: "Home Value",
        width: 160,
        valueFormatter: ({ value }) => formatCurrency(value),
      },
    ],
    1: [
      { field: "rank", headerName: "Rank", width: 80 },
      {
        field: "name",
        headerName: "School Name",
        flex: 1.5,
        minWidth: 220,
        renderCell: (p) => (
          <NavLink
            to={`/school/${p.row.nces_sch_id}`}
            state={{ name: p.value, zip_code: p.row.zip_code }}
          >
            {p.value}
          </NavLink>
        ),
      },
      {
        field: "zip_code",
        headerName: "ZIP Code",
        width: 110,
        renderCell: (p) => <NavLink to={`/zip/${p.value}`}>{p.value}</NavLink>,
      },
      {
        field: "rating",
        headerName: "Rating",
        width: 110,
        valueFormatter: ({ value }) => formatNumber(value),
      },
      { field: "school_year", headerName: "Year", width: 120 },
    ],
    2: [
      { field: "name", headerName: "School Name", flex: 1.5, minWidth: 220 },
      {
        field: "zip_code",
        headerName: "ZIP Code",
        width: 110,
        renderCell: (p) => <NavLink to={`/zip/${p.value}`}>{p.value}</NavLink>,
      },
      {
        field: "home_value",
        headerName: "Home Value",
        width: 150,
        valueFormatter: ({ value }) => formatCurrency(value),
      },
      {
        field: "rating",
        headerName: "Rating",
        width: 120,
        valueFormatter: ({ value }) => formatNumber(value),
      },
    ],
    3: [
      {
        field: "metro_area",
        headerName: "Metro Area",
        flex: 1.8,
        minWidth: 250,
      },
      { field: "num_zips", headerName: "ZIPs", width: 90 },
      {
        field: "avg_home_value",
        headerName: "Avg Home Value",
        width: 160,
        valueFormatter: ({ value }) => formatCurrency(value),
      },
      {
        field: "avg_rating",
        headerName: "Avg School Rating",
        width: 160,
        valueFormatter: ({ value }) => formatNumber(value, 2),
      },
    ],
    4: [
      {
        field: "metro_area",
        headerName: "Metro Area",
        flex: 1.6,
        minWidth: 250,
      },
      {
        field: "zip_code",
        headerName: "ZIP Code",
        width: 120,
        renderCell: (p) => <NavLink to={`/zip/${p.value}`}>{p.value}</NavLink>,
      },
      {
        field: "zip_avg",
        headerName: "ZIP Avg Rating",
        width: 150,
        valueFormatter: ({ value }) => formatNumber(value, 2),
      },
    ],
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h4" gutterBottom fontWeight={700}>
        Leaderboards &amp; Analytics
      </Typography>

      <Tabs
        value={tab}
        onChange={(_, newVal) => setTab(newVal)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ mb: 3, borderBottom: 1, borderColor: "divider" }}
      >
        <Tab label="Best ZIP per State" />
        <Tab label="Top Schools by State" />
        <Tab label="Best Schools by Budget" />
        <Tab label="Top Metro Areas" />
        <Tab label="ZIPs Beating Metro Avg" />
      </Tabs>

      {tab === 1 && (
        <FormControl size="small" sx={{ mb: 3, minWidth: 160 }}>
          <InputLabel>State</InputLabel>
          <Select
            value={stateCode}
            label="State"
            onChange={(e) => setStateCode(e.target.value)}
          >
            {US_STATES.map((st) => (
              <MenuItem key={st} value={st}>
                {st}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      )}

      {tab === 2 && (
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={3}
          alignItems="center"
          sx={{ mb: 3, maxWidth: 520 }}
        >
          <Box sx={{ flexGrow: 1, width: "100%" }}>
            <Typography variant="body2">
              Max Home Value: {formatCurrency(maxBudget)}
            </Typography>
            <Slider
              value={maxBudget}
              min={100000}
              max={2000000}
              step={25000}
              onChange={(_, val) => setMaxBudget(val)}
              valueLabelDisplay="auto"
              valueLabelFormat={(v) => formatCurrency(v)}
            />
          </Box>
          <Button
            variant="contained"
            onClick={() => loadTabData(2)}
            disabled={loading}
          >
            Apply
          </Button>
        </Stack>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <DataGrid
        rows={rows}
        columns={columnsByTab[tab]}
        loading={loading}
        pageSize={pageSize}
        onPageSizeChange={(n) => setPageSize(n)}
        rowsPerPageOptions={[15, 30, 50]}
        autoHeight
        disableSelectionOnClick
      />
    </Container>
  );
}
