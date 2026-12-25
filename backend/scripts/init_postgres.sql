SELECT 'CREATE DATABASE ecommerceintel'
WHERE NOT EXISTS (
    SELECT FROM pg_database WHERE datname = 'ecommerceintel'
)\gexec
