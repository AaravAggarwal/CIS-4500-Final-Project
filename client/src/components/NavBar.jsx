import { AppBar, Container, Toolbar, Typography } from '@mui/material';
import { NavLink } from 'react-router-dom';

function NavText({ href, text, isMain }) {
  return (
    <Typography
      variant={isMain ? 'h6' : 'body1'}
      noWrap
      sx={{
        mr: 4,
        fontWeight: isMain ? 700 : 500,
        letterSpacing: isMain ? '.12rem' : '.04rem',
      }}
    >
      <NavLink
        to={href}
        style={({ isActive }) => ({
          color: 'inherit',
          textDecoration: isActive && !isMain ? 'underline' : 'none',
        })}
      >
        {text}
      </NavLink>
    </Typography>
  );
}

export default function NavBar() {
  return (
    <AppBar position="static">
      <Container maxWidth="xl">
        <Toolbar disableGutters>
          <NavText href="/" text="HOMEGRADE" isMain />
          <NavText href="/" text="Explore" />
          <NavText href="/zip" text="ZIP Lookup" />
          <NavText href="/compare" text="Compare ZIPs" />
          <NavText href="/leaderboards" text="Leaderboards" />
        </Toolbar>
      </Container>
    </AppBar>
  );
}
