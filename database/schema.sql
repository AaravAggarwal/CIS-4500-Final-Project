CREATE TABLE Zip_codes (
    zip_code VARCHAR(5) PRIMARY KEY,
    state VARCHAR(2)
);

CREATE TABLE Metro_areas (
    zip_code VARCHAR(5),
    metro_area VARCHAR(100),
    PRIMARY KEY (zip_code, metro_area),
    FOREIGN KEY (zip_code) REFERENCES Zip_codes(zip_code)
);

CREATE TABLE Home_values (
    zip_code VARCHAR(5) PRIMARY KEY,
    median DECIMAL(12, 2),
    mean DECIMAL(12, 2),
    std DECIMAL(12, 2),
    FOREIGN KEY (zip_code) REFERENCES Zip_codes(zip_code)
);

CREATE TABLE Schools (
    nces_sch_id VARCHAR(20) PRIMARY KEY,
    zip_code VARCHAR(5),
    name VARCHAR(255),
    FOREIGN KEY (zip_code) REFERENCES Zip_codes(zip_code)
);

CREATE TABLE School_ratings (
    nces_sch_id VARCHAR(20),
    school_year VARCHAR(20),
    PRIMARY KEY (nces_sch_id, school_year),
    FOREIGN KEY (nces_sch_id) REFERENCES Schools(nces_sch_id)
);
