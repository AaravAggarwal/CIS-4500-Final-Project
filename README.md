# HomeGrade — Housing Values & Public School Outcomes

**CIS 4500 Final Project**  
**Group 38:** Aarav Aggarwal, Juan Pablo Barona, Daniel Ranaudo, Shaurya Sarma

HomeGrade is a full-stack web application that combines Zillow Home Value Index (ZHVI) data with NCES Common Core of Data (CCD) and U.S. Department of Education EDFacts public school assessments. It helps families explore the relationship between housing prices and public school outcomes across US ZIP codes and metropolitan areas.

## Tech Stack
- **Database:** PostgreSQL (AWS RDS)
- **Backend:** Node.js, Express, `pg`
- **Frontend:** React, Vite, Material UI, Recharts, React Router
- **Data Cleaning:** Python (Pandas, NumPy)

## Setup & Running Locally

### Prerequisites
- Node.js (v18+) and npm
- Access to a PostgreSQL database populated with `database/schema.sql` and `database/materialized_views.sql`

### 1. Configure Database Credentials
Create `server/credentials.json` (gitignored) with your PostgreSQL connection details:
```json
{
  "rds_host": "YOUR_RDS_HOST",
  "rds_user": "YOUR_DB_USER",
  "rds_password": "YOUR_DB_PASSWORD",
  "rds_db": "YOUR_DB_NAME"
}
```

### 2. Start the Backend Server
```bash
cd server
npm install
npm start
```
The API runs at `http://localhost:8080`.

### 3. Start the Frontend Client
In a second terminal:
```bash
cd client
npm install
npm start
```
The web app opens at `http://localhost:3000`.