CREATE TABLE zip_codes (
    zip_code VARCHAR(5) PRIMARY KEY,
    state VARCHAR(2)
);
CREATE TABLE metro_areas (
    zip_code VARCHAR(5) NOT NULL REFERENCES zip_codes (zip_code),
    metro_area VARCHAR(100) NOT NULL,
    PRIMARY KEY (zip_code, metro_area)
);
CREATE TABLE home_values (
    zip_code VARCHAR(5) NOT NULL REFERENCES zip_codes (zip_code),
    observation_date DATE NOT NULL,
    zillow_home_value_index NUMERIC(12, 2),
    PRIMARY KEY (zip_code, observation_date)
);
CREATE TABLE schools (
    nces_sch_id VARCHAR(12) PRIMARY KEY,
    zip_code VARCHAR(5) NOT NULL REFERENCES zip_codes (zip_code),
    name VARCHAR(255)
);
CREATE TABLE school_ratings (
    nces_sch_id VARCHAR(12) NOT NULL REFERENCES schools (nces_sch_id),
    school_year VARCHAR(9) NOT NULL,
    rating NUMERIC(5, 2),
    math_proficiency NUMERIC(5, 2),
    reading_proficiency NUMERIC(5, 2),
    PRIMARY KEY (nces_sch_id, school_year)
);