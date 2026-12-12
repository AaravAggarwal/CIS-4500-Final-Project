-- Run after schema.sql and the data import.
CREATE MATERIALIZED VIEW zip_school_summary_mv AS
SELECT s.zip_code,
       COUNT(*) AS num_schools,
       COUNT(r.rating) AS num_rated_schools,
       AVG(r.rating) AS avg_rating
FROM schools s
LEFT JOIN school_ratings r
    ON r.nces_sch_id = s.nces_sch_id
    AND r.school_year = (SELECT MAX(school_year) FROM school_ratings)
GROUP BY s.zip_code;

CREATE MATERIALIZED VIEW top_metros_mv AS
WITH metro_home_values AS (
    SELECT m.metro_area,
           COUNT(*) AS num_zips,
           AVG(h.zillow_home_value_index) AS avg_home_value
    FROM metro_areas m
    JOIN home_values h ON h.zip_code = m.zip_code
    WHERE h.observation_date = (SELECT MAX(observation_date) FROM home_values)
    GROUP BY m.metro_area
),
metro_ratings AS (
    SELECT m.metro_area,
           AVG(r.rating) AS avg_rating
    FROM metro_areas m
    JOIN schools s ON s.zip_code = m.zip_code
    JOIN school_ratings r ON r.nces_sch_id = s.nces_sch_id
    WHERE r.school_year = (SELECT MAX(school_year) FROM school_ratings)
      AND r.rating IS NOT NULL
    GROUP BY m.metro_area
    HAVING COUNT(*) >= 3
)
SELECT r.metro_area,
       COALESCE(h.num_zips, 0) AS num_zips,
       ROUND(h.avg_home_value, 0) AS avg_home_value,
       ROUND(r.avg_rating, 2) AS avg_rating,
       r.avg_rating AS sort_avg_rating
FROM metro_ratings r
LEFT JOIN metro_home_values h ON h.metro_area = r.metro_area
ORDER BY r.avg_rating DESC, r.metro_area;

ANALYZE zip_school_summary_mv;
ANALYZE top_metros_mv;

-- Run these after the source data changes.
-- REFRESH MATERIALIZED VIEW zip_school_summary_mv;
-- REFRESH MATERIALIZED VIEW top_metros_mv;
-- ANALYZE zip_school_summary_mv;
-- ANALYZE top_metros_mv;
