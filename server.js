require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');
const db = require('./database.js');
const passport = require('passport');
const LocalStrategy = require('passport-local').Strategy;
const session = require('express-session');
const bcrypt = require('bcrypt');
const fetch = require('node-fetch');

const app = express();
const port = process.env.PORT || 3000;

// Express body parser
app.use(express.urlencoded({ extended: true }));

// Express session
app.use(session({
    secret: 'secret',
    resave: true,
    saveUninitialized: true
}));

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Passport config
passport.use(new LocalStrategy({ usernameField: 'email' }, (email, password, done) => {
    // Match user
    db.get('SELECT * FROM users WHERE email = ?', [email], (err, user) => {
        if (err) throw err;
        if (!user) {
            return done(null, false, { message: 'That email is not registered' });
        }

        // Match password
        bcrypt.compare(password, user.password, (err, isMatch) => {
            if (err) throw err;
            if (isMatch) {
                return done(null, user);
            } else {
                return done(null, false, { message: 'Password incorrect' });
            }
        });
    });
}));

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser((id, done) => {
    db.get('SELECT * FROM users WHERE id = ?', [id], (err, user) => {
        done(err, user);
    });
});

const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
);

oauth2Client.setCredentials({
    refresh_token: process.env.GOOGLE_REFRESH_TOKEN
});

const drive = google.drive({
    version: 'v3',
    auth: oauth2Client
});

// Middleware to check if user is authenticated
const ensureAuthenticated = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    res.redirect('/login.html');
}

app.use(express.static('public'));

// Routes
app.get('/', ensureAuthenticated, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/register', async (req, res) => {
    const { name, email, password } = req.body;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Get user's location
    const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
    const geo = await fetch(`https://ipapi.co/${ip}/json/`).then(res => res.json());
    const region = geo.region;
    const country = geo.country_name;

    db.run('INSERT INTO users (name, email, password, region, country) VALUES (?, ?, ?, ?, ?)', [name, email, hashedPassword, region, country], (err) => {
        if (err) {
            console.error(err.message);
            res.redirect('/register.html');
        } else {
            res.redirect('/login.html');
        }
    });
});

app.post('/login', (req, res, next) => {
    passport.authenticate('local', {
        successRedirect: '/',
        failureRedirect: '/login.html',
        failureFlash: false
    })(req, res, next);
});

app.get('/logout', (req, res) => {
    req.logout();
    res.redirect('/login.html');
});

app.get('/api/videos', ensureAuthenticated, (req, res) => {
    db.all('SELECT * FROM videos', [], (err, rows) => {
        if (err) {
            res.status(500).send(err.message);
            return;
        }
        res.json(rows);
    });
});

app.get('/api/videos/:id', ensureAuthenticated, (req, res) => {
    const videoId = req.params.id;
    db.get('SELECT * FROM videos WHERE id = ?', [videoId], (err, row) => {
        if (err) {
            res.status(500).send(err.message);
            return;
        }
        if (!row) {
            res.status(404).send('Video not found');
            return;
        }
        res.json(row);
    });
});

app.get('/gdrive-video/:fileId', ensureAuthenticated, async (req, res) => {
    const fileId = req.params.fileId;

    try {
        const response = await drive.files.get(
            { fileId: fileId, alt: 'media' },
            { responseType: 'stream' }
        );

        const range = req.headers.range;
        if (range) {
            const { data, headers } = await drive.files.get(
                { fileId, alt: 'media' },
                {
                    headers: { Range: range },
                    responseType: 'stream',
                }
            );

            const parts = range.replace(/bytes=/, "").split("-");
            const start = parseInt(parts[0], 10);
            const end = parts[1] ? parseInt(parts[1], 10) : response.headers['content-length'] - 1;
            const chunksize = (end - start) + 1;

            res.writeHead(206, {
                'Content-Range': `bytes ${start}-${end}/${response.headers['content-length']}`,
                'Accept-Ranges': 'bytes',
                'Content-Length': chunksize,
                'Content-Type': 'video/mp4',
            });
            data.pipe(res);
        } else {
            res.writeHead(200, {
                'Content-Length': response.headers['content-length'],
                'Content-Type': 'video/mp4',
            });
            response.data.pipe(res);
        }
    } catch (error) {
        console.error('Error streaming from Google Drive:', error);
        res.status(500).send('Error streaming video from Google Drive');
    }
});

app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
});