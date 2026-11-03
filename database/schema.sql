
CREATE TABLE zip_codes (
    zip_code VARCHAR(5) PRIMARY KEY,
    state CHAR(2) NOT NULL
);

CREATE TABLE metro_areas (
    zip_code VARCHAR(5) REFERENCES Zip_codes(zip_code),
    metro_area VARCHAR(150) NOT NULL,
    PRIMARY KEY (zip_code, metro_area)
);

CREATE TABLE home_values (
    zip_code VARCHAR(5) PRIMARY KEY
        REFERENCES Zip_codes(zip_code),
    median NUMERIC(12, 2),
    mean NUMERIC(12, 2),
    std NUMERIC(12, 2)
);

CREATE TABLE schools (
    nces_sch_id VARCHAR(20) PRIMARY KEY,
    zip_code VARCHAR(5) REFERENCES Zip_codes(zip_code),
    name VARCHAR(200) NOT NULL
);

CREATE TABLE school_ratings (
    nces_sch_id VARCHAR(20)
        REFERENCES Schools(nces_sch_id),
    school_year INTEGER,
    rating NUMERIC(5, 2),
    PRIMARY KEY (nces_sch_id, school_year)
);
