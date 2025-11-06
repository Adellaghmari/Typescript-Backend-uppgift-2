import { Hono } from 'hono';
import { getDatabase, saveDatabase } from '../db';
import bcrypt from 'bcryptjs';

const seed = new Hono();

// Route to seed database with example data (only for admin or first time setup)
seed.post('/seed', async (c) => {
  try {
    const db = getDatabase();
    
    // Check if properties already exist
    const existingProps = db.exec('SELECT COUNT(*) as count FROM properties');
    const propCount = existingProps.length > 0 && existingProps[0].values[0] ? (existingProps[0].values[0][0] as number) : 0;
    if (propCount > 0) {
      return c.json({ message: 'Database already has data. Delete database.sqlite to reset.' }, 400);
    }

    // Get or create admin user
    let adminUser = db.prepare('SELECT * FROM users WHERE email = ?').get('admin@example.com') as { id: number; email: string } | undefined;
    let adminId: number;
    
    if (!adminUser) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const result = db.prepare(
        'INSERT INTO users (name, email, password, isAdmin) VALUES (?, ?, ?, ?)'
      ).run('Admin', 'admin@example.com', hashedPassword, 1);
      adminId = result.lastInsertRowid;
      
      // Save database after creating user
      saveDatabase();
    } else {
      adminId = adminUser.id;
    }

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
      },
      {
        name: 'Luxury Apartment i City',
        description: 'Exklusiv lägenhet i centrum med all modern bekvämlighet. 3 rum, 2 badrum, stort kök, vardagsrum med balkong. Perfekt för affärsresenärer eller familjer som vill vara i hjärtat av staden.',
        location: 'Stockholm, Sverige',
        pricePerNight: 2200,
        availability: 1
      }
    ];

    for (const property of exampleProperties) {
      db.prepare(
        'INSERT INTO properties (name, description, location, pricePerNight, availability, userId) VALUES (?, ?, ?, ?, ?, ?)'
      ).run(
        property.name, 
        property.description, 
        property.location, 
        property.pricePerNight, 
        property.availability, 
        adminId
      );
    }

    saveDatabase();

    return c.json({ message: 'Example data seeded successfully', count: exampleProperties.length });
  } catch (error) {
    console.error('Seed error:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return c.json({ 
      error: 'Internal server error',
      details: errorMessage 
    }, 500);
  }
});

export default seed;

