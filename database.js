const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./videos.db', (err) => {
    if (err) {
        console.error(err.message);
    }
    console.log('Connected to the videos database.');
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS videos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        description TEXT,
        image TEXT,
        gdrive_file_id_4k TEXT,
        gdrive_file_id_800p TEXT,
        gdrive_file_id_534p TEXT,
        gdrive_file_id_266p TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        password TEXT NOT NULL,
        region TEXT,
        country TEXT
    )`);

    db.run('DELETE FROM videos');

    const videos = [
        {
            title: 'The Legend of Hei 2',
            description: 'The Legend of Hei 2',
            image: 'legend of hei 2 png.jpg',
            gdrive_file_id_4k: 'YOUR_GOOGLE_DRIVE_FILE_ID',
            gdrive_file_id_800p: 'YOUR_GOOGLE_DRIVE_FILE_ID',
            gdrive_file_id_534p: 'YOUR_GOOGLE_DRIVE_FILE_ID',
            gdrive_file_id_266p: '1c-9II4Z5QzfmUH0L_HJz05NUCZKoGXg_'
        }
    ];

    const stmt = db.prepare(`INSERT INTO videos (title, description, image, gdrive_file_id_4k, gdrive_file_id_800p, gdrive_file_id_534p, gdrive_file_id_266p) VALUES (?, ?, ?, ?, ?, ?, ?)`);
    videos.forEach(video => {
        stmt.run(video.title, video.description, video.image, video.gdrive_file_id_4k, video.gdrive_file_id_800p, video.gdrive_file_id_534p, video.gdrive_file_id_266p);
    });
    stmt.finalize();
});

module.exports = db;