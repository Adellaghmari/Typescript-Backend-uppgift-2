import initSqlJs, { Database } from 'sql.js';
import * as fs from 'fs';
import * as path from 'path';
import bcrypt from 'bcryptjs';

let db: Database | null = null;
const DB_PATH = path.join(__dirname, '../database.sqlite');

// Helper function to convert sql.js result to object
function rowToObject(row: unknown[], columns: string[]): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  columns.forEach((col, index) => {
    obj[col] = row[index];
  });
  return obj;
}

// Helper function to get last insert rowid
function getLastInsertRowid(db: Database): number {
  const result = db.exec('SELECT last_insert_rowid() as id');
  if (result.length > 0 && result[0].values.length > 0) {
    return result[0].values[0][0] as number;
  }
  return 0;
}

// Wrapper to make sql.js API similar to better-sqlite3
export interface SqlJsDatabase {
  prepare(sql: string): {
    get(...params: unknown[]): unknown;
    all(...params: unknown[]): unknown[];
    run(...params: unknown[]): { lastInsertRowid: number };
  };
  exec(sql: string): Array<{ columns: string[]; values: unknown[][] }>;
}

function createDatabaseWrapper(db: Database): SqlJsDatabase {
  return {
    prepare(sql: string) {
      return {
        get(...params: unknown[]) {
          const stmt = db.prepare(sql);
          stmt.bind(params);
          const hasRow = stmt.step();
          
          if (!hasRow) {
            stmt.free();
            return undefined;
          }
          
          const result = stmt.getAsObject();
          const columns = stmt.getColumnNames();
          stmt.free();
          
          // Convert to proper format
          const row: unknown[] = [];
          columns.forEach(col => {
            row.push(result[col]);
          });
          
          return rowToObject(row, columns);
        },
        all(...params: unknown[]) {
          const stmt = db.prepare(sql);
          stmt.bind(params);
          const result: unknown[] = [];
          
          // Get column names once before the loop
          const columns = stmt.getColumnNames();
          
          while (stmt.step()) {
            const row = stmt.getAsObject();
            const rowArray: unknown[] = [];
            columns.forEach(col => {
              rowArray.push(row[col]);
            });
            result.push(rowToObject(rowArray, columns));
          }
          
          stmt.free();
          return result;
        },
        run(...params: unknown[]) {
          const stmt = db.prepare(sql);
          stmt.bind(params);
          stmt.step();
          const lastInsertRowid = getLastInsertRowid(db);
          stmt.free();
          saveDatabase();
          return { lastInsertRowid };
        }
      };
    },
    exec(sql: string) {
      return db.exec(sql);
    }
  };
}

let wrappedDb: SqlJsDatabase | null = null;

export async function initDatabase(): Promise<SqlJsDatabase> {
  if (wrappedDb) {
    return wrappedDb;
  }

  // For Node.js, we need to load sql.js properly
  // Find the correct path to sql.js dist folder
  const sqlJsDistPath = path.join(__dirname, '../node_modules/sql.js/dist');
  
  const SQL = await initSqlJs({
    locateFile: (file: string) => {
      const filePath = path.join(sqlJsDistPath, file);
      if (fs.existsSync(filePath)) {
        return filePath;
      }
      // Fallback
      return path.join(sqlJsDistPath, file);
    }
  });

  // Try to load existing database file
  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  // Create Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      isAdmin INTEGER DEFAULT 0
    )
  `);

  // Create Properties table
  db.run(`
    CREATE TABLE IF NOT EXISTS properties (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      location TEXT NOT NULL,
      pricePerNight REAL NOT NULL,
      availability INTEGER DEFAULT 1,
      userId INTEGER NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id)
    )
  `);

  // Create Bookings table
  db.run(`
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      createdAt TEXT NOT NULL,
      checkInDate TEXT NOT NULL,
      checkOutDate TEXT NOT NULL,
      totalPrice REAL NOT NULL,
      userId INTEGER NOT NULL,
      propertyId INTEGER NOT NULL,
      FOREIGN KEY (userId) REFERENCES users(id),
      FOREIGN KEY (propertyId) REFERENCES properties(id)
    )
  `);

  // Insert a default admin user if no users exist
  const usersResult = db.exec('SELECT COUNT(*) as count FROM users');
  if (usersResult.length > 0 && usersResult[0].values[0][0] === 0) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    db.run(
      'INSERT INTO users (name, email, password, isAdmin) VALUES (?, ?, ?, ?)',
      ['Admin', 'admin@example.com', hashedPassword, 1]
    );
    
    // Insert example properties
    const adminId = getLastInsertRowid(db);
    
    const exampleProperties = [
      {
        name: 'Modernt hus med utsikt',
        description: 'Ett vackert modernt hus med fantastisk utsikt över havet. Perfekt för en avkopplande semester. Huset har 3 sovrum, 2 badrum, fullt utrustat kök och en stor trädgård med uteplats.',
        location: 'Stockholm, Sverige',
        pricePerNight: 1200,
        availability: 1
      },
      {
        name: 'Lugn stuga i skogen',
        description: 'Lugn och mysig stuga mitt i naturen. Perfekt för att koppla av och njuta av naturen. Nära till vandringsleder och skidbackar. Här finns 2 sovrum, kök, vardagsrum och vedeldad kamin.',
        location: 'Dalarna, Sverige',
        pricePerNight: 800,
        availability: 1
      },
      {
        name: 'Centralt läge i Göteborg',
        description: 'Lägenhet i hjärtat av Göteborg med närhet till alla sevärdheter. 2 rum och kök, fullt utrustat kök, Wi-Fi och balkong. Perfekt för att utforska staden.',
        location: 'Göteborg, Sverige',
        pricePerNight: 950,
        availability: 1
      },
      {
        name: 'Villa vid havet',
        description: 'Stor villa med direkt tillgång till strand. 4 sovrum, 3 badrum, stort kök, vardagsrum och trädgård. Perfekt för familjer som vill njuta av havet och solen.',
        location: 'Malmö, Sverige',
        pricePerNight: 1800,
        availability: 1
      },
      {
        name: 'Romantisk stuga för två',
        description: 'Liten och mysig stuga perfekt för två personer. Öppet kök, sovrum, badrum och liten uteplats. Området är lugnt och naturnära med närhet till sjöar och vandringsleder.',
        location: 'Värmland, Sverige',
        pricePerNight: 650,
        availability: 1
      }
    ];
    
    for (const property of exampleProperties) {
      db.run(
        'INSERT INTO properties (name, description, location, pricePerNight, availability, userId) VALUES (?, ?, ?, ?, ?, ?)',
        [property.name, property.description, property.location, property.pricePerNight, property.availability, adminId]
      );
    }
    
    saveDatabase();
  }

  wrappedDb = createDatabaseWrapper(db);
  return wrappedDb;
}

export function getDatabase(): SqlJsDatabase {
  if (!wrappedDb) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return wrappedDb;
}

export function saveDatabase(): void {
  if (!db) {
    return;
  }
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}
