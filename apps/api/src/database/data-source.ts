import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { buildDatabaseOptions } from '../config/database.config.js';

/**
 * Standalone TypeORM 1.0 DataSource used by migration CLI and seed scripts.
 */
export const AppDataSource = new DataSource(buildDatabaseOptions());
