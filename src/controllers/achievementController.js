const { db } = require('../config/firebaseAdmin');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Multer Storage Configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});

// File Filter
const fileFilter = (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPG, JPEG, PNG, and PDF are allowed.'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

exports.uploadMiddleware = upload.single('certificate');

exports.addAchievement = async (req, res) => {
    console.log('Add Achievement Request Received');
    if (!req.body) {
        return res.status(400).json({ error: 'Bad Request', message: 'Form data is missing. Ensure you are sending fields as FormData.' });
    }
    const { title, date, category, description } = req.body;
    const userId = req.session.userId;
    const file = req.file;

    console.log('User ID:', userId);
    console.log('File Info:', file ? file.filename : 'No file');

    try {
        console.log('Attempting Firestore Write...');
        const achievementRef = await db.collection('achievements').add({
            userId,
            title,
            date,
            category,
            description,
            certificatePath: file ? `/uploads/${file.filename}` : null,
            certificateOriginalName: file ? file.originalname : null,
            createdAt: new Date().toISOString()
        });
        console.log('Firestore Success:', achievementRef.id);
        res.status(201).json({ message: 'Achievement added', id: achievementRef.id });
    } catch (error) {
        console.error('Firestore Error:', error);
        res.status(500).json({ error: 'Database Error', message: error.message });
    }
};

exports.getAchievements = async (req, res) => {
    const userId = req.session.userId;
    try {
        const snapshot = await db.collection('achievements')
            .where('userId', '==', userId)
            .get();

        const achievements = [];
        snapshot.forEach(doc => {
            achievements.push({ id: doc.id, ...doc.data() });
        });
        res.status(200).json(achievements);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.deleteAchievement = async (req, res) => {
    const { id } = req.params;
    try {
        // Optional: Delete physical file from server
        const doc = await db.collection('achievements').doc(id).get();
        if (doc.exists && doc.data().certificatePath) {
            // Remove leading slash if it exists to make it a relative path for path.join
            const relPath = doc.data().certificatePath.replace(/^\//, '');
            const filePath = path.join(__dirname, '../../', relPath);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }

        await db.collection('achievements').doc(id).delete();
        res.status(200).json({ message: 'Achievement deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getSummary = async (req, res) => {
    const userId = req.session.userId;
    try {
        const snapshot = await db.collection('achievements')
            .where('userId', '==', userId)
            .get();

        const summary = {};
        snapshot.forEach(doc => {
            const cat = doc.data().category || 'Uncategorized';
            summary[cat] = (summary[cat] || 0) + 1;
        });
        res.status(200).json(summary);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.downloadCertificate = async (req, res) => {
    const { id } = req.params;
    try {
        const doc = await db.collection('achievements').doc(id).get();
        if (doc.exists && doc.data().certificatePath) {
            const relPath = doc.data().certificatePath.replace(/^\//, '');
            const filePath = path.join(__dirname, '../../', relPath);
            res.download(filePath, doc.data().certificateOriginalName);
        } else {
            res.status(404).json({ error: 'File not found' });
        }
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
