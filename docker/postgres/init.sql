-- Nexus Bot PostgreSQL Initialization
-- This runs when the PostgreSQL container first starts

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Set timezone
SET timezone = 'UTC';

-- Performance settings (applied at session level)
-- These are better set in postgresql.conf for production

SELECT 'Nexus Bot database initialized successfully' AS status;
